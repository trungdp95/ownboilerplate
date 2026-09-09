"""Feature socket events cho messages — mirror messages/socket.js.

message:typing: relay typing indicator giữa 2 user nếu đã có conversation.
"""

from core.database.connection import get_pool
from core.socket.instance import emit_to_user
from core.socket.server import sio, uid_of
from features.messages.models.message_model import find_conversation


@sio.on("message:typing")
async def _typing(sid, payload=None):
    payload = payload or {}
    uid = uid_of(sid)
    if uid is None:
        return
    try:
        receiver_id = int(payload.get("receiver_id"))
    except (TypeError, ValueError):
        return
    if receiver_id < 1 or receiver_id == int(uid):
        return
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await find_conversation(uid, receiver_id, conn):
            return
    await emit_to_user(
        receiver_id,
        "message:typing",
        {
            "sender_id": str(uid),
            "conversation_id": str(payload["conversation_id"]) if payload.get("conversation_id") else None,
            "typing": payload.get("typing") is True,
        },
    )
