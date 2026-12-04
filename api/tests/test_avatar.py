"""Funny profile pictures: regenerate, reset, and survival across logins."""

from __future__ import annotations

from urllib.parse import parse_qs, urlsplit

import pytest
from httpx import ASGITransport, AsyncClient

from app.database import get_sessionmaker
from app.main import create_app
from app.models import User
from app.models.enums import AvatarStyle
from app.schemas.event import EventAttendee
from app.services import events as events_service
from app.services import users as users_service
from app.services.avatars import funny_avatar_url


@pytest.mark.parametrize("style", list(AvatarStyle))
def test_url_is_random_short_and_anonymous(style):
    first, second = funny_avatar_url(style), funny_avatar_url(style)
    assert first != second
    assert len(first) <= 512  # column size
    assert urlsplit(first).hostname == "api.dicebear.com"


def test_styles_differ():
    male = parse_qs(urlsplit(funny_avatar_url(AvatarStyle.MALE)).query)
    female = parse_qs(urlsplit(funny_avatar_url(AvatarStyle.FEMALE)).query)
    assert male["top"] != female["top"]
    assert female["facialHairProbability"] == ["0"]


async def test_regenerate_and_reset(client, users):
    res = await client.post("/me/avatar", json={"style": "female"})
    assert res.status_code == 200
    url = res.json()["avatar_url"]
    assert "/avataaars/" in url
    assert res.json()["has_funny_avatar"] is True

    # Only the caller's picture changes, and everyone sees it.
    async with get_sessionmaker()() as s:
        assert (await s.get(User, users["alice"].id)).avatar_url == url
        assert (await s.get(User, users["bob"].id)).avatar_url is None
    assert (await client.get("/me")).json()["avatar_url"] == url

    res = await client.delete("/me/avatar")
    assert res.status_code == 200
    assert res.json()["avatar_url"] is None
    assert res.json()["has_funny_avatar"] is False


async def test_invalid_style_is_rejected(client):
    assert (await client.post("/me/avatar", json={"style": "dragon"})).status_code == 422
    assert (await client.post("/me/avatar", json={})).status_code == 422


async def test_requires_login(engine):
    transport = ASGITransport(app=create_app())
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        assert (await c.post("/me/avatar", json={"style": "male"})).status_code == 401
        assert (await c.delete("/me/avatar")).status_code == 401


async def test_login_keeps_funny_picture(engine):
    profile = users_service.IntraProfile(
        intra_id=7,
        login="carla",
        email=None,
        display_name="Carla",
        avatar_url="https://cdn.intra.42.fr/carla.jpg",
        campus="Roma",
    )
    funny = funny_avatar_url(AvatarStyle.SURPRISE)
    async with get_sessionmaker()() as s:
        user = await users_service.upsert_from_intra(s, profile)
        await users_service.set_funny_avatar(s, user, funny)
        user = await users_service.upsert_from_intra(s, profile)
        assert user.avatar_url == funny
        user = await users_service.set_funny_avatar(s, user, None)
        assert user.avatar_url == profile.avatar_url


async def test_event_attendees_show_funny_picture(engine, users):
    funny = funny_avatar_url(AvatarStyle.MALE)
    people = [
        EventAttendee(login="alice", avatar_url="https://cdn.intra.42.fr/alice.jpg"),
        EventAttendee(login="stranger", avatar_url="https://cdn.intra.42.fr/s.jpg"),
    ]
    async with get_sessionmaker()() as s:
        await users_service.set_funny_avatar(s, users["alice"], funny)
        shown = await events_service.with_funny_avatars(s, people)
    assert [p.avatar_url for p in shown] == [funny, "https://cdn.intra.42.fr/s.jpg"]
    assert people[0].avatar_url.endswith("alice.jpg")  # cached list untouched
