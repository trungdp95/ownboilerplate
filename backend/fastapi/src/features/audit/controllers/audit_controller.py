import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.rbac import require_role
from features.audit.services import audit_service


async def list_events(
    request: Request,
    _user=Depends(require_role("ADMIN")),
    db: asyncpg.Connection = Depends(get_db),
):
    return await audit_service.list_events(dict(request.query_params), db)
