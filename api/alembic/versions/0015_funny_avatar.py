"""funny profile picture chosen by the student

Revision ID: 0015_funny_avatar
Revises: 0014_trigram_search
Create Date: 2026-12-04
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0015_funny_avatar"
down_revision: str | None = "0014_trigram_search"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("funny_avatar_url", sa.String(512), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "funny_avatar_url")
