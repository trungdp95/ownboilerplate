from fastapi import APIRouter

from features.blocks.controllers.block_controller import (
    block_user,
    check_block,
    list_blocks,
    unblock_user,
)

router = APIRouter(prefix="/blocks", tags=["blocks"])

# Guard require_auth đã gắn trong controller qua Depends
router.add_api_route("/check/{user_id}", check_block, methods=["GET"])
router.add_api_route("", list_blocks, methods=["GET"])
router.add_api_route("/{user_id}", block_user, methods=["POST"], status_code=201)
router.add_api_route("/{user_id}", unblock_user, methods=["DELETE"])
