import asyncpg
from fastapi import Depends, Request
from fastapi.responses import JSONResponse

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from features.i18n.schemas.i18n_schemas import SetLanguageRequest
from features.i18n.services import i18n_service


async def list_languages(request: Request):
    return i18n_service.get_languages(i18n_service.resolve_request_locale(request))


async def get_catalog(request: Request, locale: str = None):
    payload = i18n_service.get_catalog(locale or i18n_service.resolve_request_locale(request))
    return JSONResponse(
        content=payload,
        headers={"Cache-Control": "public, max-age=3600, stale-while-revalidate=86400"},
    )


async def get_user_language(
    request: Request, _user=Depends(require_auth), db: asyncpg.Connection = Depends(get_db)
):
    return {"language": await i18n_service.get_preference(request.state.user["id"], db)}


async def set_user_language(
    body: SetLanguageRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    language = await i18n_service.set_preference(request.state.user["id"], body.language, db)
    return {"language": language, "message": i18n_service.translate("success.updated", language)}
