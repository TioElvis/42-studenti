"""Privacy / data minimisation: UUID ids, no Intra metadata, login-based lookups,
tokens encrypted at rest with TOKEN_ENCRYPTION_KEY."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import pytest
import respx
from cryptography.fernet import Fernet
from httpx import Response
from sqlalchemy import func, select

from app import crypto
from app.config import get_settings
from app.database import get_sessionmaker
from app.intra import EventsProvider
from app.intra_user import TokenBundle, apply_tokens
from app.models.user import User
from app.routers.auth import _parse_me
from app.security import TokenError, create_access_token, decode_claims
from app.services import users as users_service

REMOVED = {"intra_id", "email", "intra_avatar_url", "avatar_url_intra", "login_count", "last_login_at"}


def test_user_columns_are_minimal():
    cols = set(User.__table__.columns.keys())
    assert not (cols & REMOVED) and "avatar_url" not in cols
    assert "funny_avatar_url" in cols and "login" in cols
    assert {"intra_access_token_enc", "intra_refresh_token_enc"} <= cols
    assert User.__table__.c.id.type.python_type is uuid.UUID


def test_migration_revision_fits_alembic_version():
    import importlib.util, pathlib

    path = pathlib.Path(__file__).parent.parent / "alembic/versions/0016_user_uuid_privacy.py"
    spec = importlib.util.spec_from_file_location("m0016", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert len(mod.revision) <= 32 and mod.down_revision == "0015_funny_avatar"


async def test_ids_are_generated_uuids(users):
    assert isinstance(users["alice"].id, uuid.UUID)
    assert users["alice"].id != users["bob"].id


async def test_me_exposes_no_personal_fields(client):
    body = (await client.get("/me")).json()
    uuid.UUID(body["id"])
    assert not ({"email", "intra_id", "login_count", "last_login_at"} & body.keys())


def test_parse_me_keeps_only_login_name_campus():
    p = _parse_me(
        {"id": 5, "login": "x", "email": "x@y.z", "image": {"link": "https://i/x.jpg"},
         "displayname": "X", "campus": [{"id": 61, "name": "Rome"}]}
    )
    assert set(vars(p)) == {"login", "display_name", "campus", "campus_ids"}
    with pytest.raises(Exception):
        _parse_me({"id": 5})  # no login


async def test_upsert_is_keyed_by_login(engine):
    maker = get_sessionmaker()
    async with maker() as s:
        first = await users_service.upsert_from_intra(
            s, users_service.IntraProfile(login="carla", display_name="Carla", campus="Roma")
        )
        again = await users_service.upsert_from_intra(
            s, users_service.IntraProfile(login="carla", display_name="Carla R.", campus="Roma")
        )
        assert first.id == again.id and again.display_name == "Carla R."
        assert await s.scalar(select(func.count(User.id))) == 1


def test_jwt_subject_must_be_uuid():
    settings = get_settings()
    uid = uuid.uuid4()
    assert decode_claims(settings, create_access_token(settings, user_id=uid, login="a"))[0] == uid
    from jose import jwt

    legacy = jwt.encode(
        {"sub": "42", "iss": "42-studenti", "exp": 4102444800},
        settings.jwt_secret, algorithm=settings.jwt_algorithm,
    )
    with pytest.raises(TokenError):  # old integer-id sessions are rejected
        decode_claims(settings, legacy)


async def test_registrations_are_looked_up_by_login(engine):
    provider = EventsProvider(get_settings())
    with respx.mock(assert_all_called=False) as mock:
        mock.post("https://api.intra.42.fr/oauth/token").mock(
            return_value=Response(200, json={"access_token": "t", "expires_in": 7200})
        )
        route = mock.get("https://api.intra.42.fr/v2/users/alice/events_users").mock(
            return_value=Response(200, json=[{"id": 77, "event_id": 5}])
        )
        assert await provider.registrations("alice", [5]) == {5: 77}
        assert "user_id" not in str(route.calls[0].request.url)
        # A login that isn't a plain 42 login is never put in a URL path.
        assert await provider.registrations("../me", [5]) is None


async def test_tokens_encrypted_at_rest_and_roundtrip(engine, users, monkeypatch):
    key = Fernet.generate_key().decode()
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", key)
    get_settings.cache_clear()
    crypto._fernet.cache_clear()
    try:
        maker = get_sessionmaker()
        async with maker() as s:
            u = await s.get(User, users["alice"].id)
            apply_tokens(u, TokenBundle("access-secret", "refresh-secret", 3600))
            await s.commit()
        async with maker() as s:
            u = await s.get(User, users["alice"].id)
            assert "secret" not in (u.intra_access_token_enc or "")
            assert "secret" not in (u.intra_refresh_token_enc or "")
            # Decryptable with the configured key alone.
            assert Fernet(key.encode()).decrypt(u.intra_access_token_enc.encode()) == b"access-secret"
            assert crypto.decrypt(u.intra_refresh_token_enc) == "refresh-secret"
        assert crypto.decrypt("not-a-token") is None
    finally:
        monkeypatch.undo()
        get_settings.cache_clear()
        crypto._fernet.cache_clear()


def test_every_primary_key_is_a_uuid():
    from app.models import Base

    for table in Base.metadata.sorted_tables:
        (pk,) = table.primary_key.columns
        assert pk.type.python_type is uuid.UUID, table.name
    # 42's own ids are the only integer id-like columns left, and are not keys.
    ei = Base.metadata.tables["event_interests"]
    assert ei.c.event_id.type.python_type is int and not ei.c.event_id.primary_key


def test_new_ids_are_fully_random_v4():
    from app.models.base import new_id

    ids = [new_id() for _ in range(500)]
    assert all(i.version == 4 for i in ids) and len(set(ids)) == len(ids)


async def test_feed_pagination_uses_created_at_not_id(client):
    from datetime import datetime, timedelta, timezone

    from app.models.post import Post

    base = datetime(2026, 1, 1, tzinfo=timezone.utc)
    async with get_sessionmaker()() as s:
        author = await s.scalar(select(User).where(User.login == "alice"))
        for n in range(7):  # random ids, increasing created_at
            s.add(Post(author_id=author.id, title=f"t{n}", content="c", category="off_topic",
                       created_at=base + timedelta(minutes=n)))
        await s.commit()
    seen: list[str] = []
    cursor = None
    while True:
        params = {"limit": 3, **({"cursor": cursor} if cursor else {})}
        page = (await client.get("/posts", params=params)).json()
        seen += [p["title"] for p in page["items"]]
        cursor = page["next_cursor"]
        if cursor is None:
            break
    assert seen == [f"t{n}" for n in range(6, -1, -1)]  # newest first, no gaps/repeats
