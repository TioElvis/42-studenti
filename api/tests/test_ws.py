"""Realtime layer: connection-manager fan-out and WebSocket auth gate."""

from __future__ import annotations

import json

import pytest
from starlette.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.main import create_app
from app.realtime import ConnectionManager


class _StubSocket:
    """Minimal stand-in for a Starlette WebSocket that records sent frames."""

    def __init__(self) -> None:
        self.sent: list[str] = []
        self.accepted = False

    async def accept(self) -> None:
        self.accepted = True

    async def send_text(self, text: str) -> None:
        self.sent.append(text)


async def test_manager_broadcasts_to_all_connected():
    manager = ConnectionManager()
    a, b = _StubSocket(), _StubSocket()
    await manager.connect(a, 1)
    await manager.connect(b, 2)

    await manager.broadcast("post.created", {"id": 7})

    for sock in (a, b):
        assert sock.accepted
        assert len(sock.sent) == 1
        msg = json.loads(sock.sent[0])
        assert msg == {"type": "post.created", "data": {"id": 7}}


async def test_manager_prunes_dead_sockets():
    manager = ConnectionManager()

    class _Broken(_StubSocket):
        async def send_text(self, text: str) -> None:
            raise RuntimeError("socket closed")

    good, bad = _StubSocket(), _Broken()
    await manager.connect(good, 1)
    await manager.connect(bad, 2)

    await manager.broadcast("post.deleted", {"id": 1})  # must not raise
    # The broken socket is dropped; a second broadcast only reaches the good one.
    await manager.broadcast("post.deleted", {"id": 2})
    assert len(good.sent) == 2


def test_ws_rejects_unauthenticated():
    # No cookie on the handshake -> server closes with a policy violation.
    client = TestClient(create_app())
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect("/ws"):
            pass


async def test_manager_caps_connections_per_user():
    from app.realtime import MAX_CONNECTIONS_PER_USER

    manager = ConnectionManager()
    for _ in range(MAX_CONNECTIONS_PER_USER):
        assert await manager.connect(_StubSocket(), 7) is True
    extra = _StubSocket()
    assert await manager.connect(extra, 7) is False
    assert not extra.accepted
    assert await manager.connect(_StubSocket(), 8) is True  # other users unaffected


async def test_slow_client_does_not_delay_the_others(monkeypatch):
    import asyncio

    from app import realtime

    monkeypatch.setattr(realtime, "_SEND_TIMEOUT", 0.05)
    manager = ConnectionManager()

    class _Stalled(_StubSocket):
        async def send_text(self, text: str) -> None:
            await asyncio.sleep(10)

    ok, stalled = _StubSocket(), _Stalled()
    await manager.connect(ok, 1)
    await manager.connect(stalled, 2)
    await asyncio.wait_for(manager.broadcast("x", {}), timeout=1)
    assert len(ok.sent) == 1
    assert stalled not in manager._active
