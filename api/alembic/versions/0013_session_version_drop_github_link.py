"""session revocation version; drop the per-student GitHub link

Revision ID: 0013_session_version
Revises: 0012_content_uploads
Create Date: 2026-12-02
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0013_session_version"
down_revision: str | None = "0012_content_uploads"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Session JWTs carry this number; logout bumps it to revoke every old cookie.
    op.add_column(
        "users",
        sa.Column("token_version", sa.Integer(), nullable=False, server_default="0"),
    )
    # Contributions use the server token only: the stored GitHub tokens are dead weight.
    op.drop_column("users", "github_token_enc")
    op.drop_column("users", "github_username")


def downgrade() -> None:
    op.add_column("users", sa.Column("github_username", sa.String(length=100), nullable=True))
    op.add_column("users", sa.Column("github_token_enc", sa.Text(), nullable=True))
    op.drop_column("users", "token_version")
