"""Parsing of the 42 user payload: common-core cursus, projects, achievements."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
import respx
from httpx import Response

from app.config import get_settings
from app.intra import (
    EventsProvider,
    _parse_achievements,
    _parse_cursus,
    _parse_projects,
    cluster_seconds,
)


def _user(**extra):
    return SimpleNamespace(model_extra=extra)


def test_parse_cursus_prefers_common_core():
    u = _user(
        cursus_users=[
            {"level": 3.0, "grade": "Pisciner", "cursus": {"slug": "c-piscine"}},
            {"level": 7.42, "grade": "Member", "cursus": {"slug": "42cursus"}},
        ]
    )
    assert _parse_cursus(u) == (7.42, "Member")


def test_parse_cursus_empty():
    assert _parse_cursus(_user()) == (None, None)


def test_parse_projects_common_core_only_current_first_then_recent():
    u = _user(
        cursus_users=[{"cursus_id": 21, "cursus": {"slug": "42cursus"}, "level": 7.0}],
        projects_users=[
            {"status": "finished", "final_mark": 125, "validated?": True, "cursus_ids": [21],
             "marked_at": "2025-01-01T00:00:00Z", "project": {"name": "libft"}},
            {"status": "in_progress", "cursus_ids": [21], "project": {"name": "minishell"}},
            {"status": "finished", "final_mark": 0, "validated?": False, "cursus_ids": [21],
             "marked_at": "2025-02-01T00:00:00Z", "project": {"name": "so_long"}},
            # Piscine project (cursus 9) must be excluded:
            {"status": "finished", "final_mark": 100, "validated?": True, "cursus_ids": [9],
             "marked_at": "2025-03-01T00:00:00Z", "project": {"name": "Exam Piscine"}},
            {"status": "creating_group", "cursus_ids": [21], "project": {"name": "pipex"}},
        ],
    )
    projs = _parse_projects(u)
    assert [p.name for p in projs] == ["minishell", "so_long", "libft", "pipex"]
    libft = next(p for p in projs if p.name == "libft")
    assert libft.mark == 125 and libft.validated is True


def test_piscine_only_student_has_no_common_core_data():
    u = _user(
        cursus_users=[{"cursus_id": 9, "cursus": {"slug": "c-piscine"}, "level": 11.0}],
        projects_users=[{"status": "finished", "cursus_ids": [9], "project": {"name": "shell00"}}],
    )
    assert _parse_cursus(u) == (None, None)
    assert _parse_projects(u) == ()


def test_parse_projects_has_no_limit():
    u = _user(
        cursus_users=[{"cursus_id": 21, "cursus": {"slug": "42cursus"}, "level": 7.0}],
        projects_users=[
            {"status": "finished", "cursus_ids": [21], "project": {"name": f"p{i}"}}
            for i in range(30)
        ]
    )
    assert len(_parse_projects(u)) == 30


def test_parse_achievements_dedup_and_names():
    u = _user(achievements=[{"name": "Welcome"}, {"name": "Welcome"}, {"name": "Rush 01"}, {}])
    assert _parse_achievements(u) == ("Welcome", "Rush 01")


class _Client:
    def __init__(self, payload):
        self.payload = payload
        self.params = None

    async def request(self, method, path, *, params):
        self.params = params
        payload = self.payload

        class _Response:
            def json(self):
                return payload

        return _Response()


async def test_cluster_seconds_sums_every_day_since_the_start():
    client = _Client({"2022-03-01": "10:00:00.000000", "2026-11-21": "02:30:00.000000"})
    assert await cluster_seconds(client, "alice") == 45000
    assert client.params["begin_at"] == "2020-01-01"
    assert await cluster_seconds(_Client([]), "alice") is None



@pytest.mark.parametrize("stats_status, expected", [(200, 3600), (403, None)])
async def test_profile_survives_a_failed_cluster_request(stats_status, expected):
    api = "https://api.intra.42.fr"
    with respx.mock as mock:
        mock.post(f"{api}/oauth/token").mock(
            return_value=Response(200, json={"access_token": "t", "expires_in": 7200})
        )
        mock.get(f"{api}/v2/users/alice").mock(
            return_value=Response(200, json={"id": 1, "login": "alice"})
        )
        mock.route(method="GET", url__startswith=f"{api}/v2/users/alice/locations_stats").mock(
            return_value=Response(stats_status, json={"2022-03-01": "01:00:00.000000"})
        )
        info = await EventsProvider(get_settings()).user_profile("alice")
    assert info.login == "alice"
    assert info.cluster_seconds == expected


def test_parse_blackhole_active_fallen_and_graduated():
    from app.intra import _parse_blackhole

    def core(**kw):
        return _user(cursus_users=[{"cursus": {"slug": "42cursus"}, **kw}])

    at, fell = _parse_blackhole(core(blackholed_at="2099-01-01T00:00:00.000Z", end_at=None, grade=None))
    assert at is not None and fell is False
    at, fell = _parse_blackhole(core(blackholed_at="2020-01-01T00:00:00.000Z", end_at="2020-01-01T00:00:00.000Z", grade=None))
    assert at is not None and fell is True
    _, fell = _parse_blackhole(core(blackholed_at="2020-01-01T00:00:00.000Z", end_at="2021-01-01T00:00:00.000Z", grade="Member"))
    assert fell is False
    assert _parse_blackhole(_user()) == (None, False)
