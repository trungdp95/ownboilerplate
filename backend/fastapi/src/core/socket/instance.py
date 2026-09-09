"""Singleton AsyncServer instance — mirror của core/socket/index.js (get_io/set_io).

Cho phép mọi feature emit real-time (vd `io.emit(..., room=f"user:{id}")`) mà
không cần biết socket server khởi tạo ở đâu.
"""

_io = None


def set_io(io) -> None:
    global _io
    _io = io


def get_io():
    return _io


async def emit_to_user(uid, event: str, data) -> None:
    """Emit tới room user:<uid> nếu socket server đã init; no-op nếu chưa."""
    if _io is not None:
        await _io.emit(event, data, room=f"user:{uid}")


async def emit_to_room(room: str, event: str, data) -> None:
    if _io is not None:
        await _io.emit(event, data, room=room)
