import pool from '../../../core/database/connection.js';

export async function insertEvent({ actorId, action, entityType, entityId, meta, ip }) {
  await pool.query(
    `INSERT INTO system_events (actor_id, action, entity_type, entity_id, meta, ip)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [
      actorId ?? null,
      action,
      entityType ?? null,
      entityId != null ? String(entityId) : null,
      JSON.stringify(meta ?? {}),
      ip ?? null,
    ]
  );
}

function buildWhere({ actorId, action, entityType, entityId }) {
  const params = [];
  const conditions = [];
  if (actorId != null) { params.push(actorId); conditions.push(`e.actor_id = $${params.length}`); }
  if (action) { params.push(action); conditions.push(`e.action = $${params.length}`); }
  if (entityType) { params.push(entityType); conditions.push(`e.entity_type = $${params.length}`); }
  if (entityId != null) { params.push(String(entityId)); conditions.push(`e.entity_id = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

export async function fetchEvents(filters, limit, offset) {
  const { where, params } = buildWhere(filters);
  const result = await pool.query(
    `SELECT e.id, e.actor_id, e.action, e.entity_type, e.entity_id, e.meta, e.ip, e.created_at,
            actor.email AS actor_email, ap.full_name AS actor_name
     FROM system_events e
     LEFT JOIN users actor ON actor.id = e.actor_id
     LEFT JOIN user_profiles ap ON ap.user_id = e.actor_id
     ${where}
     ORDER BY e.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return result.rows;
}

export async function countEvents(filters) {
  const { where, params } = buildWhere(filters);
  const result = await pool.query(
    `SELECT COUNT(*)::integer AS total FROM system_events e ${where}`,
    params
  );
  return result.rows[0].total;
}
