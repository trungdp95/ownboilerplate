# blocks — user block-list

Bóc gần nguyên từ `~/quetnha` (`routes/blocks.js`, `blockService.js`, `blockModel.js`,
`migrations/09_block_users.sql`). Chỉ đổi FK sang `INTEGER` cho khớp `users.id` của boilerplate.

## Endpoint (giống hệt `backend/fastapi`)

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/blocks?page=&limit=` | danh sách user mình đã chặn → `{ blocks: [{ id, full_name, avatar_url, blocked_at }], pagination }` |
| `GET` | `/blocks/check/:userId` | `{ you_blocked_them, they_blocked_you }` |
| `POST` | `/blocks/:userId` | chặn → `201 { message }` |
| `DELETE` | `/blocks/:userId` | bỏ chặn → `{ message }` |

Tất cả cần `requireAuth`. Tự chặn mình → `400`. Bỏ chặn khi chưa chặn → `404`.
`INSERT` idempotent (`ON CONFLICT DO NOTHING`).

## Tích hợp (feature khác import từ `features/blocks/index.js`)

```js
import { isBlockedEitherWay, filterBlocked } from '../blocks/index.js';
```

- `isBlockedEitherWay(aId, bId)` → `true` nếu a chặn b **hoặc** b chặn a. Fail-open khi DB lỗi.
- `filterBlocked(list, viewerId, getId?)` → loại các item thuộc user có quan hệ chặn.

Đã cắm sẵn ở boilerplate nodejs:
- `messages/services/messageService.sendMessage` — chặn gửi (throw `ForbiddenError`) trước `createMessage`.
- `notifications/services/notificationService.createNotification` — không tạo thông báo giữa 2 user có quan hệ chặn.

> `backend/fastapi` chưa port messages/notifications nên chưa có điểm cắm — helper
> `is_blocked_either_way` / `filter_blocked` đã sẵn trong `block_service.py` để dùng khi port.

## Migration

`018_create_user_blocks_table` (cả 2 stack). Không cần env.

## Trạng thái

- ✅ nodejs + fastapi cùng contract, syntax check pass
- ✅ Tích hợp messages + notifications (nodejs)
- ⏳ E2E trên PostgreSQL thật: pending (không có DB trong môi trường bóc)
