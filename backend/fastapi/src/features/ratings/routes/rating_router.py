from fastapi import APIRouter

from features.ratings.controllers.rating_controller import (
    get_summary,
    list_ratings,
    remove_rating,
    submit_rating,
)

router = APIRouter(prefix="/ratings", tags=["ratings"])

router.add_api_route("/summary/{subject_type}/{subject_id}", get_summary, methods=["GET"])
router.add_api_route("", list_ratings, methods=["GET"])
router.add_api_route("", submit_rating, methods=["POST"], status_code=201)
router.add_api_route("/{rating_id}", remove_rating, methods=["DELETE"])
