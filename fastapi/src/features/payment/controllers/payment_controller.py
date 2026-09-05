import os
from typing import Any

import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from features.payment.schemas.payment_schemas import CreatePaymentRequest
from features.payment.services import payment_service
from shared.helpers.errors import NotFoundError


def _build_qr_url(amount, ref_code: str) -> str | None:
    """Build QR code URL for VietQR."""
    account = os.environ.get("PAYMENT_CENTRAL_ACCOUNT_NUMBER")
    bank = os.environ.get("PAYMENT_CENTRAL_BANK_CODE") or "VCB"
    if not account:
        return None
    return (
        f"https://img.vietqr.io/image/{bank}-{account}-compact2.png"
        f"?amount={amount}&addInfo={ref_code}"
    )


async def create_payment(
    request: Request,
    body: CreatePaymentRequest,
    db: asyncpg.Connection = Depends(get_db),
):
    user = request.state.user
    req = await payment_service.create_payment_request(
        db,
        user["id"],
        plan_code=body.plan_code,
        days=body.days,
        payload=body.payload,
    )
    return {
        "request_id": req["id"],
        "ref_code": req["ref_code"],
        "amount": float(req["amount"]),
        "days": req["days"],
        "plan_code": req["plan_code"],
        "expires_at": req["expires_at"],
        "qr_url": _build_qr_url(req["amount"], req["ref_code"]),
        "message": f'Transfer with content "{req["ref_code"]}" to confirm payment.',
    }


async def get_payment(
    request_id: str,
    request: Request,
    db: asyncpg.Connection = Depends(get_db),
):
    user = request.state.user
    row = await payment_service.get_payment_status(db, request_id, user["id"])
    if not row:
        raise NotFoundError("Payment request not found.")

    # If paid but resource not created (webhook failed), create it now
    if row["status"] == "paid" and not row.get("resource_id"):
        resource_id = await payment_service.process_payment_completion(db, row["id"])
        if resource_id:
            row["resource_id"] = resource_id
    return row


async def cancel_payment(
    request_id: str,
    request: Request,
    db: asyncpg.Connection = Depends(get_db),
):
    user = request.state.user
    ok = await payment_service.cancel_payment_request(db, request_id, user["id"])
    return {"ok": ok}
