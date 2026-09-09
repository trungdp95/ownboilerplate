"""Audit service — business logic. Mirror auditService.js."""

from typing import Optional

from shared.helpers.pagination import build_page_meta, parse_paging

from features.audit.models import audit_model as model


async def log_event(
    actor_id: Optional[int],
    action: str,
    db,
    *,
    entity_type: Optional[str] = None,
    entity_id=None,
    meta: Optional[dict] = None,
    ip: Optional[str] = None,
) -> None:
    """Ghi 1 dòng audit. Fire-and-forget — không raise, không chặn luồng chính.

    `action` theo quy ước "<domain>.<verb>" (report.resolve, user.ban, ...).
    """
    if not action:
        return
    try:
        await model.insert_event(actor_id, action, entity_type, entity_id, meta, ip, db)
    except Exception as err:  # noqa: BLE001
        print(f"[audit] log_event failed: {err}")


async def list_events(query, db) -> dict:
    p = parse_paging(query, max_limit=100)
    actor_id_raw = query.get("actor_id")
    filters = {
        "actor_id": int(actor_id_raw) if actor_id_raw not in (None, "") else None,
        "action": query.get("action") or None,
        "entity_type": query.get("entity_type") or None,
        "entity_id": query.get("entity_id") or None,
    }
    events = await model.fetch_events(filters, p["limit"], p["offset"], db)
    total = await model.count_events(filters, db)
    return {"events": events, "pagination": build_page_meta(total, p["page"], p["limit"])}
