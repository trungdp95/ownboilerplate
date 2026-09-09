import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from core.middleware.rbac import require_role
from features.feedback.schemas.feedback_schemas import (
    ReviewFeedbackRequest,
    SubmitFeedbackRequest,
)
from features.feedback.services import feedback_service


async def submit_feedback(
    body: SubmitFeedbackRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await feedback_service.submit_feedback(
        request.state.user["id"], body.model_dump(), db
    )


async def list_own_feedback(
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await feedback_service.list_own_feedback(
        request.state.user["id"], dict(request.query_params), db
    )


async def list_feedback(
    request: Request,
    _user=Depends(require_role("ADMIN")),
    db: asyncpg.Connection = Depends(get_db),
):
    return await feedback_service.list_feedback(dict(request.query_params), db)


async def review_feedback(
    feedback_id: str,
    body: ReviewFeedbackRequest,
    request: Request,
    _user=Depends(require_role("ADMIN")),
    db: asyncpg.Connection = Depends(get_db),
):
    return await feedback_service.review_feedback(
        feedback_id, request.state.user["id"], body.model_dump(), db
    )
