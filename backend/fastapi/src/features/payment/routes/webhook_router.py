# routes/webhook_router.py — Webhook handler for payment gateway (SePay)
# Note: FastAPI đọc raw body bằng await request.body() nên KHÔNG cần mount
# trước body parser như Express (webhookRoutes phải mount trước express.json()).

import hashlib
import hmac
import json
import os
import re
import time
from datetime import datetime, timezone
from typing import Optional

import asyncpg
from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from core.config.payment import REF_CODE_PREFIX
from core.database.connection import get_db
from features.payment.services.payment_service import mark_payment_paid, process_payment_completion

router = APIRouter(prefix="/api/webhooks", tags=["webhook"])

REPLAY_WINDOW_SECONDS = 300
REF_CODE_PATTERN = re.compile(rf"{REF_CODE_PREFIX}\d{{6,8}}")


@router.get("/test")
async def test_webhook(request: Request):
    """Test endpoint for debugging."""
    return {
        "message": "Webhook endpoint is accessible",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "headers": {
            "x-timestamp": request.headers.get("x-timestamp"),
            "x-signature": request.headers.get("x-signature")
            or request.headers.get("x-signature-sha256"),
        },
    }


@router.post("/simulate-payment")
async def simulate_payment(request: Request, db: asyncpg.Connection = Depends(get_db)):
    """Simulate payment for testing (dev only)."""
    try:
        body = await request.json()
    except Exception:
        body = {}
    ref_code = (body or {}).get("ref_code")
    if not ref_code:
        return JSONResponse(status_code=400, content={"error": "Missing ref_code"})

    print("[webhook] Simulating payment for:", ref_code)

    try:
        result = await mark_payment_paid(db, ref_code, "SIMULATED-" + str(int(time.time() * 1000)), None)
        if result["ok"]:
            await process_payment_completion(db, result["request_id"])
            return {"success": True, "request_id": result["request_id"]}
        return JSONResponse(status_code=400, content={"error": result["reason"] or "Payment failed"})
    except Exception as e:
        print("[webhook] Simulate payment error:", e)
        return JSONResponse(status_code=500, content={"error": str(e)})


def _verify_signature(raw_body: bytes, timestamp: str, signature: str) -> bool:
    """Verify webhook signature (HMAC-SHA256, replay-protected)."""
    secret = os.environ.get("PAYMENT_WEBHOOK_SECRET")
    if not signature or not timestamp or not secret:
        return False
    try:
        ts = float(timestamp)
    except (TypeError, ValueError):
        return False
    if abs(time.time() - ts) > REPLAY_WINDOW_SECONDS:
        return False
    expected = "sha256=" + hmac.new(
        secret.encode(),
        (timestamp + ".").encode() + raw_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def _extract_ref_code(code: Optional[str], content: Optional[str]) -> Optional[str]:
    """Extract reference code from transaction data."""
    for candidate in (code, content):
        if not candidate:
            continue
        m = REF_CODE_PATTERN.search(str(candidate).upper())
        if m:
            return m.group(0)
    return None


@router.post("/payment")
async def payment_webhook(request: Request, db: asyncpg.Connection = Depends(get_db)):
    """Main webhook endpoint."""
    print("[webhook] Payment webhook received")
    raw_body = await request.body()
    timestamp = request.headers.get("x-timestamp") or ""
    signature = request.headers.get("x-signature") or request.headers.get("x-signature-sha256") or ""

    print("[webhook] Headers:", {"timestamp": timestamp, "signature": signature[:20] + "..."})

    if not _verify_signature(raw_body, timestamp, signature):
        print("[webhook] Invalid signature")
        return JSONResponse(
            status_code=401,
            content={"error": {"code": "INVALID_SIGNATURE", "message": "Invalid signature or request expired"}},
        )

    try:
        payload = json.loads(raw_body.decode("utf8"))
        print("[webhook] Payload:", json.dumps(payload, indent=2))
    except (ValueError, UnicodeDecodeError):
        print("[webhook] Invalid JSON")
        return JSONResponse(
            status_code=400,
            content={"error": {"code": "INVALID_PAYLOAD", "message": "Invalid JSON payload"}},
        )

    async with db.transaction():
        # 1. Log transaction first — reconciliation data must be preserved even if
        # business logic fails. Idempotent by transaction ID (gateway retry protection).
        tx = await db.fetchrow(
            """
            INSERT INTO payment_transactions
               (transaction_id, gateway, transaction_date, account_number, amount, content, reference_code, body)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (transaction_id) DO NOTHING
            RETURNING id
            """,
            payload.get("id"),
            payload.get("gateway") or "sepay",
            payload.get("transactionDate"),
            payload.get("accountNumber"),
            round(payload.get("transferAmount") or 0),
            payload.get("content"),
            payload.get("referenceCode") or payload.get("code"),
            json.dumps(payload),
        )

        if not tx:
            # Duplicate — gateway retry. Return 200 to stop retries.
            return {"data": {"duplicate": True}, "message": "ok"}

        tx_id = tx["id"]

        is_in = payload.get("transferType") == "in"
        central = os.environ.get("PAYMENT_CENTRAL_ACCOUNT_NUMBER")
        is_central = (not central) or (payload.get("accountNumber") == central)

        print("[webhook] Transaction check:", {"is_in": is_in, "is_central": is_central, "central": central})

        matched_request_id = None
        if is_in and is_central:
            ref_code = _extract_ref_code(payload.get("code"), payload.get("content"))
            print("[webhook] Extracted ref_code:", ref_code)
            if ref_code:
                transfer_amount = round(payload.get("transferAmount") or 0)
                result = await mark_payment_paid(db, ref_code, payload.get("id"), transfer_amount)
                print("[webhook] Payment result:", result)
                if result["ok"]:
                    matched_request_id = result["request_id"]
                    # Process payment completion after successful payment
                    await process_payment_completion(db, result["request_id"])
            else:
                print("[webhook] No ref_code found in transaction")
        else:
            print("[webhook] Transaction not eligible: not incoming or not central account")

        # Update payment_transactions with matched request ID
        if matched_request_id:
            await db.execute(
                "UPDATE payment_transactions SET matched_request_id = $1 WHERE id = $2",
                matched_request_id,
                tx_id,
            )

    print("[webhook] Response:", {"success": True, "duplicate": False, "matched_request_id": matched_request_id})
    return {"data": {"duplicate": False, "matched_request_id": matched_request_id}, "message": "ok"}
