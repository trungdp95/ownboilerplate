const store = new Map(); // url → { data, expiresAt }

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
 * Khi có mutation liên quan, gọi invalidate() để xóa entry và force re-fetch từ DB.
 */
export function serverCache(ttlSeconds, { visibility = 'public' } = {}) {
  const cacheHeader = visibility === 'private'
    ? 'private, no-cache'
    : `public, max-age=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 10}`;

  return (req, res, next) => {
    if (req.method !== 'GET') return next();

    const key = req.originalUrl;
    const hit = store.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      res.set('Cache-Control', cacheHeader);
      return res.json(hit.data);
    }

    const originalJson = res.json.bind(res);
    res.json = (data) => {
      if (res.statusCode < 400) {
        store.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
      }
      res.set('Cache-Control', cacheHeader);
      return originalJson(data);
    };

    next();
  };
}

/**
 * invalidate(...patterns) — xóa các cache entries có URL chứa bất kỳ pattern nào.
 * Gọi sau khi mutation (POST/PUT/DELETE) thành công.
 */
export function invalidate(...patterns) {
  for (const key of store.keys()) {
    if (patterns.some(p => key.includes(p))) store.delete(key);
  }
}

/**
 * cacheFor(seconds) — chỉ set HTTP Cache-Control header, không lưu server-side.
 * Dùng cho dữ liệu TTL dài (> 6h) không cần invalidation.
 */
export function cacheFor(seconds) {
  return (_req, res, next) => {
    res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 10}`);
    next();
  };
}
