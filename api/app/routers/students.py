"""Student search endpoint (autocomplete over app students)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response

from ..deps import CurrentUser, EventsProviderDep, IntraStatsDep, LimitSearch, SessionDep, SettingsDep
from ..schemas.stats import StatsOut
from ..schemas.user import StudentPage, StudentPreviewItem, UserPublic
from ..services import students as students_service

router = APIRouter(prefix="/students", tags=["students"])


@router.get("", response_model=list[UserPublic], dependencies=[Depends(LimitSearch)])
async def search_students(
    user: CurrentUser,
    session: SessionDep,
    settings: SettingsDep,
    response: Response,
    q: str = Query("", max_length=64),
    limit: int = Query(20, ge=1, le=50),
) -> list[UserPublic]:
    """Find app students by login or display name (min 2 chars; else empty)."""
    results = await students_service.search(session, q=q, limit=limit)
    response.headers["Cache-Control"] = f"private, max-age={settings.http_cache_seconds}"
    return results


@router.get("/page", response_model=StudentPage, dependencies=[Depends(LimitSearch)])
async def students_page(
    user: CurrentUser,
    session: SessionDep,
    settings: SettingsDep,
    response: Response,
    q: str = Query("", max_length=64),
    page: int = Query(1, ge=1, le=100_000),
    page_size: int = Query(20, ge=1, le=50),
) -> StudentPage:
    """Paginated directory of app students; ``q`` (2+ chars) filters it."""
    result = await students_service.list_page(session, q=q, page=page, page_size=page_size)
    response.headers["Cache-Control"] = f"private, max-age={settings.http_cache_seconds}"
    return result


@router.get(
    "/preview", response_model=list[StudentPreviewItem], dependencies=[Depends(LimitSearch)]
)
async def students_preview(
    user: CurrentUser,
    session: SessionDep,
    intra: EventsProviderDep,
    response: Response,
    q: str = Query("", max_length=64),
) -> list[StudentPreviewItem]:
    """A few suggestions while typing: app students plus 42 Roma students not on
    the app yet (min 2 chars; else empty)."""
    results = await students_service.preview(session, intra, q=q)
    response.headers["Cache-Control"] = "private, max-age=30"
    return results


@router.get("/stats", response_model=StatsOut)
async def students_stats(
    user: CurrentUser,
    session: SessionDep,
    settings: SettingsDep,
    intra_stats: IntraStatsDep,
    response: Response,
) -> StatsOut:
    """Leaderboards: followers, Daje, posts and comments (live, our DB) and
    wallet, cluster time, level and evaluation points (42 snapshot, refreshed in
    the background — never fetched per request)."""
    students = await students_service.recent_students(session, limit=settings.stats_max_users)
    by_login = {u.login: u for u in students}
    snap = intra_stats.get(list(by_login))  # may kick off a background refresh
    rankings = {
        "followers": await students_service.rank_followers(session),
        "daje": await students_service.rank_daje(session),
        "posts": await students_service.rank_posts(session),
        "comments": await students_service.rank_comments(session),
    }
    if snap is not None:
        for name in ("wallet", "cluster", "level", "correction"):
            rankings[name] = students_service.rank_from_snapshot(getattr(snap, name), by_login)
    tops, standings = students_service.summarize(rankings, me=user.login)
    # Short private cache: the live rankings shouldn't be stale for long.
    response.headers["Cache-Control"] = "private, max-age=30"
    return StatsOut(
        **tops,
        standings=standings,
        ranked={name: len(rows) for name, rows in rankings.items()},
        intra_ready=snap is not None,
        intra_updated_at=snap.updated_at if snap else None,
    )
