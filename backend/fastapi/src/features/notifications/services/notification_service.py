"""Notification service — mirror notificationService.js.

`create_notification` được feature khác gọi (messages, reports, ratings) —
nhận `db` vì FastAPI không có global pool.
"""

import asyncio
import math
from typing import Optional

from core.socket.instance import emit_to_user
from core.socket.presence import is_on_messages_tab

from core.policies.user_blocking import is_user_interaction_blocked
from features.notifications.models import notification_model as model
from features.notifications.services import fcm_service


async def create_notification(
    user_id: int,
    actor_id: Optional[int],
    type_: str,
    reference_id,
    content,
    db,
    *,
    skip_push: bool = False,
) -> Optional[dict]:
    """In-app notification + emit socket real-time + FCM push (nếu bật). Không raise."""
    try:
        if str(user_id) == str(actor_id):
            return None
        if actor_id and await is_user_interaction_blocked(user_id, actor_id, db):
            return None

        row = await model.insert_notification(user_id, actor_id, type_, reference_id, content, db)
        actor = await model.fetch_actor(actor_id, db) if actor_id else None
        notification = {**row, "actor": actor or None}

        await emit_to_user(user_id, "notification:new", _jsonable(notification))

        push_suppressed = type_ == "message" and is_on_messages_tab(user_id)
        if not skip_push and not push_suppressed:
            actor_name = (actor or {}).get("full_name") or "Ai đó"
            payload = fcm_service.build_push_payload(type_, actor_name, {"body": content})
            payload["data"] = {"type": type_, "reference_id": str(reference_id or "")}
            # Push chạy nền với connection riêng — request `db` bị release khi request kết thúc.
            asyncio.create_task(_safe_push(user_id, payload))
        return notification
    except Exception as err:  # noqa: BLE001
        print(f"Create notification error: {err}")
        return None


def _jsonable(value):
    """Chuyển datetime/UUID -> str để emit qua socket JSON (python-socketio dùng json thuần)."""
    from datetime import date, datetime
    from uuid import UUID

    if isinstance(value, dict):
        return {k: _jsonable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_jsonable(v) for v in value]
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    return value


async def _safe_push(user_id, payload):
    from core.database.connection import get_pool

    try:
        pool = await get_pool()
        async with pool.acquire() as conn:
            await fcm_service.send_push_to_user(user_id, payload, conn)
    except Exception as err:  # noqa: BLE001
        print(f"[fcm] push failed: {err}")


async def list_notifications(user_id: int, page: int, limit: int, db) -> dict:
    offset = (page - 1) * limit
    notifications = await model.fetch_notifications(user_id, limit, offset, db)
    total = await model.count_notifications(user_id, db)
    unread = await model.count_unread(user_id, db)
    return {
        "notifications": notifications,
        "unread_count": unread,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": math.ceil(total / limit),
        },
    }


async def get_unread_count(user_id: int, db) -> dict:
    return {"unread_count": await model.count_unread(user_id, db)}


async def mark_read(notification_id: str, user_id: int, db) -> dict:
    from shared.helpers.errors import NotFoundError

    notification = await model.mark_one_read(notification_id, user_id, db)
    if not notification:
        raise NotFoundError("Notification not found.")
    return {"notification": notification}


async def mark_all_as_read(user_id: int, db) -> dict:
    await model.mark_all_read(user_id, db)
    return {"message": "All notifications marked as read."}


async def remove(notification_id: str, user_id: int, db) -> dict:
    from shared.helpers.errors import NotFoundError

    deleted = await model.delete_notification(notification_id, user_id, db)
    if not deleted:
        raise NotFoundError("Notification not found.")
    return {"message": "Notification deleted."}
