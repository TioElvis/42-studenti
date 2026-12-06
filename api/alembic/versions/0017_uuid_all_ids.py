"""every table: random UUID primary key instead of an integer

Companion to 0016 (users). All ids become fully random UUIDs (v4, from
``gen_random_uuid()``): they carry no order nor information. Lists and cursors
therefore sort by ``created_at`` (id as tie-break), never by id. New rows get
v4 ids from the application (``app.models.base.new_id``).

42's own ids (``event_interests.event_id`` / ``intra_events_user_id``) stay
integers: they are not ours.

Postgres only. The downgrade renumbers rows 1..N in (created_at, id) order.

Revision ID: 0017_uuid_all_ids
Revises: 0016_user_uuid_privacy
Create Date: 2026-12-06
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0017_uuid_all_ids"  # 17 chars (alembic_version limit: 32)
down_revision: str | None = "0016_user_uuid_privacy"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

UUID = postgresql.UUID(as_uuid=True)

_TABLES = [
    "posts", "comments", "post_likes", "post_rsvps", "follows", "notifications",
    "poll_options", "poll_votes", "push_subscriptions", "content_uploads", "event_interests",
]

# (table, column, parent table, nullable, indexed, ON DELETE)
_REFS: list[tuple[str, str, str, bool, bool, str]] = [
    ("comments", "post_id", "posts", False, True, "CASCADE"),
    ("post_likes", "post_id", "posts", False, True, "CASCADE"),
    ("post_rsvps", "post_id", "posts", False, True, "CASCADE"),
    ("poll_options", "post_id", "posts", False, True, "CASCADE"),
    ("notifications", "post_id", "posts", True, False, "CASCADE"),
    ("comments", "parent_id", "comments", True, True, "SET NULL"),
    ("poll_votes", "option_id", "poll_options", False, True, "CASCADE"),
]

# Unique constraints that vanish with a converted column.
_UNIQUES: list[tuple[str, str, list[str]]] = [
    ("post_likes", "uq_post_like", ["user_id", "post_id"]),
    ("post_rsvps", "uq_post_rsvp", ["user_id", "post_id"]),
    ("poll_votes", "uq_poll_vote", ["option_id", "user_id"]),
]


def _require_postgres() -> None:
    if op.get_bind().dialect.name != "postgresql":
        raise NotImplementedError("0017_uuid_all_ids supports PostgreSQL only")


def _restore_constraints() -> None:
    for table, col, parent, _nullable, indexed, ondelete in _REFS:
        op.create_foreign_key(
            f"{table}_{col}_fkey", table, parent, [col], ["id"], ondelete=ondelete
        )
        if indexed:
            op.create_index(f"ix_{table}_{col}", table, [col])
    for table, name, cols in _UNIQUES:
        op.create_unique_constraint(name, table, cols)


def upgrade() -> None:
    _require_postgres()
    for t in _TABLES:
        op.add_column(t, sa.Column("uuid", UUID, nullable=True))
        op.execute(f"UPDATE {t} SET uuid = gen_random_uuid()")  # fully random (v4)

    for table, col, parent, nullable, _idx, _od in _REFS:
        op.add_column(table, sa.Column(f"{col}_new", UUID, nullable=True))
        op.execute(
            f"UPDATE {table} SET {col}_new = p.uuid FROM {parent} p WHERE p.id = {table}.{col}"
        )
        op.drop_column(table, col)  # also drops its FK, index and uniques
        op.alter_column(table, f"{col}_new", new_column_name=col, nullable=nullable)

    for t in _TABLES:
        op.drop_column(t, "id")  # takes the integer primary key with it
        op.alter_column(t, "uuid", new_column_name="id", nullable=False)
        op.create_primary_key(f"{t}_pkey", t, ["id"])

    _restore_constraints()


def downgrade() -> None:
    _require_postgres()
    for t in _TABLES:
        op.add_column(t, sa.Column("int_id", sa.Integer(), nullable=True))
        op.execute(
            f"UPDATE {t} SET int_id = s.rn FROM "
            f"(SELECT id, row_number() OVER (ORDER BY created_at, id) AS rn FROM {t}) s WHERE s.id = {t}.id"
        )

    for table, col, parent, nullable, _idx, _od in _REFS:
        op.add_column(table, sa.Column(f"{col}_old", sa.Integer(), nullable=True))
        op.execute(
            f"UPDATE {table} SET {col}_old = p.int_id FROM {parent} p WHERE p.id = {table}.{col}"
        )
        op.drop_column(table, col)
        op.alter_column(table, f"{col}_old", new_column_name=col, nullable=nullable)

    for t in _TABLES:
        seq = f"{t}_id_seq"
        op.drop_column(t, "id")
        op.alter_column(t, "int_id", new_column_name="id", nullable=False)
        op.execute(f"CREATE SEQUENCE {seq}")
        op.execute(f"SELECT setval('{seq}', COALESCE((SELECT max(id) FROM {t}), 0) + 1, false)")
        op.execute(f"ALTER TABLE {t} ALTER COLUMN id SET DEFAULT nextval('{seq}')")
        op.execute(f"ALTER SEQUENCE {seq} OWNED BY {t}.id")
        op.create_primary_key(f"{t}_pkey", t, ["id"])

    _restore_constraints()
