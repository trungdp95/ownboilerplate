import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.auth_deps import require_auth
from core.middleware.rbac import require_role
from features.reports.schemas.report_schemas import CreateReportRequest, ReviewReportRequest
from features.reports.services import report_service


async def create_report(
    body: CreateReportRequest,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    return await report_service.create_report(
        request.state.user["id"], body.model_dump(), db
    )


async def list_reports(
    request: Request,
    _user=Depends(require_role("ADMIN")),
    db: asyncpg.Connection = Depends(get_db),
):
    return await report_service.list_reports(dict(request.query_params), db)


async def get_report(
    report_id: str,
    request: Request,
    _user=Depends(require_auth),
    db: asyncpg.Connection = Depends(get_db),
):
    user = request.state.user
    return await report_service.get_report(report_id, user["id"], user.get("role"), db)


async def review_report(
    report_id: str,
    body: ReviewReportRequest,
    request: Request,
    _user=Depends(require_role("ADMIN")),
    db: asyncpg.Connection = Depends(get_db),
):
    return await report_service.review_report(
        report_id, request.state.user["id"], body.model_dump(), db
    )
