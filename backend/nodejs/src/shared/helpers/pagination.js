/**
 * Pagination helper — parse query params + build response metadata.
 *
 * Same contract as backend/fastapi/src/shared/helpers/pagination.py:
 *   parsePaging(query)        -> { page, limit, offset }
 *   parseCursorPaging(query)  -> { cursor, limit, direction }   (cursor stays opaque)
 *   buildPageMeta(total, page, limit)  -> { page, limit, total, pages }
 *   buildCursorMeta(items, limit)      -> { cursor, limit, has_more, count }
 *   encodeItemCursor(item) / decodeCursorFilter(cursor)
 *
 * Usage (Express):
 *   const { page, limit, offset } = parsePaging(req.query);
 *   const { items, total } = await service.list(userId, limit, offset);
 *   return { items, pagination: buildPageMeta(total, page, limit) };
 */

export function parsePaging(query, { defaultLimit = 20, minLimit = 1, maxLimit = 50 } = {}) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || defaultLimit, minLimit), maxLimit);
  return { page, limit, offset: (page - 1) * limit };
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
 * Cursor pagination (for feed/timeline with created_at DESC + id for tie-breaking).
 * Usage:
 *   const { cursor, limit, direction } = parseCursorPaging(req.query);
 *   const items = await service.listAfter(userId, decodeCursorFilter(cursor), limit, direction);
 *   return { items, pagination: buildCursorMeta(items, limit) };
 */

export function parseCursorPaging(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const limit = Math.min(Math.max(parseInt(query.limit) || defaultLimit, 1), maxLimit);
  const cursor = query.cursor || null; // opaque base64url(JSON); decode with decodeCursorFilter()
  const direction = query.direction === 'forward' ? 'forward' : 'backward'; // default backward (newest first)

  return { cursor, limit, direction };
}

export function buildCursorMeta(items, limit, hasMore = null) {
  if (!items || items.length === 0) {
    return { cursor: null, limit, has_more: false, count: 0 };
  }

  // Last item becomes the next cursor.
  const nextCursor = encodeItemCursor(items[items.length - 1]);

  // If hasMore not given, assume there may be more when the page came back full.
  const more = hasMore !== null ? hasMore : items.length === limit;

  return {
    cursor: nextCursor,
    limit,
    has_more: more,
    count: items.length,
  };
}

/**
 * Encode a cursor from an item (expects { created_at, id } at minimum).
 *
 * Payload is base64url(JSON) — NOT "timestamp:id": ISO timestamps contain ':'
 * so a plain split() would corrupt both halves. JSON also preserves the id type.
 */
export function encodeItemCursor(item) {
  if (!item || item.created_at == null || item.id == null) return null;
  const timestamp = item.created_at instanceof Date
    ? item.created_at.toISOString()
    : item.created_at;
  const payload = JSON.stringify({ t: timestamp, id: item.id });
  return Buffer.from(payload).toString('base64url');
}

/**
 * Decode a cursor back to { timestamp, id } for the WHERE clause. null if invalid/tampered.
 */
export function decodeCursorFilter(cursor) {
  if (!cursor) return null;
  try {
    const data = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf-8'));
    if (!data || typeof data !== 'object' || data.t === undefined || data.id === undefined) {
      return null;
    }
    return { timestamp: data.t, id: data.id };
  } catch {
    return null;
  }
}
