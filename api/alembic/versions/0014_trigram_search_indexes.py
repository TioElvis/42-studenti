"""trigram indexes for the ILIKE '%q%' searches (feed and student search)

Revision ID: 0014_trigram_search
Revises: 0013_session_version
Create Date: 2026-12-02
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op

revision: str = "0014_trigram_search"
down_revision: str | None = "0013_session_version"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (index name, table, column)
_INDEXES = [
    ("ix_posts_title_trgm", "posts", "title"),
    ("ix_posts_content_trgm", "posts", "content"),
    ("ix_comments_content_trgm", "comments", "content"),
    ("ix_users_login_trgm", "users", "login"),
    ("ix_users_display_name_trgm", "users", "display_name"),
]


def _is_postgres() -> bool:
    return op.get_bind().dialect.name == "postgresql"


def upgrade() -> None:
    if not _is_postgres():  # pg_trgm / GIN are Postgres-only
        return
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    for name, table, column in _INDEXES:
        op.execute(
            f"CREATE INDEX IF NOT EXISTS {name} ON {table} USING gin ({column} gin_trgm_ops)"
        )


def downgrade() -> None:
    if not _is_postgres():
        return
    for name, _, _ in _INDEXES:
        op.execute(f"DROP INDEX IF EXISTS {name}")
