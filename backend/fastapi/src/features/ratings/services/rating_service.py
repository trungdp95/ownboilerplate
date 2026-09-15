"""Rating service — business logic. Mirror ratingService.js."""

import re

from shared.helpers.errors import BadRequestError, ForbiddenError, NotFoundError
from core.events.domain_events import emit_domain_event
from shared.helpers.entity_resolver import (
    entity_exists,
    is_entity_type_valid,
    resolve_entity_owner,
)
from shared.helpers.pagination import build_page_meta, parse_paging

from features.ratings.models import rating_model as model

_UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$", re.I
)

# sentinel: đối tượng không tồn tại
_MISSING = object()


async def _resolve_subject_owner(subject_type: str, subject_id, db):
    if subject_type == "user":
        return str(subject_id) if await model.user_exists(int(subject_id), db) else _MISSING
    if is_entity_type_valid(subject_type):
        if not await entity_exists(subject_type, subject_id, db):
            return _MISSING
        return await resolve_entity_owner(subject_type, subject_id, db)
    return None


def _normalize_tags(tags):
    if tags is None:
        return []
    if not isinstance(tags, list):
        raise BadRequestError("tags phải là mảng chuỗi.")
    clean = []
    for t in tags:
        s = str(t).strip()
        if s and s not in clean:
            clean.append(s)
    return clean[:10]


async def submit_rating(reviewer_id: int, body: dict, db) -> dict:
    subject_type = (body or {}).get("subject_type")
    subject_id = (body or {}).get("subject_id")
    rating = (body or {}).get("rating")
    text = (body or {}).get("body")
    tags = (body or {}).get("tags")

    if not subject_type or subject_id is None or len(str(subject_id)) == 0:
        raise BadRequestError("Thiếu subject_type hoặc subject_id.")
    try:
        score = int(rating)
    except (TypeError, ValueError):
        raise BadRequestError("rating phải là số nguyên 1–5.")
    if score < 1 or score > 5:
        raise BadRequestError("rating phải là số nguyên 1–5.")
    if text is not None and len(str(text)) > 2000:
        raise BadRequestError("Nội dung tối đa 2000 ký tự.")
    if subject_type == "user" and str(subject_id) == str(reviewer_id):
        raise BadRequestError("Không thể tự đánh giá chính mình.")

    owner = await _resolve_subject_owner(subject_type, subject_id, db)
    if owner is _MISSING:
        raise NotFoundError("Đối tượng đánh giá không tồn tại.")
    if owner and str(owner) == str(reviewer_id):
        raise BadRequestError("Không thể tự đánh giá đối tượng của mình.")

    rated = await model.upsert_rating(
        subject_type, str(subject_id), reviewer_id, score, text, _normalize_tags(tags), db
    )
    await emit_domain_event("audit.recorded", {
        "actor_id": reviewer_id, "action": "rating.create" if rated.get("created") else "rating.update", "db": db,
        "details": {"entity_type": subject_type, "entity_id": subject_id, "meta": {"rating_id": str(rated["id"]), "rating": score}},
    })
    notify_user_id = subject_id if subject_type == "user" else owner
    if notify_user_id and str(notify_user_id) != str(reviewer_id):
        await emit_domain_event("notification.requested", {
            "user_id": notify_user_id, "actor_id": reviewer_id, "type": "rating",
            "reference_id": rated["id"], "content": f"Bạn nhận được đánh giá {score} sao.", "db": db,
        })
    return {"rating": rated}


async def list_ratings(query, db) -> dict:
    subject_type = query.get("subject_type")
    subject_id = query.get("subject_id")
    if not subject_type or not subject_id:
        raise BadRequestError("Cần subject_type và subject_id.")
    p = parse_paging(query)
    ratings = await model.fetch_ratings(subject_type, subject_id, p["limit"], p["offset"], db)
    total = await model.count_ratings(subject_type, subject_id, db)
    return {"ratings": ratings, "pagination": build_page_meta(total, p["page"], p["limit"])}


async def get_summary(subject_type: str, subject_id: str, db) -> dict:
    summary = await model.summarize(subject_type, subject_id, db)
    return {"subject_type": subject_type, "subject_id": str(subject_id), **summary}


async def remove_rating(rating_id: str, requester_id: int, db) -> dict:
    if not _UUID_RE.match(str(rating_id)):
        raise NotFoundError("Đánh giá không tồn tại.")
    rating = await model.find_rating_by_id(rating_id, db)
    if not rating:
        raise NotFoundError("Đánh giá không tồn tại.")
    if str(rating["reviewer_id"]) != str(requester_id):
        raise ForbiddenError("Bạn không có quyền xoá đánh giá này.")
    await model.delete_rating(rating_id, db)
    await emit_domain_event("audit.recorded", {
        "actor_id": requester_id, "action": "rating.delete", "db": db,
        "details": {"entity_type": rating["subject_type"], "entity_id": rating["subject_id"], "meta": {"rating_id": str(rating_id)}},
    })
    return {"message": "Đã xoá đánh giá."}
