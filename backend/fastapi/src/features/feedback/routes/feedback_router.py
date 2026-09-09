from fastapi import APIRouter

from features.feedback.controllers.feedback_controller import (
    list_feedback,
    list_own_feedback,
    review_feedback,
    submit_feedback,
)

router = APIRouter(prefix="/feedback", tags=["feedback"])

router.add_api_route("/mine", list_own_feedback, methods=["GET"])
router.add_api_route("", list_feedback, methods=["GET"])
router.add_api_route("", submit_feedback, methods=["POST"], status_code=201)
router.add_api_route("/{feedback_id}", review_feedback, methods=["PATCH"])
