from fastapi import APIRouter

from features.activity.controllers.activity_controller import (
    get_history,
    get_stats,
    get_trending,
    record_event,
)

router = APIRouter(prefix="/activity", tags=["activity"])

# Public reads
router.add_api_route("/trending", get_trending, methods=["GET"])
router.add_api_route("/stats/{entity_type}/{entity_id}", get_stats, methods=["GET"])

# Authenticated (guard đã gắn trong controller qua Depends)
router.add_api_route("/history", get_history, methods=["GET"])
router.add_api_route("", record_event, methods=["POST"], status_code=201)
