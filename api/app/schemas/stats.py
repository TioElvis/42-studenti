"""DTOs for the leaderboards ("Classifiche")."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class StatRow(BaseModel):
    """One leaderboard entry. ``value`` is a count, points, a level, or seconds."""

    login: str
    display_name: str | None = None
    avatar_url: str | None = None
    value: float


class Standing(BaseModel):
    """A student's place in one ranking (``rank`` is 1-based)."""

    rank: int
    value: float


class StatsOut(BaseModel):
    followers: list[StatRow] = []  # live, from our DB
    daje: list[StatRow] = []  # live, from our DB (likes received, own likes excluded)
    posts: list[StatRow] = []  # live, from our DB
    comments: list[StatRow] = []  # live, from our DB
    wallet: list[StatRow] = []  # from 42, refreshed in the background
    cluster: list[StatRow] = []  # seconds logged in at the cluster, last 30 days (42)
    level: list[StatRow] = []  # common-core level (42)
    correction: list[StatRow] = []  # evaluation points (42)
    # login -> ranking name -> place, for every listed student and the caller.
    standings: dict[str, dict[str, Standing]] = {}
    ranked: dict[str, int] = {}  # ranking name -> how many students are in it
    intra_ready: bool = False  # False until the first 42 snapshot has been built
    intra_updated_at: datetime | None = None
    cluster_days: int = 30
