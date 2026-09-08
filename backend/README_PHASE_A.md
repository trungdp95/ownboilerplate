# Phase A — Infrastructure (nodejs + fastapi)

Base layer cho mọi luồng Phase B–C.

## A1 — Pagination Helper

**Files:**
- `backend/nodejs/src/shared/helpers/pagination.js`
- `backend/fastapi/src/shared/helpers/pagination.py`

**Functions:**

### Offset pagination
```javascript
// nodejs
const { page, limit, offset } = parsePaging(req.query, 20, 1, 50);
const data = await service.listItems(limit, offset);
return res.json({
  items: data,
  pagination: buildPageMeta(total, page, limit),
});
```

```python
# fastapi
from shared.helpers.pagination import parse_paging, build_page_meta

page, limit, offset = parse_paging(page, limit, default_limit=20)
items = await service.list_items(limit, offset)
return {
    'items': items,
    'pagination': build_page_meta(total, page, limit),
}
```

### Cursor pagination (feed/timeline)
```javascript
// nodejs — dùng created_at DESC + id để tie-break
const { cursor, limit, direction } = parseCursorPaging(req.query);
// SQL: WHERE (created_at, id) < (cursor_ts, cursor_id) ORDER BY created_at DESC
```

**Usage tips:**
- Default limit = 20; min = 1; max = 50
- Cursor encoding: base64(`createdAt:id`)
- Built-in XSS/injection safe (no raw user input in SQL)

**See also:** `GENERIC_EXTRACTION_PLAN.md § A1`

---

## A2 — Entity Resolver

**Files:**
- `backend/nodejs/src/shared/helpers/entityResolver.js`
- `backend/fastapi/src/shared/helpers/entity_resolver.py`

Support **polymorphic entities**: instead of `property_id`, `post_id`, `comment_id` …
→ generic `entity_type` + `entity_id` + owner lookup.

**Setup:**
```javascript
// Somewhere in app startup (e.g., index.js)
import { registerEntity } from './shared/helpers/entityResolver.js';

registerEntity('post', { table: 'posts', ownerColumn: 'author_id' });
registerEntity('comment', { table: 'comments', ownerColumn: 'user_id' });
registerEntity('story', { table: 'stories', ownerColumn: 'user_id' });
// ...
```

**Usage in service/controller:**
```javascript
// Check if user owns entity
const canModify = await canUserModifyEntity(userId, 'comment', commentId, pool);
if (!canModify) throw new ForbiddenError('Cannot modify');

// Resolve owner for notification
const ownerId = await resolveEntityOwner('post', postId, pool);
await notificationService.notify(ownerId, `New comment on your post`);

// Batch ownership check
const ownerMap = await resolveEntityOwnersMap('post', [id1, id2, id3], pool);
```

**Key functions:**
- `registerEntity(type, config)` — call once at startup
- `resolveEntityOwner(type, entityId, db)` — get owner_id
- `canUserModifyEntity(userId, type, entityId, db)` — owner check
- `resolveEntityOwnersMap(type, ids[], db)` — batch lookup

**Pattern:** Use for `comments`, `reports`, `ratings`, `favorites`, etc.

**See also:** `GENERIC_EXTRACTION_PLAN.md § A2`

---

## A3 — Cache Middleware

**Files:**
- `backend/nodejs/src/core/middleware/cache.js` (updated)
- `backend/fastapi/src/core/middleware/cache.py`

In-memory TTL cache + tag-based invalidation.

### nodejs
```javascript
import { serverCache, invalidate, cacheFor } from './core/middleware/cache.js';

// Route-level caching
app.get('/locations', serverCache(7 * 24 * 3600), locationsController);  // 7 days, public

// Tag-based caching
app.get('/user/:id/posts', serverCache(300, { visibility: 'private', tags: [`user:${id}`] }), ...);

// Invalidate by pattern (after mutation)
app.post('/user/:id', async (req, res, next) => {
  await updateUser(id, req.body);
  invalidate(`/user/${id}`);  // Clear user routes
  res.json({ message: 'Updated' });
});

// Invalidate by tag
invalidateByTag(`user:${userId}`);  // After user update

// HTTP-header-only cache (for static data, no server-side TTL)
app.get('/admin/config', cacheFor(24 * 3600), ...);

// Debug
import { getStats } from './core/middleware/cache.js';
console.log(getStats());
// { hits: 1000, misses: 150, hitRate: '86.96%', entries: 23, memory: '...KB' }
```

### fastapi
```python
from core.middleware.cache import (
    get_cache_store, cache_response, 
    invalidate_cache, invalidate_cache_by_tag, 
    cache_for_headers, get_cache_stats
)

# Dependency for per-route caching
@router.get('/locations')
async def get_locations():
    # Set cache headers
    return {
        'locations': [...],
        'headers': cache_for_headers(7 * 24 * 3600),
    }

# Or wrap handler
async def _get_locations_impl() -> Dict:
    return {'locations': [...]}

@router.get('/locations')
async def get_locations(request: Request):
    return await cache_response(request, _get_locations_impl, ttl_seconds=7*24*3600)

# After mutation
@router.post('/user/{user_id}')
async def update_user(user_id: str, ...):
    await user_service.update(user_id, ...)
    invalidate_cache(f'/user/{user_id}')  # Pattern-based
    return {'message': 'Updated'}

# Tag-based
invalidate_cache_by_tag(f'user:{user_id}')

# Stats
print(get_cache_stats())
# {'hits': 1000, 'misses': 150, 'hit_rate': '86.96%', 'entries': 23}
```

**Key settings:**
- `visibility = 'public'` (default) — `max-age=TTL, stale-while-revalidate=TTL*10`
- `visibility = 'private'` — `no-cache` (browser must revalidate each time)
- `tags` — for precise invalidation (e.g., `['user:123', 'posts']`)
- Cleanup: expired entries dọn mỗi 5 phút tự động

**Use cases:**
- Master data (locations, settings) — long TTL, `cacheFor()`
- User-specific data (profile, feed) — short TTL, `private`, tag-based invalidation
- Lists (paginated results) — medium TTL (5–10 min)

**See also:** `GENERIC_EXTRACTION_PLAN.md § A3`

---

## Checklist — Phase A DoD

- [ ] Both stacks (nodejs + fastapi) have A1–A3 with **identical behavior**
- [ ] `npm test` / `pytest` pass for helpers
- [ ] Feature code updated to **use** `parsePaging` instead of hand-rolling `page/limit/offset`
- [ ] Entity registry initialized at app startup (feature code calls `registerEntity` for each entity)
- [ ] Cache middleware integrated + stats endpoint working (`/health/cache` or `/admin/cache-stats`)
- [ ] README at `backend/README_PHASE_A.md` ← this file (up-to-date with your changes)
- [ ] Next Phase B can depend on A1–A3 without issues

---

## Next: Phase A9 (FastAPI models) + Phase A4–A5 (BE infrastructure) + Phase A6–A8 (FE layer)

See `GENERIC_EXTRACTION_PLAN.md` for full roadmap.
