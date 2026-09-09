import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from features.ratings.schemas.rating_schemas import SubmitRatingRequest
from features.ratings.services import rating_service


async def submit_rating(
    body: SubmitRatingRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await rating_service.submit_rating(request.state.user["id"], body.model_dump(), db)


async def list_ratings(request: Request, db: asyncpg.Connection = Depends(get_db)):
    return await rating_service.list_ratings(dict(request.query_params), db)


async def get_summary(
    subject_type: str, subject_id: str, db: asyncpg.Connection = Depends(get_db)
):
    return await rating_service.get_summary(subject_type, subject_id, db)


async def remove_rating(
    rating_id: str,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await rating_service.remove_rating(rating_id, request.state.user["id"], db)
