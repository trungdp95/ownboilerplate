import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.events.domain_events import emit_domain_event
from core.middleware.auth_deps import require_auth
from features.blocks.services import block_service


def _ip(request: Request):
    return request.client.host if request.client else None


async def block_user(
    user_id: int,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    result = await block_service.block_user(request.state.user["id"], user_id, db)
    await emit_domain_event("audit.recorded", {
        "actor_id": request.state.user["id"], "action": "block.create", "db": db,
        "details": {"entity_type": "user", "entity_id": user_id, "ip": _ip(request)},
    })
    return result


async def unblock_user(
    user_id: int,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    result = await block_service.unblock_user(request.state.user["id"], user_id, db)
    await emit_domain_event("audit.recorded", {
        "actor_id": request.state.user["id"], "action": "block.delete", "db": db,
        "details": {"entity_type": "user", "entity_id": user_id, "ip": _ip(request)},
    })
    return result


async def list_blocks(
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await block_service.list_blocks(
        request.state.user["id"], dict(request.query_params), db
    )


async def check_block(
    user_id: int,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await block_service.check_block(request.state.user["id"], user_id, db)
