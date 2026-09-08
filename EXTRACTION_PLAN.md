# Kế hoạch bóc luồng từ dự án gốc → Boilerplate

> Dự án gốc: `~/frontendMVP` (Next.js, feature-based) + `~/backend` (Express, "HomeMatch/QuẹtNhà").
> Đích: `boilerplate/{backend/nodejs, backend/fastapi, frontend, frontend_flutter}`.
> Mọi luồng bóc sang **phải tổng quát hoá** — cắt phần dính domain bất động sản (property, agent, swipe…).
> Quy tắc kiến trúc: xem `ARCHITECTURE.md`.

---

## 0. Hiện trạng (2026-08-28)

| Luồng | nodejs (Express) | fastapi | frontend (Next) | flutter |
|---|:-:|:-:|:-:|:-:|
| **auth** (login/register/verify/forgot/reset/refresh/google) | ✅ | ⚠️ models còn `NotImplementedError` | ✅ 3-layer đầy đủ | ? |
| **payment** (SePay bank transfer + webhook) | ✅ | ✅ (models = README stub) | ⚠️ chỉ hook + service, **chưa có UI** | ? |
| **notifications** (FCM push + socket real-time + devices) | ✅ | ❌ | ✅ REST + socket + FCM + UI | ? |
| **plans** (subscription + quota guard policy-as-data) | ✅ | ❌ | ❌ | ? |
| **upload** (BullMQ + Sharp + Cloudinary, async) | ✅ | ❌ | ❌ | ? |
| **core/socket** (JWT handshake, room `user:{id}`, presence) | ✅ | ❌ | ❌ | ? |
| Routing thật (ngoài `/playground`) | — | — | ❌ chỉ có `/` + `/playground` | ? |

Migrations: nodejs `001–013`, fastapi `001–009`. `users.id` = `UUID` ở **cả nodejs và fastapi** (đồng bộ xong 2026-08-28) — mọi `user_id`/`actor_id`/`created_by` FK khi bóc bảng mới phải dùng `UUID`. `migrate.sh` đã có ở cả hai stack. Cây FastAPI canonical là `boilerplate/backend/fastapi`; bản trùng cũ `boilerplate/fastapi` đã xoá ngày 2026-09-05.

---

## Phase 0 — Đóng gap, đạt "chạy được" (ưu tiên cao nhất)

Mục tiêu: cả 3 stack cùng feature set, frontend thoát khỏi trạng thái playground-only.

### 0.1 — FastAPI: implement auth models bằng asyncpg
- **Việc**: thay toàn bộ `raise NotImplementedError` trong
  `fastapi/src/features/auth/models/{auth_model,refresh_token_model,login_log_model,access_token_model}.py`
  bằng query asyncpg thật (SQL đã gợi ý sẵn trong comment, contract khớp migrations 001–007).
- **Tham chiếu**: `backend/nodejs/src/features/auth/models/*.js` (cùng contract, chỉ khác cú pháp `$1` giống nhau).
- **Dọn rác**: xoá `fastapi/src/features/auth/models/{user_model,shop_model,token_model}.py` — đây là file SQLAlchemy lẫn từ dự án khác (`app/` TrueCart), không thuộc boilerplate này.
- **DoD**: `smoke_test.py` chạy full luồng register → verify → login → refresh → logout với Postgres thật.

### 0.2 — FastAPI: port `notifications`, `plans`, `upload`, `core/socket` từ nodejs
Bản nodejs là bản tham chiếu (đã bóc + tổng quát hoá xong). Port sang Python:

| Từ (nodejs) | Sang (fastapi) | Ghi chú port |
|---|---|---|
| `core/socket/{server,presence,index}.js` | `core/socket/` | `python-socketio` ASGI, mount vào `main.py`; room `user:{id}` sau JWT handshake |
| `features/notifications/**` | `features/notifications/**` | `fcmService` → `firebase-admin` (Python); `notificationService.createNotification` giữ nguyên chữ ký |
| `features/plans/**` + `core/config/plans.js` | `features/plans/**` + `core/config/plans.py` | `planGuard` middleware → FastAPI `Depends(plan_guard("listing","both"))`; `usageService` bảng `plan_usage` |
| `features/upload/**` | `features/upload/**` | BullMQ → `arq` hoặc `celery` + Redis; Sharp → `Pillow`; giữ pattern `temp_ids` + `registerAttachHandler` |
| migrations `010–013` | copy sang `fastapi/database/migrations/` | đổi `user_id INTEGER` → `UUID`; đổi `SELECT '... done'` cho hợp |

