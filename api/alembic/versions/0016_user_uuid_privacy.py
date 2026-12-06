"""users: UUID primary key, drop personal/tracking fields

Privacy / data minimisation:
* ``users.id`` becomes a random UUID (all 12 referencing columns follow it,
  data preserved through a backfill by join);
* the 42 Intra id, email, 42 photo, login counter and last login are dropped:
  the 42 ``login`` is the only link to the Intra from now on.

Postgres only (``gen_random_uuid()``). The downgrade restores the *shape*
(integer ids, nullable columns) but the dropped data is gone for good.

Revision ID: 0016_user_uuid_privacy
Revises: 0015_funny_avatar
Create Date: 2026-12-06
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0016_user_uuid_privacy"  # 22 chars (alembic_version limit: 32)
down_revision: str | None = "0015_funny_avatar"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (table, column, indexed)
_REFS: list[tuple[str, str, bool]] = [
    ("posts", "author_id", True),
    ("comments", "author_id", True),
    ("post_likes", "user_id", True),
    ("post_rsvps", "user_id", True),
    ("follows", "follower_id", True),
    ("follows", "followee_id", True),
    ("notifications", "recipient_id", True),
    ("notifications", "actor_id", False),
    ("poll_votes", "user_id", True),
    ("push_subscriptions", "user_id", True),
    ("content_uploads", "user_id", True),
    ("event_interests", "user_id", True),
]

# Unique constraints / composite indexes that mention a converted column and
# vanish with it: (table, name, columns).
_UNIQUES: list[tuple[str, str, list[str]]] = [
    ("post_likes", "uq_post_like", ["user_id", "post_id"]),
    ("post_rsvps", "uq_post_rsvp", ["user_id", "post_id"]),
    ("follows", "uq_follow", ["follower_id", "followee_id"]),
    ("poll_votes", "uq_poll_vote", ["option_id", "user_id"]),
    ("event_interests", "uq_event_interest", ["user_id", "event_id"]),
]


def _require_postgres() -> None:
    if op.get_bind().dialect.name != "postgresql":
        raise NotImplementedError("0016_user_uuid_privacy supports PostgreSQL only")


def upgrade() -> None:
    _require_postgres()
    op.add_column("users", sa.Column("uuid", postgresql.UUID(as_uuid=True), nullable=True))
    op.execute("UPDATE users SET uuid = gen_random_uuid()")

    for table, col, _ in _REFS:
        # Dropping the old column also drops its FK, index and unique constraints.
        op.add_column(table, sa.Column(f"{col}_new", postgresql.UUID(as_uuid=True), nullable=True))
        op.execute(
            f"UPDATE {table} SET {col}_new = u.uuid FROM users u WHERE u.id = {table}.{col}"
        )
        op.drop_column(table, col)
        op.alter_column(table, f"{col}_new", new_column_name=col, nullable=False)

    op.drop_column("users", "id")  # takes the integer primary key with it
    op.alter_column("users", "uuid", new_column_name="id", nullable=False)
    op.create_primary_key("users_pkey", "users", ["id"])

    for table, col, indexed in _REFS:
        op.create_foreign_key(
            f"{table}_{col}_fkey", table, "users", [col], ["id"], ondelete="CASCADE"
        )
        if indexed:
            op.create_index(f"ix_{table}_{col}", table, [col])
    for table, name, cols in _UNIQUES:
        op.create_unique_constraint(name, table, cols)
    op.create_index(
        "ix_notifications_recipient_created", "notifications", ["recipient_id", "created_at"]
    )

    # Personal / tracking data we no longer keep.
    op.drop_index("ix_users_intra_id", table_name="users")
    for col in ("intra_id", "email", "avatar_url", "login_count", "last_login_at"):
        op.drop_column("users", col)


def downgrade() -> None:
    _require_postgres()
    op.add_column("users", sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "users", sa.Column("login_count", sa.Integer(), nullable=False, server_default="0")
    )
    op.add_column("users", sa.Column("avatar_url", sa.String(512), nullable=True))
    op.add_column("users", sa.Column("email", sa.String(255), nullable=True))
    # The real 42 ids are gone: unique placeholders keep the schema valid.
    op.add_column("users", sa.Column("intra_id", sa.BigInteger(), nullable=True))
    op.add_column("users", sa.Column("int_id", sa.Integer(), nullable=True))
    op.execute("CREATE SEQUENCE users_int_id_seq")
    op.execute("UPDATE users SET int_id = nextval('users_int_id_seq'), intra_id = -nextval('users_int_id_seq')")
    op.alter_column("users", "intra_id", nullable=False)
    op.create_index("ix_users_intra_id", "users", ["intra_id"])
    op.create_unique_constraint("uq_users_intra_id", "users", ["intra_id"])

    for table, col, _ in _REFS:
        op.add_column(table, sa.Column(f"{col}_old", sa.Integer(), nullable=True))
        op.execute(
            f"UPDATE {table} SET {col}_old = u.int_id FROM users u WHERE u.id = {table}.{col}"
        )
        op.drop_column(table, col)
        op.alter_column(table, f"{col}_old", new_column_name=col, nullable=False)

    op.drop_column("users", "id")
    op.alter_column("users", "int_id", new_column_name="id", nullable=False)
    op.execute("ALTER TABLE users ALTER COLUMN id SET DEFAULT nextval('users_int_id_seq')")
    op.execute("ALTER SEQUENCE users_int_id_seq OWNED BY users.id")
    op.create_primary_key("users_pkey", "users", ["id"])

    for table, col, indexed in _REFS:
        op.create_foreign_key(
            f"{table}_{col}_fkey", table, "users", [col], ["id"], ondelete="CASCADE"
        )
        if indexed:
            op.create_index(f"ix_{table}_{col}", table, [col])
    for table, name, cols in _UNIQUES:
        op.create_unique_constraint(name, table, cols)
    op.create_index(
        "ix_notifications_recipient_created", "notifications", ["recipient_id", "created_at"]
    )
