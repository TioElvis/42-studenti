"""Student search: find app students by login or display name.

Covers students who've used the app (all 42 Roma). To reach a 42 Roma student
who isn't in the app yet, the frontend jumps to their exact login via the
42-driven profile.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Protocol

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..intra import IntraLoginHit
from ..models.comment import Comment
from ..models.follow import Follow
from ..models.like import PostLike
from ..models.post import Post
from ..models.user import User
from ..schemas.stats import Standing, StatRow
from ..schemas.user import StudentPage, StudentPreviewItem, UserPublic

MIN_QUERY = 2


async def search(session: AsyncSession, *, q: str, limit: int) -> list[UserPublic]:
    q = q.strip()
    if len(q) < MIN_QUERY:
        return []
    # Escape LIKE wildcards in user input so they match literally.
    esc = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    pattern = f"%{esc}%"
    rows = await session.execute(
        select(User)
        .where(
            or_(
                User.login.ilike(pattern, escape="\\"),
                User.display_name.ilike(pattern, escape="\\"),
            )
        )
        .order_by(User.login)
        .limit(limit)
    )
    return [UserPublic.model_validate(u) for u in rows.scalars().all()]


PREVIEW_LIMIT = 6


class _LoginSearch(Protocol):
    async def search_logins(self, prefix: str, limit: int = ...) -> Sequence[IntraLoginHit]: ...


async def preview(
    session: AsyncSession, intra: _LoginSearch, *, q: str, limit: int = PREVIEW_LIMIT
) -> list[StudentPreviewItem]:
    """A few suggestions while typing: app students first, then 42 Roma students
    who aren't on the app yet (deduplicated by login)."""
    q = q.strip()
    if len(q) < MIN_QUERY:
        return []
    items = [
        StudentPreviewItem(
            login=u.login, display_name=u.display_name, avatar_url=u.avatar_url, in_app=True
        )
        for u in await search(session, q=q, limit=limit)
    ]
    if len(items) < limit:
        seen = {i.login.lower() for i in items}
        for hit in await intra.search_logins(q, limit):
            if hit.login.lower() in seen:
                continue
            seen.add(hit.login.lower())
            items.append(
                StudentPreviewItem(login=hit.login, display_name=hit.display_name, in_app=False)
            )
            if len(items) >= limit:
                break
    return items


def _like_filter(q: str):
    """LIKE filter for a 2+ char query (wildcards escaped), else ``None``."""
    q = q.strip()
    if len(q) < MIN_QUERY:
        return None
    esc = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    pattern = f"%{esc}%"
    return or_(
        User.login.ilike(pattern, escape="\\"),
        User.display_name.ilike(pattern, escape="\\"),
    )


async def list_page(
    session: AsyncSession, *, q: str = "", page: int = 1, page_size: int = 20
) -> StudentPage:
    """The students directory, ordered by login, one page at a time.

    A query shorter than ``MIN_QUERY`` is ignored (lists everyone). ``page`` is
    1-based and clamped to the last page, so a stale page number never 404s.
    """
    where = _like_filter(q)
    count_stmt = select(func.count(User.id))
    if where is not None:
        count_stmt = count_stmt.where(where)
    total = int(await session.scalar(count_stmt) or 0)
    pages = max(1, -(-total // page_size))
    page = min(max(1, page), pages)

    stmt = select(User).order_by(User.login).offset((page - 1) * page_size).limit(page_size)
    if where is not None:
        stmt = stmt.where(where)
    rows = await session.execute(stmt)
    return StudentPage(
        items=[UserPublic.model_validate(u) for u in rows.scalars().all()],
        total=total,
        page=page,
        pages=pages,
    )


TOP_N = 10


def _row(u: User, value: float) -> StatRow:
    return StatRow(
        login=u.login, display_name=u.display_name, avatar_url=u.avatar_url, value=value
    )


# Each ranking returns every student with a positive value, best first
# (ties: login); ``summarize`` cuts the lists to ``TOP_N``.


async def rank_followers(session: AsyncSession) -> list[StatRow]:
    """Students by number of followers."""
    n = func.count(Follow.id)
    rows = await session.execute(
        select(User, n)
        .join(Follow, Follow.followee_id == User.id)
        .group_by(User.id)
        .order_by(n.desc(), User.login)
    )
    return [_row(u, c) for u, c in rows.all()]


async def rank_daje(session: AsyncSession) -> list[StatRow]:
    """Students by "Daje!" received on their posts. A student's own likes on
    their own posts don't count."""
    n = func.count(PostLike.id)
    rows = await session.execute(
        select(User, n)
        .join(Post, Post.author_id == User.id)
        .join(PostLike, PostLike.post_id == Post.id)
        .where(PostLike.user_id != Post.author_id)
        .group_by(User.id)
        .order_by(n.desc(), User.login)
    )
    return [_row(u, c) for u, c in rows.all()]


async def rank_posts(session: AsyncSession) -> list[StatRow]:
    """Students by number of posts."""
    n = func.count(Post.id)
    rows = await session.execute(
        select(User, n)
        .join(Post, Post.author_id == User.id)
        .group_by(User.id)
        .order_by(n.desc(), User.login)
    )
    return [_row(u, c) for u, c in rows.all()]


async def rank_comments(session: AsyncSession) -> list[StatRow]:
    """Students by number of comments."""
    n = func.count(Comment.id)
    rows = await session.execute(
        select(User, n)
        .join(Comment, Comment.author_id == User.id)
        .group_by(User.id)
        .order_by(n.desc(), User.login)
    )
    return [_row(u, c) for u, c in rows.all()]


def summarize(
    rankings: dict[str, list[StatRow]], *, me: str, limit: int = TOP_N
) -> tuple[dict[str, list[StatRow]], dict[str, dict[str, Standing]]]:
    """From full rankings: the top lists and the places of everyone shown (plus
    ``me``)."""
    tops = {name: rows[:limit] for name, rows in rankings.items()}
    shown = {me} | {r.login for rows in tops.values() for r in rows}
    standings: dict[str, dict[str, Standing]] = {}
    for name, rows in rankings.items():
        for i, r in enumerate(rows):
            if r.login in shown:
                standings.setdefault(r.login, {})[name] = Standing(rank=i + 1, value=r.value)
    return tops, standings


async def recent_students(session: AsyncSession, *, limit: int) -> list[User]:
    """The students the 42 snapshot is built for: most recently refreshed (logged in) first."""
    rows = await session.execute(
        select(User).order_by(User.updated_at.desc(), User.id).limit(limit)
    )
    return list(rows.scalars().all())


def rank_from_snapshot(
    values: Mapping[str, float], by_login: dict[str, User]
) -> list[StatRow]:
    """Positive values among students we know, best first (ties: login)."""
    ranked = sorted(
        ((lg, v) for lg, v in values.items() if v > 0 and lg in by_login),
        key=lambda kv: (-kv[1], kv[0]),
    )
    return [_row(by_login[lg], v) for lg, v in ranked]
