from fastapi import APIRouter

from features.reports.controllers.report_controller import (
    create_report,
    get_report,
    list_reports,
    review_report,
)

router = APIRouter(prefix="/reports", tags=["reports"])

router.add_api_route("", create_report, methods=["POST"], status_code=201)
router.add_api_route("", list_reports, methods=["GET"])
router.add_api_route("/{report_id}", get_report, methods=["GET"])
router.add_api_route("/{report_id}", review_report, methods=["PATCH"])
