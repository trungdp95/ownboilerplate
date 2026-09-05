import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import pool from '../../../core/database/connection.js';
import { INSTANCE_ID } from '../services/asyncUploadService.js';

export const IMAGE_QUEUE_NAME = process.env.IMAGE_QUEUE_NAME || 'boilerplate-image-processing';

export function getRedisUrl() {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  return `redis://${process.env.REDIS_HOST || '127.0.0.1'}:${process.env.REDIS_PORT || 6379}`;
}

function createConnection() {
  return new IORedis(getRedisUrl(), {
    maxRetriesPerRequest: null,
    retryStrategy(times) {
      return Math.min(times * 200, 5000);
    },
  });
}

let _queue = null;

export function getImageQueue() {
  if (!_queue) {
    _queue = new Queue(IMAGE_QUEUE_NAME, { connection: createConnection() });
  }
  return _queue;
}

/**
 * Enqueue list temp_uploads IDs to BullMQ.
 * Deduplicates using jobId = `process_<id>`.
 */
export async function enqueueImageProcessing(tempIds) {
  const ids = (Array.isArray(tempIds) ? tempIds : [tempIds]).filter(Boolean);
  if (!ids.length) return;

  const queue = getImageQueue();
  await Promise.all(
    ids.map((id) =>
      queue
        .add(
          'process',
          { tempId: id },
          {
            jobId: `process_${id}`,
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
            removeOnComplete: { count: 500 },
            removeOnFail: { count: 1000 },
          }
        )
        .catch((err) => {
          console.error(`[imageQueue] enqueue ${id} failed:`, err.message);
        })
    )
  );
}

/**
 * Reset status='processing' rows owned by this instance back to 'pending'
 * when server restarts.
 */
export async function recoverInterruptedRows() {
  await pool
    .query(
      `UPDATE temp_uploads SET status='pending', error=NULL
       WHERE status='processing' AND (owner = $1 OR owner IS NULL)`,
      [INSTANCE_ID]
    )
    .catch(() => {});
}

/**
 * Reconcile pending uploads (runs periodically / startup safety net).
 */
export async function reconcilePendingUploads() {
  await pool
    .query(
      `UPDATE temp_uploads SET owner = $1
       WHERE status = 'pending' AND (defer_processing IS NOT TRUE) AND (owner IS NULL OR owner = $1)`,
      [INSTANCE_ID]
    )
    .catch(() => {});

  const r = await pool
    .query(
      `SELECT id FROM temp_uploads WHERE status = 'pending' AND (defer_processing IS NOT TRUE) AND owner = $1`,
      [INSTANCE_ID]
    )
    .catch(() => ({ rows: [] }));

  if (r.rows.length) {
    await enqueueImageProcessing(r.rows.map((x) => x.id));
    console.log(`[imageQueue] Reconcile: enqueued ${r.rows.length} pending uploads`);
  }
}

export function createWorkerConnection() {
  return createConnection();
}
