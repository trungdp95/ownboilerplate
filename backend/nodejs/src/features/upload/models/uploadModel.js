import pool from '../../../core/database/connection.js';

/**
 * Create a new temp_uploads row for one file.
 * @param {object} row - { id, userId, originalName, mimeType, fileSize, filePath, defer }
 * @returns {Promise<void>}
 */
export async function createTempUpload(row) {
  await pool.query(
    `INSERT INTO temp_uploads (id, user_id, original_name, mime_type, file_size, file_path, status, defer_processing, owner)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8)`,
    [row.id, row.userId, row.originalName, row.mimeType, row.fileSize, row.filePath, row.defer, row.owner]
  );
}

/**
 * Get a single temp_uploads row by id (and optionally owner).
 */
export async function getTempUpload(id, { userId = null, includeOwner = false } = {}) {
  const params = [id];
  let where = 'id = $1';
  if (userId) {
    params.push(userId);
    where += ` AND user_id = $${params.length}`;
  }
  if (includeOwner) {
    params.push(process.env.INSTANCE_ID || null);
    where += ` AND owner = $${params.length}`;
  }
  const r = await pool.query(`SELECT * FROM temp_uploads WHERE ${where}`, params);
  return r.rows[0] || null;
}

/**
 * Get multiple temp_uploads rows by ids + user.
 */
export async function getTempUploadsByIds(ids, userId) {
  const r = await pool.query(
    `SELECT * FROM temp_uploads WHERE id = ANY($1::uuid[]) AND user_id = $2`,
    [ids, userId]
  );
  return r.rows;
}

/**
 * Mark a temp_uploads row as linked to an entity (entity_type + entity_id).
 * Returns the updated row.
 */
export async function linkTempUpload(id, { entityType, entityId, sortOrder = 0, caption = null, isFeatured = false }) {
  const r = await pool.query(
    `UPDATE temp_uploads
     SET entity_type = $2, entity_id = $3,
         sort_order = COALESCE($4, sort_order),
         caption = COALESCE($5, caption),
         is_featured = COALESCE($6, is_featured)
     WHERE id = $1
     RETURNING *`,
    [id, entityType, entityId, sortOrder, caption, isFeatured]
  );
  return r.rows[0] || null;
}

/**
 * Delete a temp_uploads row by id.
 */
export async function deleteTempUpload(id) {
  await pool.query('DELETE FROM temp_uploads WHERE id = $1', [id]);
}

/**
 * Update status + error of a temp_uploads row.
 */
export async function updateTempUploadStatus(id, status, error = null) {
  await pool.query(
    `UPDATE temp_uploads SET status = $2, error = $3,
        processed_at = CASE WHEN $2 = 'done' THEN NOW() ELSE processed_at END
     WHERE id = $1`,
    [id, status, error]
  );
}

/**
 * Update processing result (url/thumb/public_id) for a done temp_uploads row.
 */
export async function markDone(id, { url, thumb, publicId }) {
  await pool.query(
    `UPDATE temp_uploads SET status = 'done', result_url = $2, result_thumb = $3,
        result_public_id = $4, error = NULL, processed_at = NOW()
     WHERE id = $1`,
    [id, url, thumb, publicId]
  );
}

/**
 * List orphaned / stale rows for the cleanup job.
 * ageHours: rows older than this are considered garbage.
 * Returns rows where:
 *  - status = 'failed'
 *  - status = 'done' but never linked to an entity
 *  - defer_processing = TRUE, status = 'pending', never linked
 */
export async function listStaleUploads(ageHours, owner = null) {
  const r = await pool.query(
    `SELECT id, status, result_public_id FROM temp_uploads
     WHERE (
       (status = 'failed' AND created_at < NOW() - ($1 || ' hours')::interval)
       OR (status = 'done' AND entity_type IS NULL AND entity_id IS NULL
           AND created_at < NOW() - ($1 || ' hours')::interval)
       OR (defer_processing IS TRUE AND status = 'pending'
           AND entity_type IS NULL AND entity_id IS NULL
           AND created_at < NOW() - ($1 || ' hours')::interval)
     )
     AND (owner IS NULL OR owner = $2 OR created_at < NOW() - ($1 || ' hours')::interval)`,
    [ageHours, owner]
  );
  return r.rows;
}

/**
 * Check whether a buffer file is still referenced by any temp_uploads row.
 */
export async function isBufferReferenced(id) {
  const r = await pool.query(
    'SELECT 1 FROM temp_uploads WHERE id = $1 OR file_path = $1',
    [id]
  );
  return r.rows.length > 0;
}
