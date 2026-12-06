"""User service: upsert the local student record from a 42 profile."""

from __future__ import annotations

from uuid import UUID

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.user import User


@dataclass(frozen=True)
class IntraProfile:
    """The subset of the 42 ``/me`` payload we persist (plus the campus ids used
    once at login to gate access — not stored). No id, email or photo: the
    ``login`` is our only link to the 42 Intra."""

    login: str
    display_name: str | None
    campus: str | None
    campus_ids: frozenset[int] = frozenset()


async def upsert_from_intra(session: AsyncSession, profile: IntraProfile) -> User:
    """Create or update the local user keyed by their 42 ``login``."""
    result = await session.execute(select(User).where(User.login == profile.login))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(login=profile.login)
        session.add(user)

    # Refresh mutable profile fields on every login.
    user.display_name = profile.display_name
    user.campus = profile.campus

    await session.commit()
    await session.refresh(user)
    return user


async def set_funny_avatar(session: AsyncSession, user: User, url: str | None) -> User:
    """Set the student's funny picture; ``None`` goes back to the initials."""
    row = await session.get_one(User, user.id)
    row.funny_avatar_url = url
    await session.commit()
    await session.refresh(row)
    return row


async def get_by_id(session: AsyncSession, user_id: UUID) -> User | None:
    return await session.get(User, user_id)
