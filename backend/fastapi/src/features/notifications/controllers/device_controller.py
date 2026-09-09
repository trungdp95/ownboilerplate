import asyncpg
from fastapi import Depends, Request
from fastapi.responses import JSONResponse

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from features.notifications.models import device_token_model as device_model
from features.notifications.schemas.notification_schemas import (
    RegisterDeviceRequest,
    UnregisterDeviceRequest,
)

VALID_PLATFORMS = ("android", "ios", "web")


async def register_device(
    body: RegisterDeviceRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    token = (body.token or "").strip()
    if not token:
        return JSONResponse(status_code=400, content={"error": "Thiếu token."})
    if body.platform not in VALID_PLATFORMS:
        return JSONResponse(
            status_code=400,
            content={"error": f"platform phải là: {', '.join(VALID_PLATFORMS)}"},
        )
    await device_model.upsert_device_token(request.state.user["id"], token, body.platform, db)
    return JSONResponse(status_code=201, content={"message": "Đã đăng ký thiết bị."})


async def list_devices(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return {"devices": await device_model.list_device_tokens(request.state.user["id"], db)}


async def unregister_device(
    body: UnregisterDeviceRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    token = (body.token or "").strip()
    if not token:
        return JSONResponse(status_code=400, content={"error": "Thiếu token."})
    await device_model.delete_device_token(request.state.user["id"], token, db)
    return {"message": "Đã huỷ đăng ký thiết bị."}
