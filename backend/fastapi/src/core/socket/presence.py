"""Presence tracking — mirror của backend/nodejs/src/core/socket/presence.py (presence.js).

Trạng thái online/offline theo user (nhiều tab/device) + debounce trước khi
broadcast offline + tracking user đang mở tab "messages" (để notifications bỏ
qua push khi người nhận đã thấy tin qua socket real-time).
"""

import asyncio
from datetime import datetime, timezone
from typing import Callable, Dict, Optional, Set

OFFLINE_DEBOUNCE_SECONDS = 30.0


class _Entry:
    __slots__ = ("sockets", "task", "last_active")

    def __init__(self, socket_id: str):
        self.sockets: Set[str] = {socket_id}
        self.task: Optional[asyncio.Task] = None
        self.last_active: datetime = datetime.now(timezone.utc)


_online: Dict[str, _Entry] = {}
_messages_tab: Dict[str, Set[str]] = {}


def mark_online(uid, socket_id: str) -> None:
    uid = str(uid)
    entry = _online.get(uid)
    if entry:
        if entry.task:
            entry.task.cancel()
            entry.task = None
        entry.sockets.add(socket_id)
        entry.last_active = datetime.now(timezone.utc)
    else:
        _online[uid] = _Entry(socket_id)


def mark_offline(uid, socket_id: str, on_offline: Optional[Callable] = None) -> None:
    """Gọi khi 1 socket disconnect. `on_offline(uid, last_active)` chạy sau debounce
    nếu đây là socket cuối cùng của user."""
    uid = str(uid)
    entry = _online.get(uid)
    if not entry:
        return
    entry.sockets.discard(socket_id)
    if entry.sockets:
        return

    last_active = entry.last_active

    async def _fire():
        try:
            await asyncio.sleep(OFFLINE_DEBOUNCE_SECONDS)
        except asyncio.CancelledError:
            return
        _online.pop(uid, None)
        if on_offline:
            res = on_offline(uid, last_active)
            if asyncio.iscoroutine(res):
                await res

    entry.task = asyncio.create_task(_fire())


def is_online(uid) -> bool:
    entry = _online.get(str(uid))
    return bool(entry and entry.sockets and entry.task is None)


def get_presence(uid) -> dict:
    entry = _online.get(str(uid))
    return {
        "online": is_online(uid),
        "lastActive": entry.last_active.isoformat() if entry else None,
    }


# ── Messages tab tracking ────────────────────────────────────────────────────

def mark_on_messages_tab(uid, socket_id: str) -> None:
    uid = str(uid)
    _messages_tab.setdefault(uid, set()).add(socket_id)


def mark_off_messages_tab(uid, socket_id: str) -> None:
    uid = str(uid)
    s = _messages_tab.get(uid)
    if not s:
        return
    s.discard(socket_id)
    if not s:
        _messages_tab.pop(uid, None)


def is_on_messages_tab(uid) -> bool:
    s = _messages_tab.get(str(uid))
    return bool(s)
