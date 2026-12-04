"""The authenticated student's own profile."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..deps import CurrentUser, LimitWrites, SessionDep
from ..schemas.user import AvatarRegenerate, UserMe
from ..services import avatars as avatars_service
from ..services import users as users_service

router = APIRouter(tags=["me"])


@router.get("/me", response_model=UserMe)
async def read_me(user: CurrentUser) -> UserMe:
    return UserMe.model_validate(user)


@router.post("/me/avatar", response_model=UserMe, dependencies=[Depends(LimitWrites)])
async def regenerate_avatar(
    body: AvatarRegenerate, session: SessionDep, user: CurrentUser
) -> UserMe:
    """Replace your picture with a new funny one."""
    url = avatars_service.funny_avatar_url(body.style)
    return UserMe.model_validate(await users_service.set_funny_avatar(session, user, url))


@router.delete("/me/avatar", response_model=UserMe, dependencies=[Depends(LimitWrites)])
async def reset_avatar(session: SessionDep, user: CurrentUser) -> UserMe:
    """Go back to the 42 photo."""
    return UserMe.model_validate(await users_service.set_funny_avatar(session, user, None))
