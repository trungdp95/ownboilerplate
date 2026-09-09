from fastapi import APIRouter

from features.plans.controllers.plan_controller import (
    admin_grant,
    admin_list_requests,
    create_upgrade,
    get_status,
    get_upgrade,
    get_upgrade_by_ref_code,
    list_plans_handler,
)

router = APIRouter(prefix="/plans", tags=["plans"])

router.add_api_route("", list_plans_handler, methods=["GET"])
router.add_api_route("/status", get_status, methods=["GET"])
router.add_api_route("/upgrade", create_upgrade, methods=["POST"], status_code=201)
router.add_api_route("/upgrade/{id}", get_upgrade, methods=["GET"])
router.add_api_route(
    "/upgrade-request/{ref_code}/status", get_upgrade_by_ref_code, methods=["GET"]
)
router.add_api_route("/admin/requests", admin_list_requests, methods=["GET"])
router.add_api_route("/admin/grant", admin_grant, methods=["POST"], status_code=201)
