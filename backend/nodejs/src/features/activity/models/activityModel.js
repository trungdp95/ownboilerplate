import pool from '../../../core/database/connection.js';

export async function insertEvent(userId, entityType, entityId, action) {
  await pool.query(
    `INSERT INTO activity_events (user_id, entity_type, entity_id, action)
     VALUES ($1, $2, $3, $4)`,
    [userId ?? null, entityType, String(entityId), action]
  );
}

export async function aggregateByAction(entityType, entityId) {
  const result = await pool.query(
    `SELECT action, COUNT(*)::integer AS count
     FROM activity_events
     WHERE entity_type = $1 AND entity_id = $2
     GROUP BY action`,
    [entityType, String(entityId)]
  );
  return result.rows;
}

export async function trending(entityType, periodHours, limit) {
  const result = await pool.query(
    `SELECT entity_id,
            COUNT(*)::integer AS total,
            COUNT(*) FILTER (WHERE action = 'view')::integer  AS views,
            COUNT(*) FILTER (WHERE action = 'like')::integer  AS likes,
            COUNT(*) FILTER (WHERE action = 'save')::integer  AS saves,
            COUNT(*) FILTER (WHERE action = 'share')::integer AS shares,
            COUNT(DISTINCT user_id)::integer AS unique_users
     FROM activity_events
     WHERE entity_type = $1
       AND created_at >= now() - ($2 || ' hours')::interval
     GROUP BY entity_id
     ORDER BY total DESC
     LIMIT $3`,
    [entityType, periodHours, limit]
  );
  return result.rows;
}

export async function fetchHistory(userId, { entityType, action }, limit, offset) {
  const params = [userId];
  const conditions = ['user_id = $1'];
  if (entityType) { params.push(entityType); conditions.push(`entity_type = $${params.length}`); }
  if (action) { params.push(action); conditions.push(`action = $${params.length}`); }

  const result = await pool.query(
    `SELECT id, entity_type, entity_id, action, created_at
     FROM activity_events
     WHERE ${conditions.join(' AND ')}
     ORDER BY created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return result.rows;
}

export async function countHistory(userId, { entityType, action }) {
  const params = [userId];
  const conditions = ['user_id = $1'];
  if (entityType) { params.push(entityType); conditions.push(`entity_type = $${params.length}`); }
  if (action) { params.push(action); conditions.push(`action = $${params.length}`); }

  const result = await pool.query(
    `SELECT COUNT(*)::integer AS total FROM activity_events WHERE ${conditions.join(' AND ')}`,
    params
  );
  return result.rows[0].total;
}
