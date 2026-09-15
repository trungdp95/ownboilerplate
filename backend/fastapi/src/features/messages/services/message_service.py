"""Message service — business logic. Mirror messageService.js."""

import math
import re

from shared.helpers.errors import BadRequestError, ForbiddenError, NotFoundError
from core.events.domain_events import emit_domain_event
from core.policies.user_blocking import is_user_interaction_blocked

from features.messages.models import message_model as model

_UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$", re.I
)


def _positive_int(value, fallback, max_):
    try:
        parsed = int(value if value is not None else fallback)
    except (TypeError, ValueError):
        raise BadRequestError("Invalid pagination value.")
    if parsed < 1:
        raise BadRequestError("Invalid pagination value.")
    return min(parsed, max_)


def _parse_user_id(value) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise BadRequestError("Invalid user id.")
    if parsed < 1:
        raise BadRequestError("Invalid user id.")
    return parsed


async def list_conversations(current_user_id: int, query, db) -> dict:
    page = _positive_int(query.get("page"), 1, 1_000_000)
    limit = _positive_int(query.get("limit"), 20, 100)
    conversations = await model.fetch_conversations(current_user_id, limit, (page - 1) * limit, db)
    total = await model.count_conversations(current_user_id, db)
    return {
        "conversations": conversations,
        "pagination": {"page": page, "limit": limit, "total": total, "pages": math.ceil(total / limit)},
    }


async def get_thread(current_user_id: int, raw_other_id, query, db) -> dict:
    other_id = _parse_user_id(raw_other_id)
    if int(current_user_id) == other_id:
        raise BadRequestError("Cannot message yourself.")
    if not await model.find_active_user(other_id, db):
        raise NotFoundError("User not found.")
    page = _positive_int(query.get("page"), 1, 1_000_000)
    limit = _positive_int(query.get("limit"), 50, 100)
    conversation = await model.find_conversation(current_user_id, other_id, db)
    if not conversation:
        return {
            "conversation_id": None,
            "messages": [],
            "read_message_ids": [],
            "pagination": {"page": page, "limit": limit, "total": 0, "pages": 0},
        }
    read_rows = await model.mark_messages_read(conversation["id"], current_user_id, db)
    messages = await model.fetch_messages(conversation["id"], limit, (page - 1) * limit, db)
    total = await model.count_messages(conversation["id"], db)
    messages.reverse()
    return {
        "conversation_id": conversation["id"],
        "messages": messages,
        "read_message_ids": [r["id"] for r in read_rows],
        "pagination": {"page": page, "limit": limit, "total": total, "pages": math.ceil(total / limit)},
    }


async def send_message(current_user_id: int, raw_receiver_id, raw_content, db) -> dict:
    receiver_id = _parse_user_id(raw_receiver_id)
    if int(current_user_id) == receiver_id:
        raise BadRequestError("Cannot message yourself.")
    if not await model.find_active_user(receiver_id, db):
        raise NotFoundError("User not found.")
    if await is_user_interaction_blocked(current_user_id, receiver_id, db):
        raise ForbiddenError("You cannot message this user.")
    if not isinstance(raw_content, str):
        raise BadRequestError("Message content is required.")
    content = raw_content.strip()
    if not content or len(content) > 2000:
        raise BadRequestError("Message must contain 1–2000 characters.")
    message = await model.create_message(current_user_id, receiver_id, content, db)
    await emit_domain_event("notification.requested", {
        "user_id": receiver_id, "actor_id": current_user_id, "type": "message",
        "reference_id": message["conversation_id"], "content": content[:160], "db": db,
    })
    return {"message": message, "receiver_id": receiver_id}


async def remove_messages(current_user_id: int, raw_ids, db) -> list:
    if not isinstance(raw_ids, list) or len(raw_ids) < 1 or len(raw_ids) > 100:
        raise BadRequestError("ids must contain 1–100 message ids.")
    ids = list({str(i) for i in raw_ids})
    if any(not _UUID_RE.match(i) for i in ids):
        raise BadRequestError("Invalid message id.")
    return await model.delete_owned_messages(ids, current_user_id, db)
