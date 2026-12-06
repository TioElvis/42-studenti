"""In-process WebSocket fan-out for live Bacheca updates.

A single :class:`ConnectionManager` keeps the set of open sockets and broadcasts
JSON events to all of them. Routers publish events after a successful mutation
(presentation concern), so the service layer stays transport-agnostic.

This is a single-process broadcaster (Render free tier runs one instance). For multi-worker / horizontal scaling,
swap it for a shared pub/sub (e.g. Redis) behind the same `broadcast` call.
"""

from __future__ import annotations

from uuid import UUID

import asyncio
import json
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger("app.realtime")


# Open sockets allowed per student (several tabs/devices) and the longest a
# single client may stall a broadcast before it is dropped.
MAX_CONNECTIONS_PER_USER = 5
_SEND_TIMEOUT = 5.0


class ConnectionManager:
    def __init__(self) -> None:
        self._active: dict[WebSocket, int] = {}  # socket -> user id

    async def connect(self, websocket: WebSocket, user_id: UUID) -> bool:
        """Accept the socket; ``False`` (not accepted) over the per-user cap."""
        if sum(1 for u in self._active.values() if u == user_id) >= MAX_CONNECTIONS_PER_USER:
            return False
        await websocket.accept()
        self._active[websocket] = user_id
        return True

    async def disconnect(self, websocket: WebSocket) -> None:
        self._active.pop(websocket, None)

    async def broadcast(self, event_type: str, data: dict[str, Any]) -> None:
        """Send one event to every connected client in parallel; a client that
        errors or stalls past the timeout is dropped instead of delaying the rest."""
        payload = json.dumps({"type": event_type, "data": data}, default=str)
        targets = list(self._active)

        async def _send(ws: WebSocket) -> WebSocket | None:
            try:
                await asyncio.wait_for(ws.send_text(payload), timeout=_SEND_TIMEOUT)
            except Exception:  # noqa: BLE001 - any send failure means the socket is gone
                return ws
            return None

        for dead in await asyncio.gather(*(_send(ws) for ws in targets)):
            if dead is not None:
                self._active.pop(dead, None)


# Process-wide singleton used by the routers.
manager = ConnectionManager()
