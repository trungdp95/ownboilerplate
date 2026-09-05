# services/payment_service.py — Payment service for bank transfer (SePay)
# Creates payment requests with ref_code, marks as paid when webhook matches,
# and handles idempotent payment processing.

import json
import random
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from core.config.payment import PLAN_DURATIONS, REF_CODE_PREFIX, compute_payment_amount
from shared.helpers.errors import BadRequestError

REQUEST_TTL_MINUTES = 30  # Request expires after 30 minutes if unpaid


async def create_payment_request(
    db,
    user_id,
    *,
    plan_code: str,
    days: int,
    payload: Optional[dict] = None,
    created_by: Any = None,
) -> dict:
    """Create a payment request for bank transfer."""
    plan = compute_payment_amount(plan_code, days)
    if plan["total"] <= 0:
        raise BadRequestError("Free plan does not require payment.")

    if int(days) not in PLAN_DURATIONS:
        raise BadRequestError(
            f"Invalid duration. Only accepts: {', '.join(map(str, PLAN_DURATIONS))} days."
        )

    # Generate unique reference code
    while True:
        digit_count = random.randint(6, 8)  # 6, 7, or 8 digits
        ref_code = REF_CODE_PREFIX + str(random.randint(10 ** (digit_count - 1), 10**digit_count - 1))
        dup = await db.fetchval("SELECT 1 FROM payment_requests WHERE ref_code = $1", ref_code)
        if not dup:
            break

    expires_at = datetime.now(timezone.utc) + timedelta(minutes=REQUEST_TTL_MINUTES)
    row = await db.fetchrow(
        """
        INSERT INTO payment_requests
           (user_id, plan_code, days, amount, ref_code, status, expires_at, payload, created_by)
        VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8)
        RETURNING *
        """,
        user_id,
        plan_code,
        int(days),
        plan["total"],
        ref_code,
        expires_at,
        json.dumps(payload or {}),
        created_by or user_id,
    )
    return dict(row)


async def mark_payment_paid(db, ref_code: str, transaction_id, transfer_amount) -> dict:
    """Mark payment as paid when webhook matches ref_code.

    Atomic: only succeeds if request is still 'pending', not expired, and
    transfer amount >= required amount. Nhận connection đã nằm trong transaction
    của webhook hoặc pool thường (asyncpg hỗ trợ savepoint lồng nhau).
    """
    async with db.transaction():
        upd = await db.fetchrow(
            """
            UPDATE payment_requests
            SET status = 'paid', paid_at = now(), transaction_id = $2
            WHERE ref_code = $1 AND status = 'pending' AND expires_at > now()
              AND ($3::numeric IS NULL OR amount <= $3::numeric)
            RETURNING id, user_id
            """,
            ref_code,
            transaction_id,
            transfer_amount,
        )

        if not upd:
            existing = await db.fetchrow(
                "SELECT status FROM payment_requests WHERE ref_code = $1", ref_code
            )
            if not existing:
                return {"ok": False, "reason": "REF_CODE_NOT_FOUND"}
            if existing["status"] == "paid":
                return {"ok": False, "reason": "ALREADY_PAID"}
            if existing["status"] == "expired":
                return {"ok": False, "reason": "EXPIRED"}
            return {"ok": False, "reason": "AMOUNT_MISMATCH"}

    return {"ok": True, "request_id": upd["id"]}


async def get_payment_status(db, request_id, user_id):
    """Get payment request status (for authorization)."""
    row = await db.fetchrow(
        """
        SELECT id, plan_code, days, amount, ref_code, status, paid_at, expires_at, resource_id
        FROM payment_requests WHERE id = $1 AND user_id = $2
        """,
        request_id,
        user_id,
    )
    return dict(row) if row else None


async def cancel_payment_request(db, request_id, user_id) -> bool:
    """Cancel a pending payment request."""
    result = await db.execute(
        """
        UPDATE payment_requests SET status = 'expired'
        WHERE id = $1 AND user_id = $2 AND status = 'pending'
        """,
        request_id,
        user_id,
    )
    return result == "UPDATE 1"


async def process_payment_completion(db, request_id):
    """Process payment completion (idempotent).

    Override this function to handle post-payment actions like creating resources.
    """
    row = await db.fetchrow("SELECT * FROM payment_requests WHERE id = $1", request_id)
    if not row:
        return None
    if row["status"] != "paid":
        return row.get("resource_id")
    if row.get("resource_id"):
        return row["resource_id"]

    # TODO: Implement your post-payment logic here
    # resource_id = await create_your_resource(row["user_id"], row["payload"])
    # await db.execute(
    #     "UPDATE payment_requests SET resource_id = $1 WHERE id = $2", resource_id, request_id
    # )
    # return resource_id

    return None
