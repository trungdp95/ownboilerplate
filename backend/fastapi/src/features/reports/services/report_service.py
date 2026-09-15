"""Report service — business logic. Mirror reportService.js."""

import re

from core.config.reports import REPORT_ACTIONS, REPORT_REASONS, is_valid_reason
from core.events.domain_events import emit_domain_event
from shared.helpers.errors import BadRequestError, ConflictError, NotFoundError
from shared.helpers.entity_resolver import entity_exists, is_entity_type_valid
from shared.helpers.pagination import build_page_meta, parse_paging

from features.reports.models import report_model as model

_UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$", re.I
)


async def _assert_entity_exists(entity_type: str, entity_id, db) -> None:
    if entity_type == "user":
        if not await model.user_exists(int(entity_id), db):
            raise NotFoundError("Đối tượng báo cáo không tồn tại.")
        return
    if is_entity_type_valid(entity_type):
        if not await entity_exists(entity_type, entity_id, db):
            raise NotFoundError("Đối tượng báo cáo không tồn tại.")


async def create_report(reporter_id: int, body: dict, db) -> dict:
    entity_type = (body or {}).get("entity_type")
    entity_id = (body or {}).get("entity_id")
    reason = (body or {}).get("reason")
    description = (body or {}).get("description")

    if not entity_type or entity_id is None or len(str(entity_id)) == 0:
        raise BadRequestError("Thiếu entity_type hoặc entity_id.")
    if not is_valid_reason(reason):
        raise BadRequestError(f"Lý do không hợp lệ. Chọn: {', '.join(REPORT_REASONS)}")
    if description is not None and len(str(description)) > 2000:
        raise BadRequestError("Mô tả tối đa 2000 ký tự.")
    if entity_type == "user" and str(entity_id) == str(reporter_id):
        raise BadRequestError("Không thể tự báo cáo chính mình.")

    await _assert_entity_exists(entity_type, entity_id, db)

    if await model.find_open_report(reporter_id, entity_type, str(entity_id), db):
        raise ConflictError("Bạn đã báo cáo đối tượng này rồi. Vui lòng chờ xử lý.")

    report = await model.insert_report(reporter_id, entity_type, str(entity_id), reason, description, db)
    await emit_domain_event("audit.recorded", {
        "actor_id": reporter_id, "action": "report.create", "db": db,
        "details": {
            "entity_type": entity_type, "entity_id": entity_id,
            "meta": {"report_id": str(report["id"]), "reason": reason},
        },
    })
    return {
        "message": "Đã ghi nhận báo cáo. Cảm ơn bạn đã giúp cộng đồng an toàn hơn!",
        "report": report,
    }


async def get_report(report_id: str, user_id: int, user_role: str, db) -> dict:
    if not _UUID_RE.match(str(report_id)):
        raise NotFoundError("Báo cáo không tồn tại.")
    report = await model.find_report_by_id(report_id, db)
    if not report:
        raise NotFoundError("Báo cáo không tồn tại.")
    is_admin = str(user_role or "").upper() == "ADMIN"
    if not is_admin and str(report["reporter_id"]) != str(user_id):
        raise NotFoundError("Báo cáo không tồn tại.")
    return {"report": report}


async def list_reports(query, db) -> dict:
    p = parse_paging(query, max_limit=100)
    status = query.get("status") or "open"
    entity_type = query.get("entity_type") or None
    reports = await model.fetch_reports(status, entity_type, p["limit"], p["offset"], db)
    total = await model.count_reports(status, entity_type, db)
    return {"reports": reports, "pagination": build_page_meta(total, p["page"], p["limit"])}


async def review_report(report_id: str, reviewer_id: int, body: dict, db) -> dict:
    if not _UUID_RE.match(str(report_id)):
        raise NotFoundError("Báo cáo không tồn tại.")
    action = (body or {}).get("action")
    resolution_notes = (body or {}).get("resolution_notes")
    status = REPORT_ACTIONS.get(action)
    if not status:
        raise BadRequestError(f"action phải là: {', '.join(REPORT_ACTIONS.keys())}")

    report = await model.update_report_status(report_id, status, reviewer_id, resolution_notes, db)
    if not report:
        raise NotFoundError("Báo cáo không tồn tại.")

    await emit_domain_event("audit.recorded", {
        "actor_id": reviewer_id, "action": f"report.{action}", "db": db,
        "details": {
            "entity_type": report["entity_type"], "entity_id": report["entity_id"],
            "meta": {"report_id": str(report["id"]), "status": status},
        },
    })
    if status in ("resolved", "rejected"):
        await emit_domain_event("notification.requested", {
            "user_id": report["reporter_id"], "actor_id": reviewer_id, "type": "report",
            "reference_id": report["id"],
            "content": "Báo cáo của bạn đã được xử lý."
            if status == "resolved" else "Báo cáo của bạn đã được xem xét và đóng lại.",
            "db": db,
        })
    return {"message": "Đã cập nhật báo cáo.", "report": report}
