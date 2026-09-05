import fs from 'fs';
import sharp from 'sharp';
import { Worker } from 'bullmq';
import pool from '../../../core/database/connection.js';
import { uploadBuffer } from '../config/storage.js';
import {
  getBuffer,
  deleteBuffer,
  INSTANCE_ID,
} from './asyncUploadService.js';
import {
  getTempUpload,
  markDone,
  updateTempUploadStatus,
  deleteTempUpload,
} from '../models/uploadModel.js';
import {
  IMAGE_QUEUE_NAME,
  createWorkerConnection,
  recoverInterruptedRows,
  reconcilePendingUploads,
} from '../config/queue.js';

export const MAX_IMAGE_WIDTH = parseInt(process.env.IMAGE_MAX_WIDTH || '1280', 10);
export const IMAGE_QUALITY = parseInt(process.env.IMAGE_QUALITY || '85', 10);
export const WATERMARK_PATH = process.env.WATERMARK_PATH || null;

/**
 * Hooks — người dùng boilerplate override để đính file đã xử lý vào entity của
 * mình (post, product, avatar...). Worker mặc định không biết entity gì.
 *
 * onAttach(record, result) -> Promise<boolean> (trả true nếu đã đính)
 * Khi trả true, worker xoá temp_uploads row + buffer trên disk.
 */
export const attachHandlers = [];

export function registerAttachHandler(fn) {
  if (typeof fn === 'function') attachHandlers.push(fn);
}

async function getWatermarkBuffer() {
  if (!WATERMARK_PATH) return null;
  try {
    return await fs.promises.readFile(WATERMARK_PATH);
  } catch {
    return null;
  }
}

async function applyWatermark(imageBuffer) {
  const logo = await getWatermarkBuffer();
  if (!logo) return imageBuffer;

  const meta = await sharp(imageBuffer).metadata();
  const imgW = meta.width ?? MAX_IMAGE_WIDTH;
  const imgH = meta.height ?? MAX_IMAGE_WIDTH;
  const logoW = Math.round(imgW * 0.12);
  const pad = Math.round(imgW * 0.03);

  const resizedLogo = await sharp(logo).resize({ width: logoW, withoutEnlargement: true }).toBuffer();
  const logoMeta = await sharp(resizedLogo).metadata();

  return sharp(imageBuffer)
    .composite([{
      input: resizedLogo,
      top: imgH - (logoMeta.height ?? logoW) - pad,
      left: imgW - logoW - pad,
    }])
    .jpeg({ quality: IMAGE_QUALITY })
    .toBuffer();
}

/**
 * Xử lý một temp_uploads row: resize → (tuỳ chọn) watermark → cloud storage → mark done → attach.
 * Ném lỗi nếu fail để BullMQ retry; status tự chuyển lại 'pending' khi retry.
 */
async function processOne(record) {
  await pool.query('UPDATE temp_uploads SET status = $1 WHERE id = $2', ['processing', record.id]);
  console.log(`[imageWorker] Processing ${record.id} (${record.original_name})`);

  const buffer = getBuffer(record.file_path);
  if (!buffer) {
    throw new Error(
      `Buffer not found on disk for temp_uploads ${record.id} (file_path=${record.file_path}, dir=${process.env.TEMP_UPLOAD_DIR || 'os.tmpdir()'})`
    );
  }

  const resized = await sharp(buffer)
    .resize({ width: MAX_IMAGE_WIDTH, height: MAX_IMAGE_WIDTH, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: IMAGE_QUALITY })
    .toBuffer();
  const finalImage = await applyWatermark(resized);

  const result = await uploadBuffer(finalImage, {
    folder: process.env.CLOUDINARY_FOLDER || 'boilerplate/uploads',
    publicId: record.id,
  });

  await markDone(record.id, {
    url: result.url,
    thumb: result.thumbnail_url,
    publicId: result.public_id,
  });
  console.log(`[imageWorker] ${record.id} DONE -> ${result.url}`);

  // Re-read: có thể đã được link entity sau khi job được pick.
  try {
    const fresh = await getTempUpload(record.id);
    let attached = false;

    for (const handler of attachHandlers) {
      if (await handler(fresh, result)) {
        attached = true;
        break;
      }
    }

    if (attached) {
      await deleteTempUpload(record.id);
      console.log(`[imageWorker] ${record.id} attached -> temp_uploads row deleted`);
    }
  } catch (attachErr) {
    console.error(`[imageWorker] Attach failed ${record.id}:`, attachErr.message);
  }

  deleteBuffer(record.file_path);
}

export function startWorker() {
  const worker = new Worker(
    IMAGE_QUEUE_NAME,
    async (job) => {
      const tempId = job.data?.tempId;
      if (!tempId) return;

      const rec = await getTempUpload(tempId);
      if (!rec || rec.defer_processing) return;
      if (rec.status === 'done' || rec.status === 'failed') return;

      // Multi-instance: chỉ xử lý row thuộc instance này.
      if (rec.owner && rec.owner !== INSTANCE_ID) {
        console.log(`[imageWorker] Skip ${tempId}: owned by ${rec.owner} (this instance: ${INSTANCE_ID})`);
        return;
      }

      try {
        await processOne(rec);
      } catch (err) {
        const exhausted = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
        if (exhausted) {
          await updateTempUploadStatus(tempId, 'failed', err.message).catch(() => {});
        } else {
          await updateTempUploadStatus(tempId, 'pending', err.message).catch(() => {});
        }
        throw err;
      }
    },
    {
      connection: createWorkerConnection(),
      concurrency: parseInt(process.env.IMAGE_WORKER_CONCURRENCY || '3', 10),
    }
  );

  worker.on('ready', () => {
    console.log('[imageWorker] BullMQ worker connected, recovering + queueing pending uploads');
    recoverInterruptedRows().then(reconcilePendingUploads).catch(() => {});
  });
  worker.on('completed', (job) => console.log(`[imageWorker] Job ${job.id} completed`));
  worker.on('failed', (job, err) => console.error(`[imageWorker] Job ${job?.id} failed:`, err.message));
  worker.on('error', (err) => console.error('[imageWorker] Worker error:', err.message));

  console.log('[imageWorker] BullMQ worker started');
  return worker;
}
