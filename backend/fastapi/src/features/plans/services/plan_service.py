"""Plan service — subscription state, upgrade request (ref_code + QR), activate,
admin grant. Mirror planService.js.

Lưu ý: promo codes đã bị cắt khỏi boilerplate. Webhook SePay khớp ref_code ->
gọi mark_upgrade_request_paid() (integration point — chưa auto-wire vào payment
webhook, giống nodejs).
"""

import random
from datetime import datetime, timedelta, timezone

from core.config.plans import (
    ALLOWED_DURATIONS,
    PLAN_DURATIONS,
    PLANS,
    REF_CODE_PREFIX,
    compute_plan_amount,
    resolve_guards,
)
from shared.helpers.errors import BadRequestError

from features.plans.models import plan_model as model
from features.plans.services.usage_service import get_usage

DEFAULT_PLAN = "free"
REQUEST_TTL_MINUTES = 30


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def get_plan_status(user_id: int, db) -> dict:
    state = await model.fetch_plan_state(user_id, db)
    now = _now()
    plan_code = DEFAULT_PLAN
    expires_at = None

    if state:
        exp = state.get("expires_at")  # user_plan_state.expires_at là TIMESTAMPTZ -> aware
        if state["plan_code"] != DEFAULT_PLAN and exp and exp <= now:
            plan_code = DEFAULT_PLAN
        elif state["plan_code"] != DEFAULT_PLAN and exp:
            plan_code = state["plan_code"]
            expires_at = exp
        else:
            plan_code = state["plan_code"]

    plan = PLANS.get(plan_code) or PLANS[DEFAULT_PLAN]
    guards = resolve_guards(plan["code"])

    return {
        "plan": {
            "code": plan["code"],
            "name": plan["name"],
            "price_per_day": plan["price_per_day"],
        },
        "expires_at": expires_at.isoformat() if expires_at else None,
        "is_trial": False,
        "guards": guards,
        "usage": {
            "listing_day": {
                "current": await get_usage(user_id, "listing", "day", db),
                "limit": guards.get("listing.daily"),
            },
            "listing_month": {
                "current": await get_usage(user_id, "listing", "month", db),
                "limit": guards.get("listing.monthly"),
            },
        },
        "upgrade_url": "/api/plans/upgrade",
    }


async def list_plans(db) -> list:
    rows = await model.fetch_active_plans(db)
    db_rows = {r["code"]: r for r in rows}
    out = []
    for plan in sorted(PLANS.values(), key=lambda p: p["sort_order"]):
        db_row = db_rows.get(plan["code"])
        features = db_row["features"] if db_row else None
        if isinstance(features, str):
            import json

            try:
                features = json.loads(features)
            except ValueError:
                features = None
        out.append(
            {
                "code": plan["code"],
                "name": plan["name"],
                "description": plan["description"],
                "price_per_day": db_row["price_per_day"] if db_row else plan["price_per_day"],
                "durations": PLAN_DURATIONS.get(plan["code"], {7: compute_plan_amount(plan["code"], 7)}),
                "guards": resolve_guards(plan["code"], features),
                "active": db_row["is_active"] if db_row else True,
            }
        )
    return out


async def create_upgrade_request(user_id: int, plan_code: str, days: int, db, admin_id=None) -> dict:
    if plan_code not in PLANS or plan_code == DEFAULT_PLAN:
        raise BadRequestError("Gói không hợp lệ.")
    if days not in ALLOWED_DURATIONS:
        raise BadRequestError(
            f"Kỳ hạn không hợp lệ. Chỉ chấp nhận: {', '.join(map(str, ALLOWED_DURATIONS))} ngày."
        )

    amount = compute_plan_amount(plan_code, days)

    while True:
        digit_count = random.randint(6, 8)
        lo = 10 ** (digit_count - 1)
        hi = 10 ** digit_count - 1
        ref_code = REF_CODE_PREFIX + str(random.randint(lo, hi))
        if not await model.ref_code_exists(ref_code, db):
            break

    expires_at = _now() + timedelta(minutes=REQUEST_TTL_MINUTES)
    return await model.insert_upgrade_request(
        user_id, plan_code, days, amount, ref_code, expires_at, admin_id or user_id, db
    )


async def activate_plan(
    user_id: int,
    plan_code: str,
    db,
    *,
    days: int = 7,
    source: str = "sepay",
    ref=None,
    price=None,
    note=None,
    admin_id=None,
) -> dict:
    if plan_code not in PLANS:
        raise BadRequestError(f"Gói không tồn tại: {plan_code}")

    plan_id = await model.find_plan_id(plan_code, db)
    if not plan_id:
        plan_id = await model.upsert_plan_row(PLANS[plan_code], db)

    now = _now()
    state = await model.lock_plan_state(user_id, db)

    starts_at = now
    ends_at = now + timedelta(days=days)
    if state and state["plan_code"] == plan_code and state.get("expires_at"):
        exp = state["expires_at"]
        if exp > now:
            starts_at = exp
            ends_at = exp + timedelta(days=days)

    effective_price = price if price is not None else compute_plan_amount(plan_code, days)

    await model.insert_subscription(
        user_id, plan_id, starts_at, ends_at, effective_price, source, ref, note,
        admin_id or user_id, db,
    )
    await model.upsert_plan_state(user_id, plan_code, ends_at, db)
    return {"plan_code": plan_code, "starts_at": starts_at, "ends_at": ends_at}


async def mark_upgrade_request_paid(ref_code: str, sepay_transaction_id, db) -> dict:
    """Atomic — chỉ thành công nếu request còn 'pending' và chưa hết hạn."""
    async with db.transaction():
        req = await model.mark_request_paid(ref_code, sepay_transaction_id, db)
        if not req:
            status = await model.request_status(ref_code, db)
            if status is None:
                return {"ok": False, "reason": "REF_CODE_NOT_FOUND"}
            if status == "paid":
                return {"ok": False, "reason": "ALREADY_PAID"}
            return {"ok": False, "reason": "EXPIRED"}

        activated = await activate_plan(
            req["user_id"], req["plan_code"], db,
            days=req["days"], source="sepay", ref=ref_code, price=req["amount"],
            note=f"SePay {sepay_transaction_id}",
        )
        return {"ok": True, "request_id": req["id"], **activated}


async def get_upgrade_request(request_id: str, user_id: int, db):
    return await model.get_upgrade_request(request_id, user_id, db)


async def get_upgrade_request_by_ref_code(ref_code: str, user_id: int, db):
    row = await model.get_upgrade_request_by_ref(ref_code, user_id, db)
    if not row:
        return None
    if row["status"] == "pending" and row["expires_at"] <= _now():
        row["status"] = "expired"
    return row


async def list_upgrade_requests(db):
    return await model.list_upgrade_requests(db)


async def admin_grant_plan(admin_id: int, user_id: int, plan_code: str, days: int, note, db) -> dict:
    return await activate_plan(
        user_id, plan_code, db, days=days, source="manual", ref=None, price=0,
        note=note or None, admin_id=admin_id,
    )


async def expire_overdue(db) -> int:
    return await model.expire_overdue(db)
