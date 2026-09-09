# audit — RBAC + audit log (A4)

## RBAC — `core/middleware/rbac.js`

`requireRole(...roles)` — gate theo claim `role` trong JWT (users.role), so sánh
không phân biệt hoa/thường. Đặt **sau** `requireAuth`.

```js
import { requireRole } from '../../../core/middleware/rbac.js';
router.get('/x', requireAuth, requireRole('ADMIN'), handler);
router.post('/y', requireAuth, requireRole('ADMIN', 'MODERATOR'), handler);
```

`core/middleware/requireAdmin.js` giữ lại cho tương thích ngược: cho qua nếu
`role === 'ADMIN'` **hoặc** `user_profiles.is_admin = TRUE`. Feature mới nên dùng `requireRole`.

FastAPI: `core/middleware/rbac.py` — `require_role("ADMIN")` dùng làm `Depends(...)`.

## Audit log — feature `audit`

Bảng `system_events(actor_id, action, entity_type, entity_id, meta jsonb, ip, created_at)`
(migration `019`, cả 2 stack). Ghi "ai làm gì với entity nào" cho admin moderation.

### Ghi log — `logEvent` (fire-and-forget, không throw)

```js
import { logEvent } from '../audit/index.js';
logEvent(req.user.id, 'report.resolve', {
  entityType: 'report', entityId: id, meta: { resolution: 'dismiss' }, ip: req.ip,
});
```

FastAPI: `from features.audit.services import audit_service` →
`await audit_service.log_event(actor_id, "report.resolve", db, entity_type=..., entity_id=..., meta=..., ip=...)`
(fastapi cần truyền `db` vì không có global pool).

Quy ước `action`: `"<domain>.<verb>"` — `block.create`, `user.ban`, `report.resolve`, `verification.approve`...

### Đọc log

`GET /audit?actor_id=&action=&entity_type=&entity_id=&page=&limit=` — **ADMIN only**
→ `{ events: [{ id, actor_id, actor_email, actor_name, action, entity_type, entity_id, meta, ip, created_at }], pagination }`

### Đã cắm sẵn

- `blocks` controller (nodejs + fastapi): `block.create` / `block.delete`.
- Dùng bởi (khi bóc): B4 reports, B10 verification, C9 admin (ban user).

## Trạng thái

- ✅ nodejs + fastapi cùng contract, syntax check pass
- ⏳ E2E trên PostgreSQL thật: pending (không có DB trong môi trường bóc)
