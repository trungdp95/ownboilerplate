from fastapi import APIRouter

from features.notifications.controllers.notification_controller import (
    get_notifications,
    get_unread,
    read_all_notifications,
    read_notification,
    remove_notification,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])

router.add_api_route("", get_notifications, methods=["GET"])
router.add_api_route("/unread-count", get_unread, methods=["GET"])
router.add_api_route("/read-all", read_all_notifications, methods=["POST"])
router.add_api_route("/{id}/read", read_notification, methods=["POST"])
router.add_api_route("/{id}", remove_notification, methods=["DELETE"])
