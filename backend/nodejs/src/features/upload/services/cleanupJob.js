import fs from 'fs';
import path from 'path';
import pool from '../../../core/database/connection.js';
import { deleteAsset } from '../config/storage.js';
import { deleteBuffer, getTmpDir, INSTANCE_ID } from './asyncUploadService.js';
import { listStaleUploads, isBufferReferenced } from '../models/uploadModel.js';
import { reconcilePendingUploads } from '../config/queue.js';

/**
 * Cron cleanup cho temp_uploads mồ côi.
 *
 * Xử lý các tình huống:
 *  - Admin từ chối duyệt (deferred images) nhưng handler chưa xoá kịp.
 *  - User bỏ ngang form: sau TEMP_UPLOAD_MAX_AGE_HOURS, xoá row; nếu đã có asset
 *    trên cloud (done nhưng chưa link) thì xoá luôn asset.
 *  - Xử lý fail: buffer + row bị xoá sau cùng timeout.
 *
 * Chạy mỗi ngày lúc 02:00 giờ Việt Nam (UTC+7), tự schedule bằng setTimeout nên
 * không bao giờ chồng lấn.
 */
export async function cleanupStaleUploads() {
  const maxAgeHours = parseInt(process.env.TEMP_UPLOAD_MAX_AGE_HOURS || '24', 10);

  const rows = await listStaleUploads(maxAgeHours, INSTANCE_ID);

  for (const row of rows) {
    if (row.status === 'done' && row.result_public_id) {
      try {
        await deleteAsset(row.result_public_id);
      } catch (err) {
        console.error(`[cleanupJob] Cloudinary delete failed for ${row.result_public_id}:`, err.message);
      }
    }
    await pool.query('DELETE FROM temp_uploads WHERE id = $1', [row.id]).catch(() => {});
    deleteBuffer(row.id);
  }

  await cleanupOrphanFiles(maxAgeHours);

  if (rows.length) console.log(`[cleanupJob] Cleaned ${rows.length} stale temp_uploads (age > ${maxAgeHours}h)`);
}

async function cleanupOrphanFiles(maxAgeHours) {
  let dir;
  try {
    dir = getTmpDir();
  } catch {
    return;
  }

  const now = Date.now();
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.bin')) continue;

    const filePath = path.join(dir, entry);
    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) continue;
      if ((now - stat.mtimeMs) / 3_600_000 < maxAgeHours) continue;
    } catch {
      continue;
    }

    const id = entry.slice(0, -'.bin'.length);
    const referenced = await isBufferReferenced(id);
    if (referenced) continue;

    try {
      fs.unlinkSync(filePath);
    } catch { /* không quan trọng */ }
  }
}

let _running = false;

const RUN_HOUR = 2;
const RUN_MINUTE = 0;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function msUntilNextRun() {
  const now = Date.now();
  const vnNow = new Date(now + VN_OFFSET_MS);
  let runAtUtc = Date.UTC(
    vnNow.getUTCFullYear(),
    vnNow.getUTCMonth(),
    vnNow.getUTCDate(),
    RUN_HOUR,
    RUN_MINUTE,
    0,
  ) - VN_OFFSET_MS;
  if (runAtUtc <= now) runAtUtc += DAY_MS;
  return runAtUtc - now;
}

export function startCleanupJob() {
  if (_running) return;
  _running = true;

  const scheduleNext = () => {
    const delay = msUntilNextRun();
    console.log(`[cleanupJob] Lần chạy kế tiếp sau ${Math.round(delay / 3600000)}h (02:00 VN)`);
    setTimeout(() => {
      cleanupStaleUploads().catch((err) => console.error('[cleanupJob] Run error:', err.message));
      reconcilePendingUploads().catch((err) => console.error('[cleanupJob] Reconcile error:', err.message));
      scheduleNext();
    }, delay);
  };

  scheduleNext();
  console.log('[cleanupJob] Started (chạy mỗi ngày lúc 02:00 giờ VN)');
}
