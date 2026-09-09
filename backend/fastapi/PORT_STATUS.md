# FastAPI — trạng thái port (A9)

> Mục tiêu: FastAPI ngang bằng Node.js về feature + HTTP contract.
> Cập nhật: 2026-09-10.

## Đã port

| Feature | Prefix | Ghi chú so với nodejs |
|---|---|---|
| auth | `/auth` | đầy đủ (39 model asyncpg) |
| payment | `/api/payments`, `/api/webhooks` | có sẵn từ trước |
| profile | `/users` | đầy đủ: me / password / email / deactivate / public |
| i18n | `/i18n` | static JSON catalog (vi/en); language middleware → helper `resolve_request_locale` |
| notifications | `/notifications`, `/devices` | REST + `create_notification` (socket emit + FCM). FCM: `firebase-admin` **optional** (no-op nếu chưa cài/cấu hình). `build_push_payload` **generic** (nodejs nhúng chuỗi BĐS). |
| messages | `/messages` | REST + socket emit (message:new/sent/read/deleted) + `message:typing` relay |
| plans | `/plans` | config mirror nodejs. `plan_guard` là FastAPI dependency; body lỗi 403 chỉ `{error}` (nodejs kèm code/limit/current). Không auto-wire vào payment webhook (giống nodejs). |
| upload | `/upload` | **KHÁC hạ tầng**: nodejs = BullMQ worker (Redis, process riêng); FastAPI = asyncio task nền trong tiến trình (không cần Redis), Pillow thay Sharp, watermark chưa port. Contract HTTP + bảng `temp_uploads` giống hệt. |
| core/socket | mount `/socket.io` | python-socketio (ASGI). JWT auth, rooms `user:<id>` / `watching:<id>`, presence (online/offline debounce, heartbeat, watch_status), feature handler registry. **Redis adapter chưa port** (multi-instance). |
| activity, blocks, audit, reports, ratings, feedback | — | port trong Phase B (đã có notify 2 stack sau khi notifications xong) |

## Migrations

`001`–`022` — giống hệt nodejs (đã diff). `migrate.sh` chạy tuần tự.

## Dependencies mới (requirements.txt)

`python-socketio`, `python-multipart` (bắt buộc cho upload), `Pillow`, `cloudinary`.
`firebase-admin` **không** thêm — optional, chỉ cần khi bật FCM.

## Chưa làm / khác biệt còn lại

- **Chưa E2E**: môi trường bóc không có PostgreSQL, Redis, cũng không cài được deps
  (`pip` không có). Mới syntax-check (`compileall`). Cần chạy thật ở máy có hạ tầng.
- `smoke_test.py` đã cập nhật (wiring test ~48 case, mọi router mới) — nhưng cần
  `pip install -r requirements.txt` mới chạy được (thiếu deps → exit 2). Vẫn cần
  smoke test có DB thật cho business logic.
- Socket.io Redis adapter (multi-instance) chưa port.
- upload: watermark, multi-instance recover/reconcile chưa port (BullMQ-specific).
- `core/config/plans.py` còn nội dung domain (giữ khớp nodejs) — app tự thay.
