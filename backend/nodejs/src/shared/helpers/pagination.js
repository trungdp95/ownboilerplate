/**
 * Pagination helper — parse query params + build response metadata
 * Usage in controller:
 *   const { page, limit, offset } = parsePaging(req.query);
 *   const data = await service.list(userId, limit, offset);
 *   return { items: data, pagination: buildPageMeta(total, page, limit) };
 */

export function parsePaging(query, defaultLimit = 20, minLimit = 1, maxLimit = 50) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || defaultLimit, minLimit), maxLimit);
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

export function buildPageMeta(total, page, limit) {
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit) || 1,
  };
}

/**
 * Cursor pagination (for feed/timeline with created_at DESC + id for tie-breaking)
 * Usage:
 *   const { cursor, limit, direction } = parseCursorPaging(req.query);
 *   const items = await service.listAfter(userId, cursor, limit, direction);
 *   return { items, pagination: buildCursorMeta(items, cursor, limit) };
 */

export function parseCursorPaging(query, defaultLimit = 20, maxLimit = 100) {
  const limit = Math.min(Math.max(parseInt(query.limit) || defaultLimit, 1), maxLimit);
  const cursor = query.cursor || null; // base64(createdAt:id)
  const direction = query.direction === 'forward' ? 'forward' : 'backward'; // default backward (newest first)

  return { cursor, limit, direction };
}

export function buildCursorMeta(items, cursor, limit, hasMore = null) {
  if (!items || items.length === 0) {
    return { cursor: null, limit, has_more: false, count: 0 };
  }

  // Last item becomes next cursor
  const lastItem = items[items.length - 1];
  const nextCursor = encodeItemCursor(lastItem);

  // If has_more not explicitly set, assume true if count == limit (may have more)
  const more = hasMore !== null ? hasMore : items.length === limit;

  return {
    cursor: nextCursor,
    limit,
    has_more: more,
    count: items.length,
  };
}

/**
 * Encode cursor from item (expects { created_at, id } at minimum)
 */
export function encodeItemCursor(item) {
  if (!item || !item.created_at || !item.id) return null;
  const timestamp = item.created_at instanceof Date
    ? item.created_at.toISOString()
    : item.created_at;
  return Buffer.from(`${timestamp}:${item.id}`).toString('base64');
}

/**
 * Decode cursor back to filter params for WHERE clause
 */
export function decodeCursorFilter(cursor) {
  if (!cursor) return null;
  try {
    const decoded = Buffer.from(cursor, 'base64').toString('utf-8');
    const [timestamp, id] = decoded.split(':');
    return { timestamp, id };
  } catch (e) {
    return null;
  }
}
