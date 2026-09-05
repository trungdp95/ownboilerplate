import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { createTempUpload } from '../models/uploadModel.js';

const TMP_DIR = process.env.TEMP_UPLOAD_DIR || path.join(os.tmpdir(), 'boilerplate-uploads');

export const INSTANCE_ID = process.env.INSTANCE_ID || os.hostname();

function ensureTmpDir() {
  if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });
}

export function bufferPath(id) {
  return path.join(TMP_DIR, `${id}.bin`);
}

export function getTmpDir() {
  ensureTmpDir();
  return TMP_DIR;
}

export function saveBuffer(id, buffer) {
  ensureTmpDir();
  fs.writeFileSync(bufferPath(id), buffer);
  console.log(`[asyncUpload] Saved buffer to ${bufferPath(id)} (size: ${buffer.length} bytes)`);
}

export function getBuffer(id) {
  try {
    const buffer = fs.readFileSync(bufferPath(id));
    console.log(`[asyncUpload] Read buffer from ${bufferPath(id)} (size: ${buffer.length} bytes)`);
    return buffer;
  } catch (err) {
    console.error(`[asyncUpload] Failed to read buffer for id=${id}: ${err.message}`);
    return null;
  }
}

export function deleteBuffer(id) {
  try {
    fs.unlinkSync(bufferPath(id));
  } catch { /* file không tồn tại */ }
}

/**
 * Lưu danh sách file (từ multer) vào temp_uploads. Trả về danh sách temp_id.
 *
 * Hỗ trợ hai loại multer storage:
 *  - diskStorage (khuyên dùng): multer đã ghi file xuống disk, id = basename(path, '.bin').
 *  - memoryStorage (fallback): buffer được persist xuống disk ngay lập tức.
 */
export async function createTempUploads(files, userId, { defer = false } = {}) {
  const ids = [];

  for (const file of files) {
    const id = file.path ? path.basename(file.path, '.bin') : crypto.randomUUID();
    if (!file.path) saveBuffer(id, file.buffer);

    await createTempUpload({
      id,
      userId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      filePath: id,
      defer,
      owner: INSTANCE_ID,
    });

    ids.push(id);
    console.log(`[asyncUpload] Received "${file.originalname}" (${file.size} bytes) from user ${userId} -> temp_id ${id}${defer ? ' (deferred)' : ''}`);
  }

  return ids;
}
