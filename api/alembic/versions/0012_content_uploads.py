"""content uploaders (who may replace or delete a Materiale file)

Revision ID: 0012_content_uploads
Revises: 0011_push_subscriptions
Create Date: 2026-11-30
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0012_content_uploads"
down_revision: str | None = "0011_push_subscriptions"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Files added before uploaders were recorded: (42 login, path under material/).
# The path must match GitHub byte for byte: the file name has a different
# apostrophe from its folder and a decomposed "è" (e + combining accent).
_EARLIER_UPLOADS = [
    (
        "etaranti",
        "workshop/Cos'è un Project Manager (e cosa c'entra un marshmallow) by etaranti/"
        "Cos\u2019e\u0300 un Project Manager.pdf",
    ),
]


def upgrade() -> None:
    op.create_table(
        "content_uploads",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("section", sa.String(length=16), nullable=False),
        sa.Column("path", sa.String(length=512), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("section", "path", name="uq_content_upload"),
    )
    op.create_index("ix_content_uploads_user_id", "content_uploads", ["user_id"])

    # No-op on databases where the student never logged in.
    for login, path in _EARLIER_UPLOADS:
        op.execute(
            sa.text(
                "INSERT INTO content_uploads (section, path, user_id) "
                "SELECT 'material', :path, id FROM users WHERE lower(login) = :login"
            ).bindparams(path=path, login=login)
        )


def downgrade() -> None:
    op.drop_table("content_uploads")
