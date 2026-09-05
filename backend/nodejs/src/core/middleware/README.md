# Middleware

Middleware dùng chung (global) cho toàn app. Middleware mang tính đặc thù feature thì để trong `features/<feature>/` gần nơi nó được dùng.

## Auth / Role guards

Phải đặt SAU `requireAuth` (cần `req.user.id` — được set bởi `core/middleware/authMiddleware.js`).

| Middleware | Mô tả |
|---|---|
| `requireAdmin` | Chỉ cho user có `user_profiles.is_admin = TRUE`. Trả 403 `'Cần quyền Admin'`. |
| `requireAgent` | Chỉ cho user có `user_profiles.account_type ∈ {agent, owner}`. Gắn `req.accountType` cho handler dùng tiếp. Trả 403 `'Chỉ dành cho môi giới/chủ nhà'`. |
| `checkBanned` | Chặn request từ tài khoản `users.status = 'BANNED'`. An toàn khi gắn global trên `/api` — chỉ query khi đã có `req.user`. |

Ví dụ:

```js
import { requireAuth } from './authMiddleware.js';
import { requireAdmin } from './requireAdmin.js';
import { requireAgent } from './requireAgent.js';

router.get('/admin/stats', requireAuth, requireAdmin, adminController.stats);
router.post('/listings', requireAuth, requireAgent, listingController.create);
```

Dependencies trên `user_profiles` / `users` được kiểm tra qua `pool` từ `core/database/connection.js`:
- `user_profiles.is_admin` — thêm trong migration `010_create_device_tokens_table.sql` (`ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE`).
- `user_profiles.account_type` — có sẵn trong migration 002.
- `users.status` — có sẵn trong migration 001 (`'ACTIVE'` default).

## Caching

`cache.js` — 3 helper dùng chung:

- `serverCache(ttlSeconds, { visibility })` — cache response GET trong memory server (Map). Khi hit, trả thẳng từ memory. `visibility: 'public'` (default, CDN-cacheable) hoặc `'private'` (`Cache-Control: private, no-cache`).
- `invalidate(...patterns)` — xóa các cache entry có URL chứa pattern. Gọi sau mutation (POST/PUT/DELETE) liên quan.
- `cacheFor(seconds)` — chỉ set HTTP `Cache-Control` header, không lưu server-side (dùng cho dữ liệu TTL dài không cần invalidation).

Ví dụ:

```js
import { serverCache, invalidate } from './cache.js';

router.get('/listings', serverCache(60), listingController.list);
router.post('/listings', listingController.create); // sau đó: invalidate('/listings')
```

## Not extracted

- `planGuard` — đã bóc xong, nằm ở `features/plans/middleware/planGuard.js` (feature-specific middleware, không để trong `core/`).
- `clickLimiter` (nguồn: `E:\MVP\QuetNha\middleware\clickLimiter.js`) — rate-limit 1 click/campaign/user/10p, đặc thù quảng cáo. Nên đặt trong feature ads/click khi bóc.
- `pageViewTracker` — tracking view, phụ thuộc model track riêng. Đặt trong feature tracking khi bóc.
