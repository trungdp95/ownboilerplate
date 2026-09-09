"""Block service — business logic. Mirror blockService.js."""

from typing import Callable, List

from shared.helpers.errors import BadRequestError, NotFoundError
from shared.helpers.pagination import build_page_meta, parse_paging

from features.blocks.models import block_model as model


def _parse_user_id(value) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise BadRequestError("Invalid user id.")
    if parsed < 1:
        raise BadRequestError("Invalid user id.")
    return parsed


async def block_user(blocker_id: int, raw_blocked_id, db) -> dict:
    blocked_id = _parse_user_id(raw_blocked_id)
    if int(blocker_id) == blocked_id:
        raise BadRequestError("Không thể tự chặn chính mình.")
    if not await model.find_active_user(blocked_id, db):
        raise NotFoundError("Người dùng không tồn tại.")
    await model.insert_block(int(blocker_id), blocked_id, db)
    return {"message": "Đã chặn người dùng."}


async def unblock_user(blocker_id: int, raw_blocked_id, db) -> dict:
    blocked_id = _parse_user_id(raw_blocked_id)
    removed = await model.delete_block(int(blocker_id), blocked_id, db)
    if removed == 0:
        raise NotFoundError("Bạn chưa chặn người dùng này.")
    return {"message": "Đã bỏ chặn người dùng."}


async def list_blocks(blocker_id: int, query, db) -> dict:
    p = parse_paging(query)
    blocks = await model.fetch_blocks(int(blocker_id), p["limit"], p["offset"], db)
    total = await model.count_blocks(int(blocker_id), db)
    return {"blocks": blocks, "pagination": build_page_meta(total, p["page"], p["limit"])}


async def check_block(viewer_id: int, raw_other_id, db) -> dict:
    other_id = _parse_user_id(raw_other_id)
    return await model.block_status(int(viewer_id), other_id, db)


# ── Integration helpers ───────────────────────────────────────────────────

async def is_blocked_either_way(a_id, b_id, db) -> bool:
    if not a_id or not b_id or int(a_id) == int(b_id):
        return False
    try:
        return await model.exists_either_way(int(a_id), int(b_id), db)
    except Exception as err:  # noqa: BLE001
        print(f"[blocks] is_blocked_either_way failed: {err}")
        return False


async def filter_blocked(
    items: List[dict], viewer_id, db, get_id: Callable[[dict], object] = None
) -> List[dict]:
    if not items or not viewer_id:
        return items
    if get_id is None:
        get_id = lambda it: it.get("user_id") if it.get("user_id") is not None else it.get("id")  # noqa: E731
    ids = list({int(get_id(it)) for it in items if get_id(it) is not None})
    try:
        blocked = await model.blocked_ids_among(int(viewer_id), ids, db)
        if not blocked:
            return items
        return [it for it in items if int(get_id(it)) not in blocked]
    except Exception as err:  # noqa: BLE001
        print(f"[blocks] filter_blocked failed: {err}")
        return items
