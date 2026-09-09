"""Cleanup temp_uploads mồ côi — mirror cleanupJob.js.

KHÁC nodejs: chạy bằng asyncio loop trong tiến trình app (nodejs dùng setTimeout
self-schedule). Mặc định 24h/lần.
"""

import asyncio
import os
import time

from core.database.connection import get_pool
from features.upload.config import storage
from features.upload.models import upload_model as model
from features.upload.services.buffer_store import INSTANCE_ID, delete_buffer, get_tmp_dir

_INTERVAL_SECONDS = int(os.environ.get("TEMP_UPLOAD_CLEANUP_INTERVAL_H", "24")) * 3600
_started = False


async def cleanup_stale_uploads() -> int:
    max_age_hours = int(os.environ.get("TEMP_UPLOAD_MAX_AGE_HOURS", "24"))
    pool = await get_pool()
    async with pool.acquire() as db:
        rows = await model.list_stale_uploads(max_age_hours, INSTANCE_ID, db)
        for row in rows:
            if row["status"] == "done" and row["result_public_id"]:
                try:
                    storage.delete_asset(row["result_public_id"])
                except Exception:  # noqa: BLE001
                    pass
            await db.execute("DELETE FROM temp_uploads WHERE id = $1", row["id"])
            delete_buffer(str(row["id"]))
        await _cleanup_orphan_files(max_age_hours, db)
    return len(rows)


async def _cleanup_orphan_files(max_age_hours: int, db) -> None:
    try:
        d = get_tmp_dir()
    except OSError:
        return
    now = time.time()
    for entry in os.listdir(d):
        if not entry.endswith(".bin"):
            continue
        path = os.path.join(d, entry)
        try:
            st = os.stat(path)
        except OSError:
            continue
        if (now - st.st_mtime) / 3600 < max_age_hours:
            continue
        id_ = entry[:-4]
        if await model.is_buffer_referenced(id_, db):
            continue
        try:
            os.unlink(path)
        except OSError:
            pass


def start_cleanup_job() -> None:
    global _started
    if _started:
        return
    _started = True

    async def _loop():
        while True:
            try:
                n = await cleanup_stale_uploads()
                if n:
                    print(f"[upload] cleaned {n} stale temp_uploads")
            except Exception as err:  # noqa: BLE001
                print(f"[upload] cleanup error: {err}")
            await asyncio.sleep(_INTERVAL_SECONDS)

    asyncio.create_task(_loop())
