"""Declarative base and shared column mixins."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Shared declarative base for every ORM model."""


class TimestampMixin:
    """``created_at`` / ``updated_at`` managed by the database clock (UTC)."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


def new_id() -> uuid.UUID:
    """A fully random (v4) UUID. Ids carry no order nor information: lists are
    sorted and paginated by ``created_at`` (then id as tie-break), never by id."""
    return uuid.uuid4()
