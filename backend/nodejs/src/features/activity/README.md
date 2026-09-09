# activity — polymorphic interaction tracking

Bóc từ `~/quetnha/routes/interactions.js` (bảng `interactions`). Generic hoá:
`target_type/target_id` → `entity_type/entity_id`, bỏ action `inquiry`.

## Luồng

Ghi 1 dòng vào `activity_events` mỗi khi user tương tác với 1 entity bất kỳ
(view / like / save / share / click). Dùng cho: trending, recommendations,
admin analytics.

## Endpoint (giống hệt bên `backend/fastapi`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/activity` | optional | ghi event `{ entity_type, entity_id, action }` → `201 { message }` |
| `GET` | `/activity/stats/:entityType/:entityId` | public | `{ entity_type, entity_id, stats: { view, like, save, share, click } }` |
| `GET` | `/activity/trending?entity_type=&period_hours=&limit=` | public | `{ entity_type, period_hours, trending: [{ entity_id, total, views, likes, saves, shares, unique_users }] }` |
| `GET` | `/activity/history?entity_type=&action=&page=&limit=` | required | `{ history: [...], pagination }` — hoạt động của chính user |

`period_hours` 1–720 (mặc định 24) · `limit` trending 1–50 (mặc định 10).

## Feature khác gọi thế nào

```js
import { trackActivity } from '../activity/index.js';
// fire-and-forget, không throw, tự bỏ qua nếu entity_type/action không hợp lệ
await trackActivity(userId, 'post', postId, 'view');
```

## Điểm chỉnh khi bóc sang app

- `src/core/config/activity.js` — thêm `entity_type` / `action` riêng của app vào
  `ACTIVITY_ENTITIES` / `ACTIVITY_ACTIONS`.
- `entity_id` lưu dạng `TEXT` → nhận cả id `INTEGER` lẫn `UUID`.

## Env

Không có. Chỉ cần `activity_events` (migration `017`).

## Trạng thái

- ✅ nodejs + fastapi cùng contract, syntax check pass
- ⏳ E2E trên PostgreSQL thật: pending (không có DB trong môi trường bóc)
