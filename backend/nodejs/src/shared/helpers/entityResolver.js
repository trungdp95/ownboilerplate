/**
 * Entity Resolver — support polymorphic entities (entity_type + entity_id)
 * Apps register their entities, resolver maps type → table + owner column + methods
 * Usage:
 *   registerEntity('post', { table: 'posts', ownerColumn: 'author_id' });
 *   const owner = await resolveEntityOwner('post', postId);
 *   const canModify = await canUserModifyEntity(userId, 'comment', commentId);
 */

const entityRegistry = new Map();

/**
 * Canonical string form of a DB id (number / uuid / bigint-string) so equality
 * checks don't silently fail across types — `pg` returns int4 columns as numbers
 * but a userId taken from a JWT is usually a string, and `1 === '1'` is false.
 */
function normId(value) {
  return value === null || value === undefined ? null : String(value);
}

/**
 * Register an entity type
 * @param {string} type - entity type (e.g., 'property', 'post', 'comment')
 * @param {object} config - { table, ownerColumn, softDelete? (default: 'deleted_at') }
 */
export function registerEntity(type, { table, ownerColumn, softDelete = 'deleted_at' }) {
  if (entityRegistry.has(type)) {
    console.warn(`[entityResolver] Entity type '${type}' already registered, overwriting`);
  }
  entityRegistry.set(type, { table, ownerColumn, softDelete });
}

/**
 * Get entity config
 */
export function getEntityConfig(type) {
  return entityRegistry.get(type);
}

/**
 * Check if entity type is registered
 */
export function isEntityTypeValid(type) {
  return entityRegistry.has(type);
}

/**
 * Get all registered entity types
 */
export function getRegisteredEntityTypes() {
  return Array.from(entityRegistry.keys());
}

/**
 * Resolve owner of an entity using pool (Express/nodejs)
 * Usage: const owner = await resolveEntityOwner('post', postId, pool);
 */
export async function resolveEntityOwner(type, entityId, pool) {
  const config = getEntityConfig(type);
  if (!config) throw new Error(`Entity type '${type}' not registered`);

  const { table, ownerColumn, softDelete } = config;
  const deleteFilter = softDelete ? `AND ${softDelete} IS NULL` : '';
  const query = `SELECT ${ownerColumn} AS owner_id FROM ${table} WHERE id = $1 ${deleteFilter} LIMIT 1`;

  const result = await pool.query(query, [entityId]);
  return result.rows[0] ? normId(result.rows[0].owner_id) : null;
}

/**
 * Check if entity exists
 */
export async function entityExists(type, entityId, pool) {
  const config = getEntityConfig(type);
  if (!config) throw new Error(`Entity type '${type}' not registered`);

  const { table, softDelete } = config;
  const deleteFilter = softDelete ? `AND ${softDelete} IS NULL` : '';
  const query = `SELECT 1 FROM ${table} WHERE id = $1 ${deleteFilter} LIMIT 1`;

  const result = await pool.query(query, [entityId]);
  return result.rowCount > 0;
}

/**
 * Check if user owns (can modify) entity
 */
export async function canUserModifyEntity(userId, type, entityId, pool) {
  if (!userId || !type || !entityId) return false;

  try {
    const owner = await resolveEntityOwner(type, entityId, pool);
    return owner !== null && owner === normId(userId);
  } catch (e) {
    console.error(`[entityResolver] canUserModifyEntity error:`, e.message);
    return false;
  }
}

/**
 * Batch check owner for multiple entities of same type.
 * Returns map { entityId(str): ownerId(str|null) } — ids normalized to strings.
 */
export async function resolveEntityOwnersMap(type, entityIds, pool) {
  if (!entityIds || entityIds.length === 0) return {};

  const config = getEntityConfig(type);
  if (!config) throw new Error(`Entity type '${type}' not registered`);

  const { table, ownerColumn, softDelete } = config;
  const deleteFilter = softDelete ? `AND ${softDelete} IS NULL` : '';
  const placeholders = entityIds.map((_, i) => `$${i + 1}`).join(',');
  const query = `SELECT id, ${ownerColumn} AS owner_id FROM ${table} WHERE id IN (${placeholders}) ${deleteFilter}`;

  const result = await pool.query(query, entityIds);
  const map = {};
  result.rows.forEach(row => {
    map[normId(row.id)] = normId(row.owner_id);
  });
  return map;
}

/**
 * Initialize standard app entities (call this in app startup)
 * You can override/extend in app code
 */
export function initializeStandardEntities() {
  // These are assumed to exist; app calls registerEntity to override
  const standards = [
    'user', 'post', 'comment', 'review', 'rating', 'report',
    'activity', 'bookmark', 'favorite', 'inquiry', 'appointment',
    'booking', 'contact_request', 'rating', 'question', 'answer',
    'story', 'video', 'content', 'ad_campaign', 'ai_chat_session',
  ];
  // Just validate later on usage — no pre-registration
  console.log(`[entityResolver] Ready to accept registrations for: ${standards.join(', ')}`);
}
