import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from features.profile.schemas.profile_schemas import (
    ChangeEmailRequest,
    ChangePasswordRequest,
    PasswordOnlyRequest,
    UpdateProfileRequest,
)
from features.profile.services import profile_service


async def get_me(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return {"profile": await profile_service.get_own_profile(request.state.user["id"], db)}


async def update_me(
    body: UpdateProfileRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    data = body.model_dump(exclude_unset=True)
    return {"profile": await profile_service.edit_profile(request.state.user["id"], data, db)}


async def change_password(
    body: ChangePasswordRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    await profile_service.change_password(
        request.state.user["id"], body.current_password, body.new_password, request.state.user, db
    )
    return {"message": "Password changed. Please sign in again."}


async def change_email(
    body: ChangeEmailRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await profile_service.change_email(
        request.state.user["id"], body.password, body.email, request.state.user, db
    )


async def deactivate_account(
    body: PasswordOnlyRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    await profile_service.deactivate(request.state.user["id"], body.password, request.state.user, db)
    return {"message": "Account deactivated."}


async def get_public_profile(identifier: str, db: asyncpg.Connection = Depends(get_db)):
    return {"profile": await profile_service.get_public_profile(identifier, db)}
