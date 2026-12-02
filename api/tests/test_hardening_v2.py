"""Request guard, proxy-aware client IP, session revocation, rate limits, key fallback."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from cryptography.fernet import Fernet
from httpx import ASGITransport, AsyncClient

from app import crypto
from app.config import get_settings
from app.main import MAX_BODY_BYTES, create_app
from app.models.user import User
from app.ratelimit import FixedWindowRateLimiter, client_ip
from app.security import create_access_token

# --- request guard ----------------------------------------------------------


@pytest.fixture
async def anon(engine):
    """A client against the real app (no auth override)."""
    app = create_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


async def test_chunked_body_over_cap_is_rejected(anon):
    async def chunks():
        for _ in range(MAX_BODY_BYTES // 1024 + 8):
            yield b"x" * 1024

    # An async generator body is sent chunked: there is no Content-Length.
    resp = await anon.post("/posts", content=chunks())
    assert resp.status_code == 413


async def test_declared_oversize_body_is_rejected(anon):
    resp = await anon.post("/posts", content=b"x" * (MAX_BODY_BYTES + 1))
    assert resp.status_code == 413


async def test_cross_origin_write_is_rejected(anon):
    frontend = get_settings().frontend_url
    bad = await anon.post("/auth/logout", headers={"Origin": "https://evil.example"})
    assert bad.status_code == 403
    ok = await anon.post("/auth/logout", headers={"Origin": frontend})
    assert ok.status_code == 200
    no_origin = await anon.post("/auth/logout")  # non-browser client
    assert no_origin.status_code == 200


async def test_cross_origin_read_is_not_blocked_by_guard(anon):
    resp = await anon.get("/health", headers={"Origin": "https://evil.example"})
    assert resp.status_code == 200  # CORS keeps the response unreadable cross-site


# --- client ip --------------------------------------------------------------


def _req(xff: str | None, host: str = "10.0.0.1"):
    headers = {"x-forwarded-for": xff} if xff else {}
    return SimpleNamespace(headers=headers, client=SimpleNamespace(host=host))


def test_client_ip_one_hop_takes_last_entry():
    # A client-forged leftmost entry is ignored; the proxy appended the real one.
    assert client_ip(_req("6.6.6.6, 1.2.3.4"), hops=1) == "1.2.3.4"


def test_client_ip_two_hops_behind_cloudflare():
    assert client_ip(_req("1.2.3.4, 172.70.0.1"), hops=2) == "1.2.3.4"
    assert client_ip(_req("9.9.9.9, 1.2.3.4, 172.70.0.1"), hops=2) == "1.2.3.4"


def test_client_ip_falls_back_to_socket():
    assert client_ip(_req(None), hops=1) == "10.0.0.1"
    assert client_ip(_req("1.2.3.4"), hops=0) == "10.0.0.1"  # header ignored
    assert client_ip(_req("1.2.3.4"), hops=2) == "10.0.0.1"  # shorter than the chain


def test_limiter_sweeps_idle_keys():
    lim = FixedWindowRateLimiter(max_requests=5, window_seconds=0.0)
    for i in range(300):
        lim.check_key(f"k{i}")
    assert len(lim._hits) < 300


# --- session revocation -----------------------------------------------------


async def test_logout_revokes_the_session(anon, users):
    settings = get_settings()
    uid = users["alice"].id
    token = create_access_token(settings, user_id=uid, login="alice", token_version=0)
    cookies = {settings.cookie_name: token}

    assert (await anon.get("/me", cookies=cookies)).status_code == 200
    assert (await anon.post("/auth/logout", cookies=cookies)).status_code == 200
    # The very same cookie is dead now.
    assert (await anon.get("/me", cookies=cookies)).status_code == 401


async def test_token_with_old_version_is_rejected(anon, users):
    settings = get_settings()
    stale = create_access_token(settings, user_id=users["alice"].id, login="alice", token_version=5)
    assert (await anon.get("/me", cookies={settings.cookie_name: stale})).status_code == 401


# --- per-user rate limits ---------------------------------------------------


async def test_post_creation_is_rate_limited(client):
    body = {"title": "t", "content": "", "category": "studio"}
    codes = [(await client.post("/posts", json=body)).status_code for _ in range(12)]
    assert codes[0] == 201 and 429 in codes


# --- token encryption key fallback -----------------------------------------


def test_tokens_encrypted_before_a_dedicated_key_still_decrypt():
    legacy = crypto._build_fernet("", "jwt-secret")
    stored = legacy.encrypt(b"42-token")
    new_key = Fernet.generate_key().decode()
    current = crypto._build_fernet(new_key, "jwt-secret")
    assert current.decrypt(stored) == b"42-token"
    # New writes use the dedicated key: the legacy-only setup cannot read them.
    fresh = current.encrypt(b"x")
    with pytest.raises(Exception):  # noqa: B017 - InvalidToken
        legacy.decrypt(fresh)
