import pool from '../../../core/database/connection.js';

export async function userExists(id) {
  const result = await pool.query('SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL', [id]);
  return result.rows.length > 0;
}

export async function findOpenReport(reporterId, entityType, entityId) {
  const result = await pool.query(
    `SELECT id FROM reports
     WHERE reporter_id = $1 AND entity_type = $2 AND entity_id = $3 AND status = 'open'`,
    [reporterId, entityType, String(entityId)]
  );
  return result.rows[0] ?? null;
}

export async function insertReport(reporterId, entityType, entityId, reason, description) {
  const result = await pool.query(
    `INSERT INTO reports (reporter_id, entity_type, entity_id, reason, description)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, reporter_id, entity_type, entity_id, reason, description, status, created_at`,
    [reporterId, entityType, String(entityId), reason, description ?? null]
  );
  return result.rows[0];
}

export async function findReportById(id) {
  const result = await pool.query(
    `SELECT id, reporter_id, entity_type, entity_id, reason, description, status,
            created_at, resolved_at, resolved_by, resolution_notes
     FROM reports WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function fetchReports({ status, entityType }, limit, offset) {
  const params = [];
  const conditions = [];
  if (status && status !== 'all') { params.push(status); conditions.push(`r.status = $${params.length}`); }
  if (entityType) { params.push(entityType); conditions.push(`r.entity_type = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await pool.query(
    `SELECT r.*, rep.email AS reporter_email, rp.full_name AS reporter_name
     FROM reports r
     LEFT JOIN users rep ON rep.id = r.reporter_id
     LEFT JOIN user_profiles rp ON rp.user_id = r.reporter_id
     ${where}
     ORDER BY r.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return result.rows;
}

export async function countReports({ status, entityType }) {
  const params = [];
  const conditions = [];
  if (status && status !== 'all') { params.push(status); conditions.push(`status = $${params.length}`); }
  if (entityType) { params.push(entityType); conditions.push(`entity_type = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(`SELECT COUNT(*)::integer AS total FROM reports ${where}`, params);
  return result.rows[0].total;
}

export async function updateReportStatus(id, status, resolvedBy, resolutionNotes) {
  const result = await pool.query(
    `UPDATE reports SET
       status = $1,
       resolved_at = CASE WHEN $1 IN ('resolved', 'rejected') THEN now() ELSE resolved_at END,
       resolved_by = $2,
       resolution_notes = COALESCE($3, resolution_notes)
     WHERE id = $4
     RETURNING id, reporter_id, entity_type, entity_id, reason, description, status,
               created_at, resolved_at, resolved_by, resolution_notes`,
    [status, resolvedBy, resolutionNotes ?? null, id]
  );
  return result.rows[0] ?? null;
}
