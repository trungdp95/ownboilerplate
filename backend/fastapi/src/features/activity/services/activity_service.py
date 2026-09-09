"""Activity service — business logic. Mirror activityService.js."""

from typing import Optional

from core.config.activity import (
    ACTIVITY_ACTIONS,
    ACTIVITY_ENTITIES,
    is_valid_action,
    is_valid_entity,
)
from shared.helpers.errors import BadRequestError
from shared.helpers.pagination import build_page_meta, parse_paging

from features.activity.models import activity_model as model


async def track_activity(
    user_id: Optional[int], entity_type: str, entity_id, action: str, db
) -> None:
    """Fire-and-forget: ghi 1 event từ feature khác. Không raise."""
    if not is_valid_entity(entity_type) or not is_valid_action(action) or entity_id is None:
        return
    try:
        await model.insert_event(user_id, entity_type, str(entity_id), action, db)
    except Exception as err:  # noqa: BLE001
        print(f"[activity] track failed: {err}")


async def record_event(user_id: Optional[int], body: dict, db) -> None:
    entity_type = (body or {}).get("entity_type")
    entity_id = (body or {}).get("entity_id")
    action = (body or {}).get("action")
    if not is_valid_entity(entity_type):
        raise BadRequestError(f"entity_type phải là: {', '.join(ACTIVITY_ENTITIES)}")
    if not is_valid_action(action):
        raise BadRequestError(f"action phải là: {', '.join(ACTIVITY_ACTIONS)}")
    if entity_id is None or len(str(entity_id)) == 0:
        raise BadRequestError("Thiếu entity_id.")
    await model.insert_event(user_id, entity_type, str(entity_id), action, db)


async def get_stats(entity_type: str, entity_id: str, db) -> dict:
    if not is_valid_entity(entity_type):
        raise BadRequestError(f"entity_type phải là: {', '.join(ACTIVITY_ENTITIES)}")
    rows = await model.aggregate_by_action(entity_type, entity_id, db)
    stats = {a: 0 for a in ACTIVITY_ACTIONS}
    for row in rows:
        stats[row["action"]] = row["count"]
    return {"entity_type": entity_type, "entity_id": str(entity_id), "stats": stats}


async def get_trending(query, db) -> dict:
    entity_type = query.get("entity_type") or "post"
    if not is_valid_entity(entity_type):
        raise BadRequestError(f"entity_type phải là: {', '.join(ACTIVITY_ENTITIES)}")
    try:
        period_hours = min(max(int(query.get("period_hours") or 24), 1), 720)
    except (TypeError, ValueError):
        period_hours = 24
    try:
        limit = min(max(int(query.get("limit") or 10), 1), 50)
    except (TypeError, ValueError):
        limit = 10
    rows = await model.trending(entity_type, period_hours, limit, db)
    return {"entity_type": entity_type, "period_hours": period_hours, "trending": rows}


async def get_history(user_id: int, query, db) -> dict:
    p = parse_paging(query)
    entity_type = query.get("entity_type") or None
    action = query.get("action") or None
    history = await model.fetch_history(
        user_id, entity_type, action, p["limit"], p["offset"], db
    )
    total = await model.count_history(user_id, entity_type, action, db)
    return {"history": history, "pagination": build_page_meta(total, p["page"], p["limit"])}
