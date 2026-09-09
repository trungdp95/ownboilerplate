from fastapi import APIRouter

from features.notifications.controllers.device_controller import (
    list_devices,
    register_device,
    unregister_device,
)

router = APIRouter(prefix="/devices", tags=["devices"])

router.add_api_route("", register_device, methods=["POST"], status_code=201)
router.add_api_route("", list_devices, methods=["GET"])
router.add_api_route("", unregister_device, methods=["DELETE"])
