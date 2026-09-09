"""Socket.IO server — mirror của core/socket/server.js.

- Xác thực JWT khi connect (client gửi qua `auth.token` hoặc query `token`)
- Presence (online/offline + heartbeat + watch_status)
- Feature handler registry: feature layer đăng ký event riêng qua
  `register_socket_handler()` khi module được import (side-effect) — core không
  biết event của feature nên không có circular import.

Dùng python-socketio (ASGI). `init_socket(fastapi_app)` mount server vào
`/socket.io` và set singleton qua `set_io()`.
"""

import os
from typing import Callable, List

import jwt
import socketio

from core.config.jwt import JWT_ALGORITHM, JWT_SECRET
from core.socket.instance import set_io
from core.socket.presence import (
    get_presence,
    mark_off_messages_tab,
    mark_offline,
    mark_online,
)

_feature_handlers: List[Callable] = []


def register_socket_handler(handler: Callable) -> None:
    """handler(sio, sid, uid) — được gọi 1 lần mỗi connection sau khi auth xong.
    Handler tự đăng ký `@sio.on(...)` hoặc dùng `sio.on(event, fn)`.
    Vì python-socketio đăng ký handler theo event name (global, không theo sid),
    feature nên đăng ký handler 1 lần ở module import — xem messages/socket.py."""
    _feature_handlers.append(handler)


def _origins() -> list:
    raw = os.environ.get("ALLOWED_ORIGINS")
    if not raw:
        return ["http://localhost:3000", "http://localhost:3001"]
    return [o.strip() for o in raw.split(",") if o.strip()]


sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins=_origins())

# sid -> uid (str)
_sid_uid: dict = {}


def uid_of(sid: str):
    return _sid_uid.get(sid)


@sio.event
async def connect(sid, environ, auth):
    token = (auth or {}).get("token") if auth else None
    if not token:
        qs = environ.get("QUERY_STRING", "")
        for part in qs.split("&"):
            if part.startswith("token="):
                token = part[6:]
                break
    if not token:
        raise socketio.exceptions.ConnectionRefusedError("Authentication required")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        raise socketio.exceptions.ConnectionRefusedError("Invalid token")

    uid = str(payload["id"])
    _sid_uid[sid] = uid
    mark_online(uid, sid)
    await sio.enter_room(sid, f"user:{uid}")
    await sio.emit("user:online_status", {"userId": uid, "online": True}, room=f"watching:{uid}")

    for handler in _feature_handlers:
        res = handler(sio, sid, uid)
        if hasattr(res, "__await__"):
            await res


@sio.on("user:heartbeat")
async def _heartbeat(sid):
    uid = _sid_uid.get(sid)
    if uid:
        mark_online(uid, sid)


@sio.on("user:watch_status")
async def _watch_status(sid, target_id):
    tid = str(target_id)
    await sio.enter_room(sid, f"watching:{tid}")
    p = get_presence(tid)
    await sio.emit(
        "user:online_status",
        {"userId": tid, "online": p["online"], "lastActive": p["lastActive"]},
        room=sid,
    )


@sio.on("user:unwatch_status")
async def _unwatch_status(sid, target_id):
    await sio.leave_room(sid, f"watching:{str(target_id)}")


@sio.event
async def disconnect(sid):
    uid = _sid_uid.pop(sid, None)
    if not uid:
        return

    async def _broadcast_offline(offline_uid, last_active):
        await sio.emit(
            "user:online_status",
            {"userId": offline_uid, "online": False, "lastActive": last_active.isoformat()},
            room=f"watching:{offline_uid}",
        )

    mark_offline(uid, sid, _broadcast_offline)
    mark_off_messages_tab(uid, sid)


def init_socket(fastapi_app):
    """Bọc FastAPI app bằng Socket.IO ASGI app (phục vụ /socket.io/, còn lại
    forward sang FastAPI) và set singleton. Trả về ASGI app để uvicorn phục vụ.

    TestClient vẫn dùng được `fastapi_app` gốc (không qua wrapper này)."""
    set_io(sio)
    return socketio.ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path="/socket.io")
