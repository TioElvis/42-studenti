"""Who added each Materiale file. Only that student may replace or delete it."""

from __future__ import annotations

from uuid import UUID

from collections.abc import Collection

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.content_upload import ContentUpload


async def owned_paths(session: AsyncSession, *, user_id: UUID, section: str) -> set[str]:
    """Paths (relative to the section root) that this student added."""
    stmt = select(ContentUpload.path).where(
        ContentUpload.user_id == user_id, ContentUpload.section == section
    )
    return set(await session.scalars(stmt))


async def record(session: AsyncSession, *, user_id: UUID, section: str, path: str) -> None:
    """Remember the uploader. An existing row is reassigned: callers only get here
    for another student's path when the file had vanished from GitHub."""
    stmt = select(ContentUpload).where(
        ContentUpload.section == section, ContentUpload.path == path
    )
    row = await session.scalar(stmt)
    if row is None:
        session.add(ContentUpload(section=section, path=path, user_id=user_id))
    else:
        row.user_id = user_id
    await session.commit()


async def forget(session: AsyncSession, *, section: str, paths: Collection[str]) -> None:
    """Drop the records of deleted files."""
    await session.execute(
        delete(ContentUpload).where(
            ContentUpload.section == section, ContentUpload.path.in_(paths)
        )
    )
    await session.commit()
