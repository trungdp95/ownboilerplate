from fastapi import APIRouter

from features.profile.controllers.profile_controller import (
    change_email,
    change_password,
    deactivate_account,
    get_me,
    get_public_profile,
    update_me,
)

router = APIRouter(prefix="/users", tags=["profile"])

router.add_api_route("/me", get_me, methods=["GET"])
router.add_api_route("/me", update_me, methods=["PATCH"])
router.add_api_route("/me/password", change_password, methods=["PATCH"])
router.add_api_route("/me/email", change_email, methods=["PATCH"])
router.add_api_route("/me", deactivate_account, methods=["DELETE"])
router.add_api_route("/{identifier}", get_public_profile, methods=["GET"])
