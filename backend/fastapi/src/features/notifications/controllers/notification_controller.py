import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from features.notifications.services import notification_service


def _paging(request: Request):
    q = request.query_params
    try:
        page = max(int(q.get("page") or 1), 1)
    except (TypeError, ValueError):
        page = 1
    try:
        limit = min(max(int(q.get("limit") or 20), 1), 50)
    except (TypeError, ValueError):
        limit = 20
    return page, limit


async def get_notifications(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    page, limit = _paging(request)
    return await notification_service.list_notifications(request.state.user["id"], page, limit, db)


async def get_unread(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return await notification_service.get_unread_count(request.state.user["id"], db)


async def read_notification(
    id: str, request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return await notification_service.mark_read(id, request.state.user["id"], db)


async def read_all_notifications(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return await notification_service.mark_all_as_read(request.state.user["id"], db)


async def remove_notification(
    id: str, request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return await notification_service.remove(id, request.state.user["id"], db)