- **DoD**: `fastapi` mount đủ router `/devices`, `/notifications`, `/plans`, `/upload`; `migrate.sh` chạy tới `013`.

### 0.3 — Frontend: routing thật + wire payment UI
- **Routing**: tạo route thật trong `frontend/src/app/` (chỉ import từ `features/`):
  `(auth)/login`, `(auth)/register`, `(auth)/forgot-password`, `(auth)/reset-password`,
  `auth/verify-email`, `auth/google-callback`, `nang-cap` (wallet/plans), `thong-bao` (notifications).
  `/playground` giữ lại làm trang demo component.
- **Payment UI**: bóc `~/frontendMVP/features/wallet/**` → `frontend/src/features/payment/` (hoặc `features/wallet/`):
  UI chọn gói + số ngày, dialog QR VietQR, poll trạng thái `ref_code`, lịch sử giao dịch.
  Tách 3-layer: `hooks/useWallet.ts` (logic) + `components/ui/*` (dumb) + `components/*` (container).
- **Env**: thêm `frontend/.env.example` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, FCM config).
- **DoD**: đăng nhập thật qua UI (không phải playground), nạp ví hiện QR, poll ra trạng thái.

### 0.4 — Chốt kiểu `users.id` → ✅ DONE (2026-08-28)
- Quyết định: **UUID mọi nơi** (`gen_random_uuid()`, cần `pgcrypto`).
- nodejs migrations `001–007` + `010–013` + `012` đã đổi `INTEGER`→`UUID` cho mọi FK user; `plans/README` đã cập nhật; `database/migrate.sh` đã thêm cho nodejs.
- fastapi đã UUID từ trước.
- Ghi ở `ARCHITECTURE.md § 1.6`.

---

## Phase 1 — Account & hạ tầng client

### 1.1 — `profile` / account management
**Trạng thái: ✅ backend Node.js DONE (2026-09-06); frontend pending**

- **Nguồn BE**: `~/backend/{routes,controllers,services,models}` → `users*`, `userService.js`, `userModel.js`, `userStatusModel.js`.
- **Nguồn FE**: `~/frontendMVP/features/agent-profile/**` + `app/ho-so/**`.
- **Bóc**: xem/sửa profile (`full_name`, `avatar_url`, `bio`, `phone`, `province_code`), đổi mật khẩu, đổi email (re-verify), xoá/vô hiệu hoá tài khoản (soft delete), xem tài khoản công khai theo `slug`.
- **Tổng quát hoá**: bỏ `reputation_score`, `account_type=agent`, `agency` — để lại field cơ bản + chỗ `extra JSONB` cho app mở rộng.
- **Bảng**: dùng lại `user_profiles`; thêm migration nếu cần cột `deleted_at` cho `users` (đã có).

### 1.2 — `notifications` frontend
**Trạng thái: ✅ DONE (2026-09-05)**

- **Nguồn**: `~/frontendMVP/features/notifications/**` (đã feature-based sẵn: `components/`, `hooks/`, `api/`).
- **Bóc**: `NotificationSheet/Panel/List/Item/FilterBar/EmptyState`, `useNotifications`, `useUnreadCount`, `useFcmRegistration`, `useFcmForegroundListener`.
- **Tổng quát hoá**: `PUSH_PAYLOAD_MAP` / render theo `type` → nhận map qua config `core/config`, không hard-code type BĐS.
- **Chuẩn 3-layer**: `api/notificationsApi.ts` giữ nguyên vai trò `actions.ts`; tách logic khỏi component (`hooks/` đã có).
- **Realtime**: hook socket dùng client `core/api/socket.ts` (bóc từ nguồn), lắng nghe `notification:new`.
- **Đã tổng quát hóa**: type/category/redirect nằm trong `features/notifications/config.ts`; FCM là optional và không hard-code Firebase project vào service worker.

### 1.3 — `upload` frontend
- **Nguồn**: `~/frontendMVP/features/post-property/**` (phần chọn ảnh) + `features/image-viewer/**`.
- **Bóc**: `useImageUpload` (chọn file → `POST /upload/images` → nhận `temp_ids` → poll status → `POST /upload/attach`), `ImagePickerUI` (dumb, preview + progress + xoá), optimistic preview.
- **Shared**: `ImageGallery` đã có trong `shared/components/` — dùng lại để xem ảnh.

---

## Phase 2 — Pattern tái sử dụng (generic, không domain)

Đây là phần giá trị nhất của boilerplate: các luồng lặp lại ở mọi app.

