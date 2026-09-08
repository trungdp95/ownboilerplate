const store = new Map(); // url → { data, expiresAt, tags? }
let hits = 0, misses = 0;

// Dọn entries hết hạn mỗi 5 phút để tránh memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of store) {
    if (val.expiresAt < now) store.delete(key);
  }
}, 5 * 60 * 1000).unref();

/**
 * serverCache(seconds, opts) — cache response trong memory server, phục vụ từ memory khi hit.
 * opts.visibility: 'public' (default, CDN-cacheable) | 'private' (browser phải hỏi lại server mỗi lần).
 * opts.tags: string[] — optional cache tags để support purge-by-tag (ví dụ ['user:123', 'posts'])
 * Khi có mutation liên quan, gọi invalidate() để xóa entry và force re-fetch từ DB.
 * Usage:
 *   app.get('/data', serverCache(300, { visibility: 'public', tags: ['data'] }), handler);
 */
export function serverCache(ttlSeconds, { visibility = 'public', tags = [] } = {}) {
  const cacheHeader = visibility === 'private'
    ? 'private, no-cache'
    : `public, max-age=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 10}`;

  return (req, res, next) => {
    if (req.method !== 'GET') return next();

    const key = req.originalUrl;
    const hit = store.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      hits++;
      res.set('Cache-Control', cacheHeader);
      res.set('X-Cache', 'HIT');
      return res.json(hit.data);
    }

    misses++;
    const originalJson = res.json.bind(res);
    res.json = (data) => {
      if (res.statusCode < 400) {
        store.set(key, {
          data,
          expiresAt: Date.now() + ttlSeconds * 1000,
          tags: tags.length > 0 ? new Set(tags) : null,
        });
      }
      res.set('Cache-Control', cacheHeader);
      res.set('X-Cache', 'MISS');
      return originalJson(data);
    };

    next();
  };
}

/**
 * invalidate(...patterns) — xóa các cache entries có URL chứa bất kỳ pattern nào.
 * Gọi sau khi mutation (POST/PUT/DELETE) thành công.
 * Example: invalidate('listings/', 'users/') — xóa tất cả cache từ listings và users
 */
export function invalidate(...patterns) {
  for (const key of store.keys()) {
    if (patterns.some(p => key.includes(p))) {
      store.delete(key);
    }
  }
}

/**
 * invalidateByTag(...tags) — xóa cache entries theo tag
 * Dùng khi mutation động: updateUser(userId) → invalidateByTag(`user:${userId}`)
 */
export function invalidateByTag(...tags) {
  const tagSet = new Set(tags);
  for (const [key, val] of store) {
    if (val.tags && tags.some(t => val.tags.has(t))) {
      store.delete(key);
    }
  }
}

/**
 * cacheFor(seconds) — chỉ set HTTP Cache-Control header, không lưu server-side.
 * Dùng cho dữ liệu TTL dài (> 6h) không cần invalidation (ví dụ locations, master data).
 */
export function cacheFor(seconds) {
  return (_req, res, next) => {
    res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 10}`);
    next();
  };
}

/**
 * clearCache() — dọn toàn bộ cache (dùng cho testing, restart, etc.)
 */
export function clearCache() {
  store.clear();
  hits = 0;
  misses = 0;
}

/**
 * getStats() — trả về cache statistics
 */
export function getStats() {
  const hitRate = (hits + misses === 0) ? 0 : (hits / (hits + misses) * 100).toFixed(2);
  return {
    hits,
    misses,
    hitRate: `${hitRate}%`,
    entries: store.size,
    memory: `${(new Blob([JSON.stringify(Array.from(store.values()))]).size / 1024).toFixed(2)} KB`,
  };
}
