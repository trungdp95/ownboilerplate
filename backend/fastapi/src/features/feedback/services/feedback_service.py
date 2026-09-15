"""Feedback service — business logic. Mirror feedbackService.js."""

import re

from core.config.feedback import FEEDBACK_TYPES, is_valid_status, is_valid_type
from core.events.domain_events import emit_domain_event
from shared.helpers.errors import BadRequestError, NotFoundError
from shared.helpers.pagination import build_page_meta, parse_paging

from features.feedback.models import feedback_model as model

_UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$", re.I
)


async def submit_feedback(user_id: int, body: dict, db) -> dict:
    type_ = (body or {}).get("type") or "suggestion"
    content = (body or {}).get("content")
    image_url = (body or {}).get("image_url")

    if not is_valid_type(type_):
        raise BadRequestError(f"Loại không hợp lệ. Chọn: {', '.join(FEEDBACK_TYPES)}")
    text = content.strip() if isinstance(content, str) else ""
    if not text:
        raise BadRequestError("Nội dung không được để trống.")
    if len(text) > 2000:
        raise BadRequestError("Nội dung tối đa 2000 ký tự.")
    if image_url is not None and len(str(image_url)) > 1000:
        raise BadRequestError("image_url không hợp lệ.")

    feedback = await model.insert_feedback(user_id, type_, text, image_url or None, db)
    await emit_domain_event("audit.recorded", {
        "actor_id": user_id, "action": "feedback.create", "db": db,
        "details": {"entity_type": "feedback", "entity_id": feedback["id"], "meta": {"type": type_}},
    })
    return {"id": feedback["id"]}


async def list_feedback(query, db) -> dict:
    p = parse_paging(query, default_limit=50, max_limit=200)
    status = query.get("status") if is_valid_status(query.get("status")) else None
    type_ = query.get("type") if is_valid_type(query.get("type")) else None
    feedback = await model.fetch_feedback(status, type_, p["limit"], p["offset"], db)
    total = await model.count_feedback(status, type_, db)
    return {"feedback": feedback, "pagination": build_page_meta(total, p["page"], p["limit"])}


async def list_own_feedback(user_id: int, query, db) -> dict:
    p = parse_paging(query)
    feedback = await model.fetch_own_feedback(user_id, p["limit"], p["offset"], db)
    total = await model.count_own_feedback(user_id, db)
    return {"feedback": feedback, "pagination": build_page_meta(total, p["page"], p["limit"])}


async def review_feedback(feedback_id: str, admin_id: int, body: dict, db) -> dict:
    if not _UUID_RE.match(str(feedback_id)):
        raise NotFoundError("Không tìm thấy góp ý.")
    status = (body or {}).get("status")
    admin_note = (body or {}).get("admin_note")
    if status is not None and not is_valid_status(status):
        raise BadRequestError("Status không hợp lệ.")
    if status is None and admin_note is None:
        raise BadRequestError("Không có gì để cập nhật.")

    feedback = await model.update_feedback(feedback_id, status, admin_note, db)
    if not feedback:
        raise NotFoundError("Không tìm thấy góp ý.")
    await emit_domain_event("audit.recorded", {
        "actor_id": admin_id, "action": "feedback.update", "db": db,
        "details": {"entity_type": "feedback", "entity_id": feedback_id, "meta": {"status": feedback["status"]}},
    })
    return {"feedback": feedback}