### 2.1 — List + Filter + Pagination (generic)
- **Nguồn**: `~/backend` → `searchService.js`, `savedSearchService.js`, `propertyModel.js` (phần query builder, cursor/offset paging).
  `~/frontendMVP/features/{search,property-listing,saved-search}/**`.
- **Bóc BE**: helper `shared/helpers/pagination` (offset + cursor), `buildFilterQuery(schema, params)` — nhận whitelist field + operator, sinh `WHERE`/`ORDER BY` an toàn (chống SQL injection).
- **Bóc FE**: `shared/hooks/useListQuery` (URL state ↔ filter, page), `shared/components/{Pagination, FilterBar, SortSelect, EmptyState, ResultSkeleton}` (dumb).
- **Feature mẫu**: `features/saved-search` (lưu bộ lọc + đặt tên + chạy lại) làm ví dụ dùng pattern.
- **Tổng quát hoá**: bỏ `SearchFilters` kiểu BĐS (giá/diện tích/loại nhà) → filter schema truyền vào.

### 2.2 — `favorites` / bookmarks (polymorphic)
- **Nguồn**: `~/frontendMVP/features/favorites/**`; BE `~/backend` (chưa có riêng — dựng mới theo pattern).
- **Bảng mới**: `favorites(user_id UUID, entity_type VARCHAR, entity_id VARCHAR, created_at)` UNIQUE `(user_id, entity_type, entity_id)`.
- **BE**: `toggleFavorite`, `listFavorites(entity_type, paging)`, `isFavorited(ids[])` (batch).
- **FE**: `shared/components/FavoriteButton` (dumb, nhận `active` + `onToggle`) + `features/favorites/hooks/useFavorite` (optimistic toggle + rollback).

### 2.3 — `comments` (threaded, polymorphic)
- **Nguồn**: `~/backend` → `commentModel.js`, `commentService.js`, `routes/comments.js`; `~/frontendMVP/features/comments/**`.
- **Bảng mới**: `comments(id, entity_type, entity_id, user_id, parent_id, body, created_at, updated_at, deleted_at)`.
- **BE**: CRUD + phân trang theo `entity`, 1 cấp reply (hoặc n-cấp qua `parent_id`), soft delete giữ "đã xoá".
- **FE**: `CommentThread` / `CommentItem` / `CommentComposer` (dumb) + `useComments` (optimistic add).
- **Tổng quát hoá**: bỏ `@mention` gắn user BĐS; hashtag tách riêng (không bóc).

### 2.4 — `reviews` / ratings (polymorphic)
- **Nguồn**: `~/backend` → `reviewModel.js`, `reviewService.js`, `agent_ratings.js`.
- **Bảng mới**: `reviews(id, entity_type, entity_id, user_id, rating SMALLINT, body, created_at)` UNIQUE `(user_id, entity_type, entity_id)` + view/materialized `entity_rating_summary(avg, count)`.
- **FE**: `StarRating` (dumb, đọc + nhập) vào `shared/components/`; `features/reviews/hooks/useReviews`.

### 2.5 — `reports` / moderation (polymorphic flagging)
- **Nguồn**: `~/backend` → `reportModel.js`, `reportService.js`, `routes/reports.js`, `feedback.js`, `save-feedback` FE.
- **Bảng mới**: `reports(id, entity_type, entity_id, reporter_id, reason, note, status, resolved_by, resolved_at, created_at)`.
- **BE**: tạo report, list cho admin, `resolve/dismiss`. Gộp luôn `feedback` (report không gắn entity).
- **FE**: `ReportDialog` (dumb, chọn lý do + note) — dùng `ConfirmDialog`/`InfoDialog` đã có.

---

## Phase 3 — Realtime & scheduling

### 3.1 — `messages` / chat 1-1
- **Nguồn**: `~/backend` → `conversationService.js`, `messageService.js`, `messageModel.js`, `routes/messages/`; `~/frontendMVP/features/messages/**`.
- **Bảng mới**: `conversations(id, created_at)`, `conversation_participants(conversation_id, user_id, last_read_at)`, `messages(id, conversation_id, sender_id, body, attachments JSONB, created_at)`.
- **BE**: mở/khôi phục hội thoại 1-1, gửi tin (REST + socket emit `message:new` tới room), đánh dấu đã đọc, list hội thoại + unread.
- **Socket**: tái dùng `core/socket`; sự kiện `messages:enter/leave` đã có ở feature notifications (bỏ FCM khi đang mở tab).
- **FE**: `ConversationList`, `MessageThread`, `MessageComposer`, `MessageBubble` (dumb) + `useConversation`, `useMessages` (optimistic send + trạng thái gửi).
- **Tổng quát hoá**: bỏ "gửi kèm property card"; attachment để generic JSONB.

