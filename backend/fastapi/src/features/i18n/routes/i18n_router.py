from fastapi import APIRouter

from features.i18n.controllers.i18n_controller import (
    get_catalog,
    get_user_language,
    list_languages,
    set_user_language,
)

router = APIRouter(prefix="/i18n", tags=["i18n"])

router.add_api_route("/languages", list_languages, methods=["GET"])
router.add_api_route("/catalog", get_catalog, methods=["GET"])
router.add_api_route("/catalog/{locale}", get_catalog, methods=["GET"])
router.add_api_route("/user-language", get_user_language, methods=["GET"])
router.add_api_route("/user-language", set_user_language, methods=["PATCH"])
