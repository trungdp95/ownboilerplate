from fastapi import APIRouter

from features.messages.controllers.message_controller import (
    delete_message,
    delete_messages,
    get_thread,
    list_conversations,
    send_message,
)

router = APIRouter(prefix="/messages", tags=["messages"])

# Literal paths trước /{user_id} và /{message_id}
router.add_api_route("/conversations", list_conversations, methods=["GET"])
router.add_api_route("/bulk", delete_messages, methods=["DELETE"])
router.add_api_route("/{message_id}", delete_message, methods=["DELETE"])
router.add_api_route("/{user_id}", get_thread, methods=["GET"])
router.add_api_route("/{user_id}", send_message, methods=["POST"], status_code=201)
