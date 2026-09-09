import os

import asyncpg
from fastapi import Depends, Request
from fastapi.responses import JSONResponse

from core.database.connection import get_db
from core.config.plans import ALLOWED_DURATIONS
from core.middleware.auth_deps import require_auth
from core.middleware.rbac import require_role
from features.plans.schemas.plan_schemas import AdminGrantRequest, CreateUpgradeRequest
from features.plans.services import plan_service


async def list_plans_handler(db: asyncpg.Connection = Depends(get_db)):
    return {"plans": await plan_service.list_plans(db)}


async def get_status(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return await plan_service.get_plan_status(request.state.user["id"], db)


async def create_upgrade(
    body: CreateUpgradeRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    if not body.plan_code:
        return JSONResponse(status_code=400, content={"error": "Thiếu plan_code"})
    req = await plan_service.create_upgrade_request(
        request.state.user["id"], body.plan_code, int(body.days or 30), db
    )

    account_number = os.environ.get("SEPAY_CENTRAL_ACCOUNT_NUMBER")
    bank_code = os.environ.get("SEPAY_CENTRAL_BANK_CODE", "")
    qr_url = (
        f"https://img.vietqr.io/image/{bank_code}-{account_number}-compact2.png"
        f"?amount={req['amount']}&addInfo={req['ref_code']}"
        if account_number
        else None
    )

    return JSONResponse(
        status_code=201,
        content={
            "request_id": str(req["id"]),
            "ref_code": req["ref_code"],
            "amount": int(req["amount"]),
            "days": req["days"],
            "plan_code": req["plan_code"],
            "expires_at": req["expires_at"].isoformat() if req.get("expires_at") else None,
            "allowed_durations": ALLOWED_DURATIONS,
            "qr_url": qr_url,
            "bank_account": account_number or None,
            "bank_code": bank_code or None,
            "message": f'Chuyển khoản nội dung "{req["ref_code"]}" để kích hoạt.',
        },
    )


async def get_upgrade(
    id: str, request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    row = await plan_service.get_upgrade_request(id, request.state.user["id"], db)
    if not row:
        return JSONResponse(status_code=404, content={"error": "Không tìm thấy yêu cầu."})
    return row


async def get_upgrade_by_ref_code(
    ref_code: str,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    row = await plan_service.get_upgrade_request_by_ref_code(
        ref_code, request.state.user["id"], db
    )
    if not row:
        return JSONResponse(status_code=404, content={"error": "Không tìm thấy yêu cầu."})
    return {
        "ref_code": row["ref_code"],
        "status": row["status"],
        "expires_at": row["expires_at"].isoformat() if row.get("expires_at") else None,
    }


async def admin_list_requests(
    _user=Depends(require_role("ADMIN")), db: asyncpg.Connection = Depends(get_db)
):
    return await plan_service.list_upgrade_requests(db)


async def admin_grant(
    body: AdminGrantRequest,
    request: Request,
    _user=Depends(require_role("ADMIN")),
    db: asyncpg.Connection = Depends(get_db),
):
    if not body.user_id or not body.plan_code:
        return JSONResponse(status_code=400, content={"error": "Thiếu user_id hoặc plan_code"})
    result = await plan_service.admin_grant_plan(
        request.state.user["id"], body.user_id, body.plan_code, body.days, body.note, db
    )
    return JSONResponse(
        status_code=201,
        content={
            "ok": True,
            "plan_code": result["plan_code"],
            "starts_at": result["starts_at"].isoformat(),
            "ends_at": result["ends_at"].isoformat(),
        },
    )
