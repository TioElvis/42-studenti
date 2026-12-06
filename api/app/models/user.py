"""The ``User`` model: a flat, role-free 42 student.

There are no admin/BDE roles anywhere. Every authenticated user is a student;
authorization is strictly ownership-based (enforced in the service layer).
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin
from .enums import PostNotify

if TYPE_CHECKING:
    from .comment import Comment
    from .like import PostLike
    from .post import Post


class User(Base, TimestampMixin):
    __tablename__ = "users"

    # Opaque, randomly generated identifier: carries no 42 Intra data.
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # The 42 login is the only link to the Intra: every lookup goes through it.
    login: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    display_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    # The funny picture chosen here; the 42 photo is never stored or shown.
    funny_avatar_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    campus: Mapped[str | None] = mapped_column(String(128), nullable=True)

    # --- Notification preferences ---
    notify_posts: Mapped[PostNotify] = mapped_column(
        SAEnum(
            PostNotify,
            name="post_notify",
            native_enum=False,
            length=16,
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=PostNotify.FOLLOWED,
        server_default="followed",
    )
    notify_comments: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="true"
    )
    notify_follows: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="true"
    )

    # 42 user tokens (encrypted at rest) to act on 42 on the student's behalf.
    intra_access_token_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    intra_refresh_token_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    intra_token_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Bumped on logout: session JWTs carry the version they were issued with,
    # so older ones stop working (server-side revocation).
    token_version: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )

    @property
    def avatar_url(self) -> str | None:
        """The picture shown to everyone (None until a funny one is picked)."""
        return self.funny_avatar_url

    @property
    def has_funny_avatar(self) -> bool:
        return self.funny_avatar_url is not None

    posts: Mapped[list["Post"]] = relationship(
        back_populates="author", cascade="all, delete-orphan"
    )
    comments: Mapped[list["Comment"]] = relationship(
        back_populates="author", cascade="all, delete-orphan"
    )
    likes: Mapped[list["PostLike"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
