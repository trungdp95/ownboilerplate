import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from core.socket.instance import emit_to_user
from shared.helpers.errors import NotFoundError
from features.messages.schemas.message_schemas import DeleteMessagesRequest, SendMessageRequest
from features.messages.services import message_service


async def list_conversations(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return await message_service.list_conversations(
        request.state.user["id"], dict(request.query_params), db
    )


async def get_thread(
    user_id: str,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    me = request.state.user["id"]
    thread = await message_service.get_thread(me, user_id, dict(request.query_params), db)
    if thread["read_message_ids"]:
        await emit_to_user(
            user_id,
            "messages:read",
            {
                "conversation_id": str(thread["conversation_id"]),
                "reader_id": str(me),
                "message_ids": [str(i) for i in thread["read_message_ids"]],
            },
        )
    return thread


async def send_message(
    user_id: str,
    body: SendMessageRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    me = request.state.user["id"]
    result = await message_service.send_message(me, user_id, body.content, db)
    payload = {**result["message"], "receiver_id": str(result["receiver_id"])}
    # Emit dùng bản đã stringify id/datetime để an toàn qua socket JSON.
    wire = {
        **{k: (v.isoformat() if hasattr(v, "isoformat") else str(v) if hasattr(v, "hex") else v)
           for k, v in result["message"].items()},
        "receiver_id": str(result["receiver_id"]),
    }
    await emit_to_user(result["receiver_id"], "message:new", wire)
    await emit_to_user(me, "message:sent", wire)
    return {"message": payload}


async def delete_message(
    message_id: str,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    me = request.state.user["id"]
    rows = await message_service.remove_messages(me, [message_id], db)
    if not rows:
        raise NotFoundError("Message not found or not owned by you.")
    await emit_to_user(me, "messages:deleted", {"message_ids": [str(r["id"]) for r in rows]})
    return {"deleted": len(rows)}


async def delete_messages(
    body: DeleteMessagesRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    me = request.state.user["id"]
    rows = await message_service.remove_messages(me, body.ids, db)
    await emit_to_user(me, "messages:deleted", {"message_ids": [str(r["id"]) for r in rows]})
    return {"deleted": len(rows)}
