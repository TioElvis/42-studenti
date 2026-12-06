"""The ``ContentUpload`` model: who added a Materiale file."""

from __future__ import annotations

import uuid

from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base, TimestampMixin, new_id


class ContentUpload(Base, TimestampMixin):
    __tablename__ = "content_uploads"
    __table_args__ = (UniqueConstraint("section", "path", name="uq_content_upload"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=new_id)
    section: Mapped[str] = mapped_column(String(16), nullable=False)
    # Path relative to the section root, e.g. "exam02/notes.md".
    path: Mapped[str] = mapped_column(String(512), nullable=False)
    # The student who added the file: the only one who may replace or delete it.
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
