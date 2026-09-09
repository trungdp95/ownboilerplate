from fastapi import APIRouter

from features.upload.controllers.upload_controller import (
    attach_images,
    discard_images,
    get_upload_status,
    upload_images,
)

router = APIRouter(prefix="/upload", tags=["upload"])

router.add_api_route("/images", upload_images, methods=["POST"], status_code=201)
router.add_api_route("/attach", attach_images, methods=["POST"])
router.add_api_route("/discard", discard_images, methods=["POST"])
router.add_api_route("/status/{temp_id}", get_upload_status, methods=["GET"])
