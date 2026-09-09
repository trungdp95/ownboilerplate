import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import optional_auth, require_auth
from features.activity.schemas.activity_schemas import RecordEventRequest
from features.activity.services import activity_service


async def record_event(
    request: Request,
    body: RecordEventRequest,
    _user=Depends(optional_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    user = getattr(request.state, "user", None)
    await activity_service.record_event(
        (user or {}).get("id"), body.model_dump(), db
    )
    return {"message": "Đã ghi nhận."}


async def get_stats(
    entity_type: str, entity_id: str, db: asyncpg.Connection = Depends(get_db)
):
    return await activity_service.get_stats(entity_type, entity_id, db)


async def get_trending(request: Request, db: asyncpg.Connection = Depends(get_db)):
    return await activity_service.get_trending(dict(request.query_params), db)


async def get_history(
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await activity_service.get_history(
        request.state.user["id"], dict(request.query_params), db
    )
