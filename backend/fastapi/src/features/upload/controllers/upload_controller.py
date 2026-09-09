from typing import List

import asyncpg
from fastapi import Depends, Request, UploadFile
from fastapi import File as FileParam

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from features.upload.services import upload_service


async def upload_images(
    request: Request,
    images: List[UploadFile] = FileParam(default=[]),
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    files = [
        {
            "filename": f.filename or "upload.bin",
            "content_type": f.content_type or "application/octet-stream",
            "data": await f.read(),
        }
        for f in images
    ]
    defer = request.query_params.get("defer") == "true"
    result = await upload_service.upload_images(files, request.state.user["id"], db, defer=defer)
    return result  # status 201 do router


async def _json_body(request: Request) -> dict:
    try:
        return await request.json() or {}
    except Exception:  # noqa: BLE001
        return {}


async def attach_images(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    body = await _json_body(request)
    return await upload_service.attach_images(body, request.state.user["id"], db)


async def discard_images(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    body = await _json_body(request)
    return await upload_service.discard_images(
        body.get("temp_ids"), request.state.user["id"], db
    )


async def get_upload_status(
    temp_id: str,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await upload_service.get_status(temp_id, request.state.user["id"], db)
