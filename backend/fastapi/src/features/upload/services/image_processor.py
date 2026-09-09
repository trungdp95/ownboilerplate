"""Xử lý ảnh nền — mirror imageWorker.js.

KHÁC nodejs: nodejs dùng BullMQ worker (Redis, process riêng, retry). FastAPI
xử lý nền bằng asyncio task ngay trong tiến trình app (không cần Redis) — chạy
Pillow trong thread pool để không block event loop. Contract HTTP + bảng
temp_uploads giống hệt.
"""

import asyncio
import io
import os
from typing import Callable, List

from core.database.connection import get_pool
from features.upload.config import storage
from features.upload.models import upload_model as model
from features.upload.services.buffer_store import INSTANCE_ID, delete_buffer, get_buffer

MAX_IMAGE_WIDTH = int(os.environ.get("IMAGE_MAX_WIDTH", "1280"))
IMAGE_QUALITY = int(os.environ.get("IMAGE_QUALITY", "85"))
CLOUDINARY_FOLDER = os.environ.get("CLOUDINARY_FOLDER", "boilerplate/uploads")

# Hook: app đăng ký để đính file đã xử lý vào entity của mình.
# handler(record: dict, result: dict) -> bool (True nếu đã đính -> worker xoá row + buffer)
_attach_handlers: List[Callable] = []


def register_attach_handler(fn: Callable) -> None:
    if callable(fn):
        _attach_handlers.append(fn)


def _resize_to_jpeg(data: bytes) -> bytes:
    from PIL import Image

    img = Image.open(io.BytesIO(data))
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")
    img.thumbnail((MAX_IMAGE_WIDTH, MAX_IMAGE_WIDTH), Image.LANCZOS)
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=IMAGE_QUALITY)
    return out.getvalue()


async def _process_one(record: dict, db) -> None:
    await db.execute(
        "UPDATE temp_uploads SET status = 'processing' WHERE id = $1", record["id"]
    )
    raw = get_buffer(record["file_path"])
    if raw is None:
        raise RuntimeError(f"Buffer not found on disk for temp_uploads {record['id']}")

    final_image = await asyncio.to_thread(_resize_to_jpeg, raw)
    result = await asyncio.to_thread(
        storage.upload_bytes, final_image, CLOUDINARY_FOLDER, str(record["id"])
    )

    await model.mark_done(
        record["id"], result["url"], result["thumbnail_url"], result["public_id"], db
    )

    try:
        fresh = await model.get_temp_upload(record["id"], db)
        attached = False
        for handler in _attach_handlers:
            res = handler(fresh, result)
            if asyncio.iscoroutine(res):
                res = await res
            if res:
                attached = True
                break
        if attached:
            await model.delete_temp_upload(record["id"], db)
    except Exception as err:  # noqa: BLE001
        print(f"[upload] attach failed {record['id']}: {err}")

    delete_buffer(record["file_path"])


async def process_temp_id(temp_id: str) -> None:
    """Xử lý 1 temp_upload với connection riêng (chạy trong asyncio task nền)."""
    pool = await get_pool()
    async with pool.acquire() as db:
        rec = await model.get_temp_upload(temp_id, db)
        if not rec or rec["defer_processing"]:
            return
        if rec["status"] in ("done", "failed"):
            return
        if rec["owner"] and rec["owner"] != INSTANCE_ID:
            return
        try:
            await _process_one(rec, db)
        except Exception as err:  # noqa: BLE001
            await model.update_status(temp_id, "failed", db, str(err))
            print(f"[upload] process {temp_id} failed: {err}")


def enqueue_processing(temp_ids) -> None:
    ids = [i for i in (temp_ids if isinstance(temp_ids, list) else [temp_ids]) if i]
    for tid in ids:
        asyncio.create_task(process_temp_id(str(tid)))
