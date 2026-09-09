from fastapi import APIRouter

from features.audit.controllers.audit_controller import list_events

router = APIRouter(prefix="/audit", tags=["audit"])

# GET /audit?actor_id=&action=&entity_type=&entity_id=&page=&limit=  (ADMIN only)
router.add_api_route("", list_events, methods=["GET"])
