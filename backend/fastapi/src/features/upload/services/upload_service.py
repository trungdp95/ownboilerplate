"""Upload service — nhận file, tạo temp_uploads, attach, discard. Mirror uploadController.js logic."""

import os
import uuid
from typing import List

from shared.helpers.errors import BadRequestError, NotFoundError

from features.upload.config import storage
from features.upload.models import upload_model as model
from features.upload.services.buffer_store import INSTANCE_ID, delete_buffer, save_buffer
from features.upload.services.image_processor import enqueue_processing

ALLOWED_MIME = {"image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic"}
MAX_SIZE = int(os.environ.get("IMAGE_MAX_SIZE_MB", "5")) * 1024 * 1024
MAX_FILES = int(os.environ.get("IMAGE_MAX_FILES", "10"))


async def create_temp_uploads(files: list, user_id: int, db, *, defer: bool = False) -> List[str]:
    ids: List[str] = []
    for f in files:
        if f["content_type"] not in ALLOWED_MIME:
            raise BadRequestError("Chỉ hỗ trợ ảnh JPG, PNG, WebP, HEIC.")
        if len(f["data"]) > MAX_SIZE:
            raise BadRequestError("Ảnh vượt quá dung lượng cho phép.")
        tid = str(uuid.uuid4())
        save_buffer(tid, f["data"])
        await model.create_temp_upload(
            {
                "id": tid,
                "user_id": user_id,
                "original_name": f["filename"],
                "mime_type": f["content_type"],
                "file_size": len(f["data"]),
                "file_path": tid,
                "defer": defer,
                "owner": INSTANCE_ID,
            },
            db,
        )
        ids.append(tid)
    return ids


async def upload_images(files: list, user_id: int, db, *, defer: bool) -> dict:
    if not files:
        raise BadRequestError("Không có file nào.")
    if len(files) > MAX_FILES:
        files = files[:MAX_FILES]
    temp_ids = await create_temp_uploads(files, user_id, db, defer=defer)
    if not defer:
        enqueue_processing(temp_ids)
    return {"message": f"Đã nhận {len(temp_ids)} ảnh, đang xử lý.", "temp_ids": temp_ids}


async def attach_images(body: dict, user_id: int, db) -> dict:
    temp_ids = (body or {}).get("temp_ids")
    entity_type = (body or {}).get("entity_type")
    entity_id = (body or {}).get("entity_id")
    if not isinstance(temp_ids, list) or not temp_ids or not entity_type or entity_id is None:
        raise BadRequestError("temp_ids, entity_type, entity_id là bắt buộc.")

    rows = await model.get_temp_uploads_by_ids(temp_ids, user_id, db)
    linked = []
    need_process = []
    for row in rows:
        if row["entity_type"] or row["entity_id"]:
            continue
        updated = await model.link_temp_upload(
            row["id"], entity_type, entity_id, db,
            sort_order=(body or {}).get("sort_order"),
            caption=(body or {}).get("caption"),
            is_featured=(body or {}).get("is_featured"),
        )
        linked.append(updated)
        if updated and updated["defer_processing"]:
            need_process.append(updated["id"])

    if need_process:
        enqueue_processing(need_process)

    return {
        "message": f"Đã link {len(linked)} ảnh vào {entity_type}:{entity_id}.",
        "linked": linked,
    }


async def discard_images(temp_ids, user_id: int, db) -> dict:
    if not isinstance(temp_ids, list) or not temp_ids:
        raise BadRequestError("temp_ids là bắt buộc.")
    deleted = 0
    for tid in temp_ids:
        if not tid:
            continue
        rec = await model.get_temp_upload(tid, db, user_id=user_id)
        if not rec or rec["entity_type"] or rec["entity_id"]:
            continue
        if rec["status"] == "done" and rec["result_public_id"]:
            try:
                storage.delete_asset(rec["result_public_id"])
            except Exception:  # noqa: BLE001
                pass
        await model.delete_temp_upload(tid, db)
        delete_buffer(tid)
        deleted += 1
    return {"message": f"Đã xoá {deleted} ảnh tạm.", "deleted": deleted}


async def get_status(temp_id: str, user_id: int, db) -> dict:
    rec = await model.get_temp_upload(temp_id, db, user_id=user_id)
    if not rec:
        raise NotFoundError("Not found")
    return {
        "data": {
            "id": str(rec["id"]),
            "status": rec["status"],
            "result_url": rec["result_url"],
            "result_thumb": rec["result_thumb"],
            "error": rec["error"],
        }
    }
