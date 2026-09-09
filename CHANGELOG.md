# Changelog

## 2026-09-10 — FastAPI đóng gap (A9) + smoke test

- **Migrations 010–022** copy sang FastAPI (byte-identical với Node.js).
- **Port sang FastAPI** (cùng HTTP contract Node.js): `profile`, `i18n`,
  `notifications` + `devices`, `messages`, `plans`, `upload`, `core/socket`
  (python-socketio, mount `/socket.io`).
  - Notify của `reports` / `ratings` giờ chạy trên cả 2 stack.
  - Khác biệt cố ý: `upload` dùng asyncio task thay BullMQ (không cần Redis),
    Pillow thay Sharp; FCM (`firebase-admin`) optional; socket Redis adapter
    chưa port; `plan_guard` body lỗi 403 chỉ `{error}`. Chi tiết: `backend/fastapi/PORT_STATUS.md`.
- **`backend/fastapi/smoke_test.py`** viết lại: wiring test ~48 case cho mọi
  router (không cần DB; thiếu deps → exit 2).
- Deps mới: `python-socketio`, `python-multipart`, `Pillow`, `cloudinary`.

## 2026-09-09 — Bóc luồng generic Phase A/B

- **A4** — RBAC (`requireRole` / `require_role` theo JWT `role`) + audit log
  (`system_events`, `logEvent`, `GET /audit`, ADMIN-only). Node.js + FastAPI.
- **B1 `activity`** (mig 017) — polymorphic interaction tracking, `trackActivity()`,
  trending / stats / history.
- **B2 `blocks`** (mig 018) — user block-list; cắm vào `messages` (chặn gửi) +
  `notifications` (chặn tạo).
- **B3 `feedback`** (mig 022) — góp ý app (suggestion/bug/feature) + admin review.
- **B4 `reports`** (mig 020) — abuse report + moderation queue, polymorphic
  `entity_type`/`entity_id`, notify reporter khi resolve/dismiss.
- **B6 `ratings`** (mig 021) — 1–5★ polymorphic (gộp reviews + agent_ratings),
  upsert, endpoint summary.
- **B5 `comments`** — bỏ theo yêu cầu.
- Tất cả: Node.js + FastAPI cùng contract; `core/config/*` cho enum; A4 audit đã cắm.

## Trước đó

- **A1–A3** — pagination / entity-resolver / cache helper (2 stack, verified Postgres 16).
- **A9 phần 1** — FastAPI auth models (39 hàm asyncpg).
- Phase 0 — auth, payment, notifications, plans, upload, messages, i18n, profile (Node.js).

> ⚠️ Toàn bộ phần 2026-09-09/10 mới **syntax-check**, chưa E2E trên DB/Redis thật
> (môi trường bóc không có hạ tầng lẫn package manager).