### 3.2 — `appointments` / scheduling
- **Nguồn**: `~/backend` → `appointmentService.js`, `appointmentModel.js`, `routes/appointments/` (có **conflict detection**); `~/frontendMVP/features/appointments/**`.
- **Bảng mới**: `appointments(id, host_id, guest_id, entity_type, entity_id, start_at, end_at, status, note, created_at)`.
- **BE**: tạo lịch + phát hiện trùng khung giờ của host, xác nhận/từ chối/huỷ, list theo ngày/tuần.
- **FE**: `AppointmentCard`, `AppointmentsPanel` (đã có ở nguồn), `TimeSlotPicker` (dumb) + `useAppointments`.

---

## Phase 4 — Admin & xác minh

### 4.1 — Admin dashboard scaffold + RBAC
- **Nguồn**: `~/backend` → `routes/admin/`, `controllers/admin/`, `adminService.js`, `adminModel.js`; middleware `requireAdmin` (nodejs boilerplate **đã có**), `requireAgent`.
- **Bóc**: layout admin (list + bảng + filter dùng pattern 2.1), guard route theo `role`/`is_admin`, action log (`eventLogModel.js` / `system_events`).
- **FE**: `~/frontendMVP` không có admin → dựng mới hoặc bóc từ `~/app/newui` (shadcn admin) nếu hợp.

### 4.2 — `kyc` / verification
- **Nguồn**: `~/backend` → `kycModel.js`, `kycService.js`, `routes/kyc.js`.
- **Bóc**: nộp giấy tờ (dùng feature `upload` với `defer=true`), admin duyệt/từ chối, trạng thái `is_verified`.
- **Tổng quát hoá**: đổi tên thành `verification`, field giấy tờ để config.

---

## Không bóc (giữ ở dự án gốc — quá dính domain)

`swipe/matching`, `property-*`, `agencies`, `broker_demands`, `du-an` (projects BĐS),
`virtual_tours` (360°), `recommendations` / `feed distribution` / `geo feed`,
`locations` (dữ liệu hành chính VN — có thể tách thành package data riêng),
`ai_chat` (advisor BĐS), `games`, `welcome-card`, `ticker`, `seo`/`sitemap` (đặc thù listing).

> Nếu cần: bóc **cơ chế** (vd generic `CardStack<TItem>` cho swipe, `SearchableSelect` cho location cascade) chứ không bóc feature.

---

## Checklist "Definition of Done" cho mỗi luồng bóc

- [ ] BE: `nodejs` + `fastapi` cùng contract (path, request/response, status code)
- [ ] BE: migration đánh số tiếp theo, chạy được qua `database/migrate.sh`, `user_id` đúng kiểu đã chốt
- [ ] BE: model = DB ops thuần, service = business logic, controller = HTTP, route = URL + guard (SRP)
- [ ] BE: lỗi qua `shared/helpers/errors` + error handler tập trung
- [ ] FE: tách 3-layer — `hooks/` (logic) / `components/ui/` (dumb) / `components/` (container)
- [ ] FE: component dùng chung đẩy lên `shared/components/` trước khi ghép (không import ngược từ `features/`)
- [ ] FE: optimistic update + rollback cho mọi hành động ghi
- [ ] FE: route trong `app/` chỉ import từ `features/`, không chứa logic
- [ ] Đã cắt hết phụ thuộc domain BĐS (grep `property|agent|swipe|BĐS` trong code bóc = 0)
- [ ] `README.md` của feature: luồng hoạt động + endpoint + env + "điểm chỉnh khi bóc" + cách dùng từ feature khác
- [ ] Cập nhật bảng hiện trạng ở `EXTRACTION_PLAN.md § 0` + `ARCHITECTURE.md` nếu thêm quy ước
- [ ] `frontend_flutter`: cập nhật hoặc ghi "pending" rõ ràng

---

## Thứ tự đề xuất

```
Phase 0  (0.1 → 0.2 → 0.3 → 0.4)   ← làm trước, unblock mọi thứ
Phase 1  (1.1, 1.2, 1.3 song song được)
Phase 2  (2.1 trước — các phần sau phụ thuộc pattern paging/filter)
Phase 3  (3.1 → 3.2)
Phase 4  (4.1 → 4.2)
```
