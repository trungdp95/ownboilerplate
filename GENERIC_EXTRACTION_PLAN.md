# Kế hoạch bóc luồng GENERIC từ QuẹtNhà → Boilerplate

> Khảo sát lại 2026-09-08. Bổ sung cho `EXTRACTION_PLAN.md` (bản cũ tập trung Phase 0–4);
> bản này **quét toàn bộ ~50 nhóm route backend + ~30 feature frontend**, phân loại theo
> khả năng generic hoá và chỉ liệt kê việc cho **các luồng generic được** (bỏ phần đặc thù BĐS).

---

## Context

- **`~/quet-nha` là ngõ cụt**: chỉ là landing page tĩnh do v0.app sinh ra — không backend, không API,
  không DB, không auth. Mọi commit cũ (scrape, admin, nạp ví…) đã bị reset. **Không có gì để bóc.**
- **Nguồn thật của QuẹtNhà/HomeMatch**:
  - `~/backend` — Express + PostgreSQL (`pg` thuần, không ORM) + Socket.io + FCM. ~50 nhóm route.
  - `~/frontendMVP` — Next.js App Router, feature-based, đã migrate TanStack Query.
    (Lưu ý: cấu trúc `features/` ở gốc, **không có `src/`**; boilerplate dùng `src/`.)
- **Đã bóc xong** (xem `NODEJS_STATUS.md`): auth, profile/users, messages, notifications, devices/FCM,
  upload async, payment/wallet (BE), plans, i18n, core/socket. FastAPI mới có auth (models = stub) + payment.
  Frontend chắc auth + notifications; payment mới có hook+service (chưa UI); còn lại playground-only.
- **Mục tiêu bản kế hoạch này**: xác định các luồng **còn lại** mà lõi là generic, tách phần vỏ BĐS,
  và ra danh sách đầu việc chi tiết để bóc sang cả 4 stack (`backend/nodejs`, `backend/fastapi`,
  `frontend`, `frontend_flutter`).
- **Nguyên tắc kiến trúc**: giữ nguyên `ARCHITECTURE.md` — BE: SRP + feature-based + MVC 3 layer;
  FE: 3-layer hooks / components/ui (dumb) / components (container), shared-first, optimistic update.
- **Nguyên tắc generic hoá**: mọi FK trỏ 1 entity cụ thể (`property_id`, `post_id`…) → cặp
  polymorphic `entity_type VARCHAR + entity_id UUID`. `users.id` = **UUID** ở mọi nơi.
  Enum domain (target types, reason codes, notification types…) → đưa vào `core/config/*`.
  `grep -iE 'property|agent|swipe|BĐS|listing'` trong code bóc phải = 0.

---

## Phase A — Hạ tầng chung (làm trước, mọi luồng sau phụ thuộc)

| # | Việc | Nguồn | Đích | Ghi chú |
|---|---|---|---|---|
| A1 ✅ | **Pagination helper** | pattern `page/limit/offset` + `{pagination:{total,page,limit}}` lặp khắp `~/backend` | `backend/*/shared/helpers/pagination` | `parsePaging(query)` → `{limit,offset,page}`; `buildPageMeta(total,page,limit)`. Thêm biến thể cursor (`created_at,id`) cho feed/chat. |
| A2 ✅ | **Entity resolver** | các owner-check rải rác (`fetchPropertyOwner`, `properties.owner_id`…) | `backend/*/shared/helpers/entityResolver` | map `entity_type` → `{ table, ownerColumn, exists(id), getOwner(id) }`. App đăng ký entity của nó qua config. Là nền cho comments/reviews/reports/attributes/favorites polymorphic. |
| A3 ✅ | **Cache middleware** | `~/backend/middleware/cache.js` (`cacheFor`, `serverCache`, `invalidate`) | `backend/*/core/middleware/cache` | in-memory TTL + key theo URL; hook `invalidate(prefix)`. |
| A4 ✅ | **RBAC + audit log** | `~/backend/middleware/{requireAdmin,requireAgent}.js`, `models/eventLogModel.js`, migration `38_system_events.sql` | `backend/*/core/middleware/rbac` + `features/audit` | **DONE 2026-09-09** (nodejs+fastapi): `requireRole(...)` theo claim `role`; `requireAdmin` union role+is_admin; bảng `system_events` migration `019`; `logEvent()` fire-and-forget; `GET /audit` ADMIN-only; blocks đã cắm. E2E DB pending. |
| A5 | **Analytics ingestion** | `~/backend/routes/admin/analytics.js`, `models/analyticsModel.js`, migrations `37_page_views`, `39_login_logs` | `backend/*/features/analytics` | `page_views`, `login_logs` (login history đã có 1 phần ở auth). **Cảnh báo nguồn**: middleware page-view cũ bỏ qua `/api` và chạy trước auth; route admin analytics có chỗ thiếu guard → viết lại sạch, đặt guard đầy đủ. |
| A6 | **FE: `core/socket`** | `~/frontendMVP/lib/socket.ts`, `lib/socketClient.ts` | `frontend/src/core/socket` | client socket + JWT handshake + reconnect. Boilerplate đã có 1 phần (notifications dùng) — hoàn thiện thành layer chung cho messages/presence. |
| A7 | **FE: `core/utils`** | `~/frontendMVP/lib/utils/{format,dateFormatters,slugify,parseSlug}`, `features/feed/utils/timeAgo` | `frontend/src/core/utils` | `timeAgo`, `formatCurrency`/`fmtVnd`, `slugify`, `parseSlug`. Nhiều feature FE phụ thuộc. |
| A8 | **FE: data-fetching pattern** | `~/frontendMVP/lib/query/{keys,fetcher,providers,usePaymentPoll}` | `frontend/src/core/query` | quyết định: giữ fetch thủ công (hiện tại) hay adopt TanStack Query như MVP. **Khuyến nghị**: adopt TanStack Query — MVP đã chứng minh và nhiều hook bên dưới dựa vào nó. |
| A9 ✅ | **FastAPI: đóng gap Phase 0** | `EXTRACTION_PLAN §0.1–0.2` | `backend/fastapi` | **DONE 2026-09-10** — migrations `010–022` (giống nodejs); port profile, i18n, notifications, messages, plans, upload, core/socket (python-socketio). Xem `backend/fastapi/PORT_STATUS.md`. Khác biệt: upload dùng asyncio task thay BullMQ; FCM/firebase-admin optional; socket Redis adapter chưa port. Chưa E2E (không có DB/deps trong env). |

---

## Phase B — Luồng THẤP (lõi generic gần như sẵn, ưu tiên cao)

Mỗi mục: **Nguồn BE → **`~/backend`; **Nguồn FE → **`~/frontendMVP`; đích `backend/{nodejs,fastapi}` + `frontend`.
DoD chung: xem checklist cuối file.

### B1 — `activity` (interactions, polymorphic tracking) — ✅ BE DONE (nodejs + fastapi, 2026-09-09; E2E DB pending)
- **BE nguồn**: `routes/interactions.js` (inline). Bảng `interactions(user_id, target_type, target_id, action, created_at)`.
- **Bóc**: `trackActivity(userId, entityType, entityId, action)` export cho feature khác gọi;
  `GET /activity/stats/:entityType/:entityId`, `GET /activity/trending?entity_type=&period_hours=&limit=`.
- **Generic hoá**: `entity_type`/`action` là enum → `core/config/activity.js` (`{ entities:[], actions:[] }`).
  Bỏ action `inquiry`. Đổi tên cột `target_*` → `entity_*`.
- **Migration mới**: `017_create_activity_table` (nodejs), tương ứng fastapi.
- **Phụ thuộc**: A1. **Dùng bởi**: recommendations, trending, admin analytics.

### B2 — `blocks` (user block-list) — ✅ BE DONE (nodejs + fastapi, 2026-09-09; messages+notifications wired on nodejs; E2E DB pending)
- **BE nguồn**: `routes/blocks.js`, `controllers/blocks/blocksController.js`, `services/blockService.js`, `models/blockModel.js`. Bảng `user_blocks`.
- **FE nguồn**: action block nằm trong `features/agent-profile/hooks/useProfileMenu.ts`.
- **Bóc gần nguyên**: `GET /blocks`, `GET /blocks/check/:userId`, `POST /blocks/:userId`, `DELETE /blocks/:userId`.
  Helper `isBlocked(a,b)` + `filterBlocked(list, viewerId)`.
- **Tích hợp**: gắn vào messages (chặn gửi) và notifications (chặn tạo) — boilerplate messages đã chừa integration point.
- **Migration mới**: `018_create_user_blocks`.
- **FE**: `features/blocks/hooks/useBlock` (optimistic) + nút trong context menu (dùng `ContextMenu` đã có).

### B3 — `feedback` (góp ý app) — ✅ BE DONE (nodejs + fastapi, 2026-09-09; migration 022, POST/mine/admin list/patch, A4 audit; image_url passthrough qua upload; FE + E2E DB pending)
- **BE nguồn**: `routes/feedback.js` (inline). Bảng `feedback(user_id, type, content, image_url, created_at)`; admin đọc qua `routes/admin/feedback.js`.
- **FE nguồn**: `features/home/components/FeedbackDialog.tsx`, `features/save-feedback/**`.
- **Bóc gần nguyên**: `POST /feedback` (type `suggestion|bug|feature`), `POST /feedback/image` (dùng feature upload), admin `GET /feedback`.
- **Migration mới**: `019_create_feedback`.
- **FE**: `shared/components/FeedbackDialog` (dumb) + `features/feedback/hooks/useFeedback`.

### B4 — `reports` (abuse report + moderation queue) — ✅ BE DONE (nodejs + fastapi, 2026-09-09; migration 020, entity_type/entity_id, A4 audit + notify reporter wired; FE + E2E DB pending)
- **BE nguồn**: `routes/reports.js`, `controllers/reports/*`, `services/reportService.js`, `models/reportModel.js`.
  Bảng `reports(reporter_id, reported_user_id, property_id, reason, description, status, resolved_by, resolution_notes)` — CHECK `reported_user_id` XOR `property_id`.
- **FE nguồn**: `features/agent-profile/components/ReportDialog.tsx` (bottom-sheet chọn lý do + mô tả).
- **Generic hoá**: bỏ CHECK 2 cột → `entity_type` + `entity_id` (cho phép `entity_type='user'`). `reason` enum → `core/config/reports.js`. Gộp luôn `feedback` không gắn entity? → **không**, giữ `feedback` (B3) riêng vì khác mục đích.
- **BE**: `POST /reports`, `GET /reports` (admin, filter status), `GET /reports/:id`, `PATCH /reports/:id` (`resolve|dismiss`, ghi `system_events`).
- **Migration mới**: `020_create_reports`.
- **FE**: `shared/components/ReportDialog` (props `reasons`, `onSubmit`) + `features/reports/hooks/useReport`. Container gọi từ context menu bất kỳ entity nào.
- **Phụ thuộc**: A2, A4, notification.

### B5 — `comments` (polymorphic, threaded 1 cấp) — ⏭️ SKIPPED (theo yêu cầu — bỏ comment)
- **BE nguồn**: `routes/comments.js`, `controllers/comments/commentsController.js`, `services/commentService.js`, `models/commentModel.js` → bảng `property_comments`.
  **Nguồn có 3 bảng gần trùng**: `property_comments`, `post_comments`, `video_comments` → **gộp thành 1**.
- **FE nguồn**: `features/comments/**` (CommentSheet, CommentItem nested 1 cấp + like + verified, CommentInput auto-grow) — hiện toàn mock, chưa nối API.
- **Generic hoá**: bảng `comments(id, entity_type, entity_id, user_id, parent_id, body, created_at, updated_at, deleted_at)`.
  Bỏ `@mention` user BĐS; soft delete giữ chỗ "đã xoá".
- **BE**: `POST /comments`, `GET /comments?entity_type=&entity_id=&page=` (paginate + đính kèm reply 1 cấp), `PATCH /comments/:id`, `DELETE /comments/:id`, notify owner entity (qua A2/notification).
- **Migration mới**: `021_create_comments`.
- **FE**: `features/comments` — `CommentThread/CommentItem/CommentComposer` (dumb, đẩy chung phần input với messages `useThreadInput`) + `useComments(entityType, entityId)` optimistic add. `timeAgo` từ A7.
- **Phụ thuộc**: A1, A2, notification.

### B6 — `ratings` (reviews + agent_ratings GỘP) — ✅ BE DONE (nodejs + fastapi, 2026-09-09; migration 021, 1 bảng polymorphic + upsert, summary endpoint, A4 audit + notify wired; FE + E2E DB pending)
- **BE nguồn**: `routes/reviews.js` + `services/reviewService.js` → `property_reviews(property_id, reviewed_user_id, reviewer_id, rating, content)` UNIQUE(property_id, reviewer_id);
  `routes/agent_ratings.js` (inline) → `agent_ratings(agent_id, reviewer_id, property_id, rating, review, tags)` UNIQUE(agent_id, reviewer_id, property_id), cache vào `user_profiles.avg_rating/rating_count`.
- **FE nguồn**: `features/agent-profile/components/ReputationStars.tsx` (đọc; 5 sao theo `Math.round`).
- **Generic hoá**: 1 bảng `ratings(id, subject_type, subject_id, reviewer_id, rating SMALLINT CHECK 1..5, body, tags text[], created_at)` UNIQUE `(subject_type, subject_id, reviewer_id)` (upsert).
  View `rating_summary(subject_type, subject_id, avg, count, dist jsonb)`. Cache avg/count lên bảng chủ thể là optional hook.
- **BE**: `POST /ratings` (upsert), `GET /ratings?subject_type=&subject_id=&page=`, `GET /ratings/summary/:subjectType/:subjectId` (avg + phân bố 1–5★), `DELETE /ratings/:id`.
- **Migration mới**: `022_create_ratings`.
- **FE**: `shared/components/StarRating` (2 mode: đọc + nhập) + `features/ratings/hooks/useRatings` (optimistic).
- **Phụ thuộc**: A1, A2, notification.

### B7 — `saved-filters` (saved_searches generic) — *Phase 2.1 liên quan*
- **BE nguồn**: `routes/saved_searches.js` (inline — **có bug: dùng `pool` nhưng thiếu `import pool`**), `services/savedSearchService.js` (`matchProperties`), `models/savedSearchModel.js`. Bảng `saved_searches(user_id, name, filters jsonb, is_active, last_notified_at)`.
- **FE nguồn**: `features/search/searchUrl.ts` (build/parse). Không có UI "lưu bộ lọc" ở MVP → dựng mới.
- **Generic hoá**: bảng `saved_filters(id, user_id, scope VARCHAR, name, filters jsonb, alert_enabled, last_run_at)`.
  `scope` = tên collection app định nghĩa. `matcher` là hàm cắm ngoài (`registerMatcher(scope, fn)`); cron gọi matcher → tạo notification.
- **BE**: CRUD + `PATCH /saved-filters/:id` (toggle alert) + `GET /saved-filters/:id/run` (chạy lại).
- **Migration mới**: `023_create_saved_filters`.
- **FE**: `features/saved-filters` — hook `useSavedFilters` + `SavedFilterList/SaveFilterButton` (dumb). Là feature-mẫu dùng chung với pattern list/filter (Phase C).
- **Phụ thuộc**: A1, notification/cron.

### B8 — `qa` (Q&A / forum)
- **BE nguồn**: `routes/qa.js` → `routes/qa/{questions,meta}.js`; `controllers/qa/*`; `services/qa/*`; `models/qa/*`; `migrations/qa_schema.sql`.
  Bảng: `qa_questions`, `qa_question_tags`, `qa_answers`, `qa_votes` (up/down cho cả question & answer), `qa_saves`.
- **FE nguồn**: `features/qa/**` (VoteButtons, CreateQuestionModal, AnswerCard, ClosedBadge; hooks `useQuestions/useAnswers/useQuestionDetail`).
- **Generic hoá**: cơ chế 100% generic (chỉ nội dung seed thiên BĐS — bỏ seed). Giữ: question CRUD + slug, answer + best-answer, vote, save/bookmark, `GET /qa/leaderboard|popular|topics`, tags. `optionalAuth` cho đọc.
- **Migration mới**: `024_create_qa_tables`.
- **FE**: `features/qa` 3-layer + `shared/components/VoteButtons` (up/down, optimistic). Route `/qa`, `/qa/[slug]`.
- **Phụ thuộc**: A1, A3 (cache), slug util.

### B9 — `onboarding-card` (welcome_card)
- **BE nguồn**: `routes/welcome_card.js` (inline). Bảng `welcome_cards(title, body, author, cta_label, page, is_active)`; `GET /?page=` trả card khi `users.is_onboarding=true`.
- **FE nguồn**: `features/welcome-card/**`.
- **Bóc gần nguyên**: `GET /onboarding-card?page=`; admin CRUD card.
- **Migration mới**: `025_create_onboarding_cards` (+ cột `users.is_onboarding` nếu chưa có).
- **FE**: `shared/components/OnboardingCard` (dumb tooltip) + `features/onboarding/hooks/useOnboardingCard`.

### B10 — `kyc` → `verification` (identity verification) — *Phase 4.2 bản cũ*
- **BE nguồn**: `routes/kyc.js`, `controllers/kyc/{submit,list,review,image}Controller.js`, `services/kycService.js`, `models/kycModel.js`, migration `11_kyc.sql`.
  Bảng `kyc_requests(user_id, id_number, front_url, back_url, selfie_url, status, reviewed_by, ...)`; set `user_profiles.kyc_status`.
- **FE nguồn**: `features/agent-profile` (badge verified/KYC).
- **Generic hoá**: đổi tên `verification`; field giấy tờ → `core/config/verification.js` (`documents: [{key,label,required}]`). Dùng feature `upload` với `defer=true` + private image serving.
- **BE**: `POST /verification` (nộp), `GET /verification/me`, admin `GET /verification`, `PATCH /verification/:id` (`approve|reject`), `GET /verification/image/:id` (guard).
- **Migration mới**: `026_create_verification_requests`.
- **FE**: `features/verification` — `useVerification` + `VerificationForm` (dùng `useImageUpload` từ C-frontend) + admin `VerificationReviewList`.
- **Phụ thuộc**: upload (private serve), A4.

### B11 — `stories` (ephemeral, 24h)
- **BE nguồn**: `routes/stories.js`, `controllers/stories/storiesController.js`, `services/storyService.js`, `models/storyModel.js`, migration `15`.
  Bảng `stories(user_id, media_url, ..., expires_at)`, `story_views(story_id, viewer_id)`.
- **Bóc gần nguyên** (thuần social): `GET /stories/feed` (từ người follow), `GET /stories/user/:userId`, `POST /stories`, `POST /stories/:id/view`, `GET /stories/:id/viewers`, `DELETE /stories/:id`. Cron dọn expired.
- **Generic hoá**: cần **follow graph** (chưa bóc — xem C0). Nếu chưa có follow → story feed = global/mọi người tạm thời.
- **Migration mới**: `027_create_stories`.
- **FE**: `features/stories` — `StoryBar/StoryViewer` (dùng `ImageGallery mode` + `CountdownTimer`) + `useStories`.
- **Phụ thuộc**: upload, C0 (follow), cron.

---

## Phase C — Luồng TRUNG BÌNH (lõi generic + vỏ BĐS phải cắt)

### C0 — `social-graph` (follow/unfollow) — *tiền đề cho posts/stories/feed*
- **BE nguồn**: nằm trong `~/backend` users routes (`/api/users/:id/follow|followers|following`) + `models/userModel.js`.
- **FE nguồn**: `features/agent-profile/components/AgentFollowButton.tsx` (hover-to-unfollow, optimistic).
- **Bóc**: bảng `user_follows(follower_id, followee_id, created_at)` PK kép; `POST/DELETE /users/:id/follow`, `GET /users/:id/followers|following` (paginate), `GET /users/:id/follow-status`.
- **Migration mới**: `028_create_user_follows`.
- **FE**: `shared/components/FollowButton` (props `initialFollowing`, `onToggle`) + `features/social/hooks/useFollow`.

### C1 — `organizations` (agencies generic) — *tái dùng rất cao*
- **BE nguồn**: `routes/agencies.js` (inline), migration `20_agencies_broker_demands.sql`.
  Bảng `agencies(name, tax_code, ..., deleted_at)`, `agency_members(agency_id, user_id, role, joined_at)`.
- **Generic hoá**: "Organizations / Teams + membership + roles". Bảng `organizations(id, name, slug, extra jsonb, deleted_at)`, `organization_members(org_id, user_id, role CHECK owner|admin|member, joined_at)`. Cắt `tax_code`, join `kyc_status`.
- **BE**: `GET /organizations` (search + paginate), `GET /organizations/:id` (+ members), CRUD, `POST/DELETE /organizations/:id/members`, đổi role.
- **Migration mới**: `029_create_organizations`.
- **FE**: `features/organizations` — `useOrganization` + `OrgMemberList/InviteMemberSheet`.
- **Phụ thuộc**: A1.

### C2 — `bookings` (appointments generic) — *Phase 3.2 bản cũ*
- **BE nguồn**: `routes/appointments.js` → `routes/appointments/{booking,queries,status}.js`; `controllers/appointments/*`; `services/appointmentService.js` (**có conflict detection**); `models/appointmentModel.js`, migration `14`.
  Bảng `appointments(property_id, requester_id, owner_id, scheduled_at, status, note)`.
- **FE nguồn**: `features/appointments/**` (AppointmentCard, AppointmentsPanel — mock), có thể `features/property-detail/components/BookingBottomSheet.tsx` (TimeSlotPicker?).
- **Generic hoá**: bảng `bookings(id, subject_type, subject_id, requester_id, host_id, start_at, end_at, status, note, created_at)`.
  State machine `pending → confirmed | rejected | cancelled | completed`. Giữ **conflict detection** theo `host_id` + khung giờ.
- **BE**: `POST /bookings`, `GET /bookings` (as requester & host), `GET /bookings/subject/:type/:id`, `GET /bookings/:id`, `PATCH /bookings/:id` (transition), notify 2 bên.
- **Migration mới**: `030_create_bookings`.
- **FE**: `features/bookings` — `useBookings` + `shared/components/{TimeSlotPicker, FilterPills, EmptyState}` + `BookingCard`. Route `/bookings`.
- **Phụ thuộc**: A1, A2, notification.

### C3 — `inquiries` → `contact-inbox` (generic)
- **BE nguồn**: `routes/inquiries.js`, `controllers/inquiries/{create,list,status}Controller.js`, `services/inquiryService.js`, `models/inquiryModel.js`, migration `10`.
  Bảng `inquiries(property_id, sender_id, owner_id, message, phone, status, read_at, replied_at)`.
- **FE nguồn**: `features/inquiries/**` (InquiriesPanel/Card — mock, pattern giống appointments).
- **Generic hoá**: bảng `contact_requests(id, subject_type, subject_id, sender_id, recipient_id, message, contact_info jsonb, status new|read|replied|closed, created_at)`.
- **BE**: `POST /contact-requests`, `GET /contact-requests/received|sent`, `PATCH /:id/read|close`.
- **Migration mới**: `031_create_contact_requests`.
- **FE**: `features/contact-inbox` — `useContactInbox` + panel + filter pills (dùng chung C2).
- **Ghi chú**: chồng ý tưởng với messages — giữ riêng vì đây là "lead/contact" 1 chiều có trạng thái, không phải chat.

### C4 — `entity-attributes` (property_attributes generic — JSONB bag)
- **BE nguồn**: `routes/property_attributes.js`, `controllers/property_attributes/{get,set,patch,delete}Controller.js`, `services/propertyAttributesService.js`, `models/propertyAttributesModel.js`.
  Bảng `property_attributes(property_id PK, attributes jsonb)`.
- **Generic hoá**: bảng `entity_attributes(entity_type, entity_id, attributes jsonb, PK(entity_type,entity_id))`. Owner guard qua A2.
- **BE**: `GET /entity-attributes/:type/:id`, `PUT` (replace), `PATCH` (merge JSONB `||`), `DELETE`.
- **Migration mới**: `032_create_entity_attributes`.
- **FE**: không cần UI riêng — hook `useEntityAttributes` + dùng trong form động của app.
- **Phụ thuộc**: A2.

### C5 — `ads` (self-serve campaign + tracking)
- **BE nguồn**: `routes/ads.js` → `routes/ads/{campaigns,feed,tracking}.js`; `controllers/ads/*`; `services/adService.js`; `models/adModel.js`; migration `17_payment_ads.sql`; `middleware/clickLimiter.js`.
  Bảng `ad_campaigns`, `ad_stats`, `ad_placements`.
- **Generic hoá**: creative trỏ `entity_type/entity_id` (thay property/post). Budget trừ từ wallet (đã có). Giữ: activate/pause, `GET /ads/feed?placement=`, `POST /ads/:id/impression|click` (rate-limited), `GET /ads/:id/stats`.
- **Migration mới**: `033_create_ads_tables`.
- **FE**: `features/ads` — `useAdCampaigns` (CRUD + stats) + `AdSlot` (dumb, render creative + track). Route `/ads` (self-serve dashboard).
- **Phụ thuộc**: payment/wallet, A3, clickLimiter.

### C6 — `ai-chat` (LLM chat sessions)
- **BE nguồn**: `routes/ai_chat.js` (inline, `@anthropic-ai/sdk`), migration `15`.
  Bảng `ai_chat_sessions(user_id, title, property_id)`, `ai_chat_messages(session_id, role, content)`.
- **Generic hoá**: `property_id` → `context_ref jsonb` (optional). `SYSTEM_PROMPT` → `core/config/aiChat.js`. Wrapper LLM: dùng `@anthropic-ai/sdk` (xem skill `claude-api` cho model id — mặc định `claude-sonnet-5`).
- **BE**: `GET /ai-chat/sessions`, `POST /ai-chat/sessions`, `GET /ai-chat/sessions/:id`, `POST /ai-chat/sessions/:id/messages` (gọi model → lưu reply). Optional streaming qua socket.
- **Migration mới**: `034_create_ai_chat`.
- **FE**: `features/ai-chat` — `useAiChat` + `ChatThread` (dùng `ChatBubble` đã có) + `SessionList`. Route `/ai-chat`.
- **Phụ thuộc**: `@anthropic-ai/sdk`, core/socket (nếu stream).

### C7 — `search` framework (generic query builder)
- **BE nguồn**: `routes/search.js` (inline), `services/searchService.js`, `controllers/search/unifiedSearchController.js`.
- **FE nguồn**: `features/search/hooks/{useSearch, useRankedSearch}`, `searchService.ts`.
- **Generic hoá**: BE helper `buildFilterQuery(schema, params)` — nhận whitelist `{ field: {op, column} }` → sinh `WHERE`/`ORDER BY` an toàn (chống SQL injection) + `parsePaging`. `unified` = registry nhiều source (`registerSearchSource(key, fn)`).
- **BE**: `GET /search?q=&<whitelisted filters>&page=`, `GET /search/unified?q=`.
- **FE**: `shared/hooks/useDebouncedQuery` (từ `useSearch` — debounce 380ms, `enabled` khi ≥2 ký tự, giữ kết quả cũ) + `shared/hooks/usePaginatedQuery` (từ `useRankedSearch` — queryKey theo params+page, `placeholderData` giữ trang cũ, `initialData` SSR).
- **Phụ thuộc**: A1, A8.

### C8 — `list/filter/pagination` (FE shared kit) — *Phase 2.1 bản cũ*
- **FE nguồn**: `~/frontendMVP` `features/{search,property-listing,favorites,appointments,inquiries}` — pattern tab + filter pill + client search + paginate lặp nhiều nơi.
- **Bóc `shared/components`** (dumb): `Pagination`, `FilterBar`/`FilterSheet`, `FilterPills` (options + counts + underline động), `SortSelect`, `EmptyState` (icon tròn + label), `IconTabs` (icon + label + count badge), `ResultSkeleton`.
- **Bóc `shared/hooks`**: `useListQuery` (URL state ↔ filter + page), `useTabbedList` (tab + client search), `useConfirmAction` (state machine `{open,title,message,confirmLabel,onConfirm}` — điều phối `ConfirmDialog` đã có), `useMultiSelect` (từ `features/messages/hooks/useMessageSelection`).
- **Feature mẫu**: `features/saved-filters` (B7) dùng toàn bộ kit này.

### C9 — `admin` framework + dashboard scaffold — *Phase 4.1 bản cũ*
- **BE nguồn**: `routes/admin.js` → `routes/admin/{stats,analytics,users,reports,events,feedback}.js`; `controllers/admin/*`; `services/adminService.js`; `models/{adminModel,analyticsModel,eventLogModel}.js`.
- **FE nguồn**: `~/frontendMVP` không có admin → dựng mới (tham khảo `~/app/newui` shadcn admin nếu hợp).
- **Bóc**: `features/admin` với resource registry (`registerAdminResource({ key, list, actions })`); sẵn resource: `users` (ban/unban), `reports` (B4), `feedback` (B3), `verification` (B10), `system_events` (A4), `analytics` (A5). Layout list + bảng + filter (dùng C8). Guard `requireRole('admin')`.
- **Migration**: dùng lại A4/A5 + cột `users.status` (ban).
- **FE**: `features/admin` 3-layer + route group `/admin/*`. Bảng generic `AdminResourceTable`.

### C10 — `content` module (posts + videos + stories GỘP) — *chỉ nếu app cần social feed*
- **BE nguồn**: `routes/posts.js` (+ `services/{postService,feedDistributionService,geoFeedService}.js`), `routes/videos.js` (inline), `routes/stories.js` (B11).
- **Generic hoá**: bảng `content(id, author_id, kind text|image|video|story, body, media jsonb, entity_ref jsonb, expires_at, created_at, deleted_at)`, `content_reactions`, dùng `comments` (B5) + `activity` (B1) + follow (C0).
  Feed = follow fan-out (`registerFeedStrategy`); `geoFeedService` là add-on optional (bỏ khi bóc lần đầu).
- **BE**: `POST /content`, `GET /content/feed`, `GET /content/explore`, `GET /content/user/:id`, react/save.
- **Migration mới**: `035_create_content`.
- **FE**: `features/content` — `useFeed` + `ContentCard/ContentComposer` (dumb) + `StoryBar`.
- **Cảnh báo**: đây là mảng lớn + `feedDistributionService`/`geoFeedService` phức tạp — **đọc kỹ 2 service này trước khi chốt phạm vi**. Cân nhắc để Phase cuối / optional.
- **Phụ thuộc**: C0, B1, B5, notification, upload.

### C11 — `recommendations` framework
- **BE nguồn**: `routes/recommendations.js`, `services/recommendationService.js`, `models/recommendationModel.js` (đọc `property_views`, follows).
- **Generic hoá**: framework "strategy chain": `exclude seen → preference match → social (from following) → trending → dedupe → slice`. Mỗi strategy là hàm cắm ngoài; query preference BĐS = 1 impl ở app.
- **BE**: `GET /recommendations?scope=`, `GET /recommendations/similar/:type/:id` (similar strategy do app cung cấp).
- **FE**: hook `useRecommendations(scope)`.
- **Phụ thuộc**: B1 (activity), C0 (follow).

### C12 — `ticker` / `announcements`
- **BE nguồn**: `routes/ticker.js`, `services/tickerService.js` (dùng `groqService`, cache in-memory; không bảng).
- **Generic hoá**: "announcement ticker" = merge `eventSources[]` (realtime events, cắm ngoài) + optional AI-generated source + cache TTL. Bỏ 2 query BĐS + prompt BĐS.
- **BE**: `GET /ticker` (public). Wrapper `groqService` → `core/services/llm` (hoặc dùng `@anthropic-ai/sdk` như C6).
- **FE**: `shared/components/Ticker` (dumb marquee) + `useTicker`.

---

## Phase D — KHÔNG bóc (đặc thù chuyên ngành — chỉ ghi lại pattern)

Giữ nguyên ở `~/backend`. Nếu cần, chỉ trích **cơ chế**, không trích feature:

| Luồng | Pattern generic có thể trích riêng |
|---|---|
| `properties` (core listing) | "base resource module": CRUD + soft delete + slug + view counter + field/price **history** + image array + owner guard |
| `swipe` / `timtro` (matching) | `shared/components/CardStack` (`renderCard` prop, framer-motion MotionValue, threshold + velocity) + BE "mutual-like → match → auto-create conversation + on-match hook" |
| `leads` (lead intelligence) | "activity aggregation per (actor, owner)" — phần lớn trùng `activity` (B1) |
| `broker_demands` (wanted ads) | "classifieds: user post request + range filter + status + soft delete" |
| `projects` + `developers` + `banks` | "parent–child entity + image reorder", "submission → moderation queue", "map pins cache", slug |
| `property_comparison` | "saved collection of entity ids (`entity_ids[]` + name)" (= wishlist pattern) |
| `virtual_tours` | "single-media 1-1 attachment với entity + view counter" (= C4 mở rộng) |
| `property_locations` | "entity geo tag: address + admin codes + lat/lng + PostGIS nearby" |
| `locations` (tỉnh/huyện/xã VN) | package data riêng `vn-admin-divisions` (seed + lookup + cache), **không** vào core boilerplate |
| `seo` / `sitemap` | "sitemap generator (static + collection URLs) + SEO SSR route factory" |
| `hashtags` | "tag registry + polymorphic `taggables` + trending + search" — bóc kèm C10 nếu làm content |
| `games` (quiz Kahoot) | nguyên khối realtime multiplayer — để riêng, chỉ tham khảo `useGameSocket` nếu cần demo realtime |
| `guest` | "anonymous action buffer + merge-on-signup" — bóc kèm nếu app có luồng khách vãng lai |

---

## Frontend — Wire payment UI (nợ từ Phase 0.3, ưu tiên vì BE đã xong)

- **Nguồn**: `~/frontendMVP/features/wallet/**` + `features/post-property/components/{BankTransferModal,PaymentSidebar}.tsx` + `lib/query/usePaymentPoll.ts`.
- **Bóc `shared/components`** (dumb): `PaymentQR` (ảnh QR + fallback thiếu cấu hình), `RefCodeCopyRow` (copy nội dung CK + tick), `PaymentCountdown` (mm:ss tới `expires_at`), `PaymentResultState` (paid/expired/error), `AmountPresetPicker`, `WalletBalanceCard`.
- **Bóc `shared/hooks`**: `usePaymentPoll` (thay polling `setInterval` thủ công trong `features/payment/hooks/usePayment.ts` hiện tại — generic 100%, chỉ cần `T` có `status`).
- **Container**: `features/payment/components/BankTransferModal` = khuôn chung props `{ createRequest, fetchStatus, cancelRequest, amount, onPaid, onClose }`; 3 biến thể (nạp ví / thanh toán gói / …) khác nhau chỉ ở header + text điều khoản.
- **Route mới**: `/wallet` (số dư + lịch sử giao dịch + nút mở modal) + demo modal ở `/playground`.
- **Cắt**: copy "QuẹtNhà", "Đẩy tin ưu tiên", plan đăng tin BĐS, link `/tai-lieu/*`.

## Frontend — Routing thật (nợ từ Phase 0.3)

Tạo route thật trong `frontend/src/app/` (chỉ import từ `features/`):
`(auth)/login`, `(auth)/register`, `(auth)/forgot-password`, `(auth)/reset-password`, `auth/verify-email`, `auth/google-callback`,
`/wallet`, `/profile/[id]`, `/messages` + `/messages/[id]`, `/search`, `/qa` + `/qa/[slug]`, `/bookings`, `/admin/*`.
`/playground` giữ làm trang demo component. Thêm `frontend/.env.example`.

## Frontend — Shared components/hooks rút thêm (không gắn route)

| Component (shared) | Nguồn MVP |
|---|---|
| `StarRating`, `FollowButton`, `ReportDialog`, `VoteButtons`, `FeedbackDialog`, `LeadCaptureDialog` | agent-profile, home, ui/LeadCaptureDialog |
| `ImageUploadGrid`, `AvatarUploader`, `ImageFilePicker` | post-property/services + agent-profile/AvatarUploadMenu |
| `Pagination`, `FilterBar`, `FilterPills`, `SortSelect`, `EmptyState`, `IconTabs`, `ResultSkeleton` | search, favorites, appointments |
| `Stepper`/`FormWizard` | post-property stepper |
| `CardStack` (`renderCard`) | components/shared/SwipeCard + CardStack |
| `SearchableDropdown` | du-an/components/SearchableDropdown |
| `TimeSlotPicker` | property-detail/BookingBottomSheet |
| `Ticker` | (mới, đơn giản) |
| `ImageGallery` thêm `mode="social"` | features/image-viewer/ImageViewer.tsx (overlay user + caption + actions + zoom + keyboard) |

| Hook (shared) | Nguồn MVP |
|---|---|
| `usePaymentPoll` | lib/query/usePaymentPoll.ts |
| `useImageUpload` (`{endpoint, direct, multiple, maxSize}`) | post-property/services/imageUpload + du-an/services/imageUpload (×2 impl → 1) |
| `useDebouncedQuery`, `usePaginatedQuery` | search/hooks |
| `useConfirmAction`, `useTabbedList`, `useMultiSelect` | favorites/useFavorites, messages/useMessageSelection |
| `useFormDraft(key)` | post-property/services/draftStorage |
| `useThreadScroll` (giữ scroll khi prepend), `useThreadInput` (textarea auto-grow) | messages/hooks |
| `usePresence`/`useOnlineStatus` | messages/hooks (cần A6) |
| `useFollow`, `useEntityProfile` (lazy tab queries + optimistic) | agent-profile/useAgentProfile |

---

## Thứ tự đề xuất

```
Phase A  (A9 FastAPI gap TRƯỚC, song song A1–A8 hạ tầng)
  ↓
FE payment UI + routing thật   (BE đã sẵn — trả nợ nhanh, giá trị thấy ngay)
  ↓
Phase B  — B1 activity, B2 blocks TRƯỚC (nhiều thứ phụ thuộc); rồi B4 reports, B5 comments,
           B6 ratings (nhóm polymorphic dùng chung A2); B3, B7, B8, B9, B10, B11 song song được
  ↓
Phase C  — C0 follow TRƯỚC; C8 list/filter kit TRƯỚC (C2/C3/C9 dùng); rồi C1, C2, C3, C4, C7;
           C5 ads, C6 ai-chat, C11 reco, C12 ticker độc lập;
           C10 content + C9 admin làm cuối (lớn nhất)
  ↓
Phase D  — chỉ khi cần: trích pattern lẻ (CardStack, base-resource, history helper…)
```

## Checklist "Definition of Done" cho mỗi luồng

- [ ] BE `nodejs` + `fastapi` **cùng contract** (path, request/response, status code)
- [ ] BE: migration đánh số tiếp theo (nodejs tiếp `017+`, fastapi đồng bộ), chạy được qua `database/migrate.sh`, `user_id` = **UUID**
- [ ] BE: model = DB ops thuần · service = business logic · controller = HTTP · route = URL + guard (SRP)
- [ ] BE: lỗi qua `shared/helpers/errors` + error handler tập trung; dùng A1 pagination, A2 entity-resolver khi polymorphic
- [ ] FE: 3-layer — `hooks/` (logic) / `components/ui/` (dumb) / `components/` (container)
- [ ] FE: component dùng chung đẩy lên `shared/components/` **trước** khi ghép (không import ngược từ `features/`)
- [ ] FE: optimistic update + rollback cho mọi hành động ghi
- [ ] FE: route trong `app/` chỉ import từ `features/`, không chứa logic
- [ ] Cắt hết phụ thuộc domain: `grep -iE 'property|agent|swipe|listing|BĐS'` trong code bóc = 0
- [ ] `README.md` của feature: luồng + endpoint + env + "điểm chỉnh khi bóc" + cách feature khác gọi
- [ ] Cập nhật bảng hiện trạng ở `EXTRACTION_PLAN.md §0` + file này
- [ ] `frontend_flutter`: cập nhật hoặc ghi "pending" rõ ràng

## Verification (end-to-end)

1. **BE**: `cd backend/nodejs && npm run migrate && npm test` (thêm smoke test cho mỗi feature như `fastapi/smoke_test.py`); `cd backend/fastapi && ./database/migrate.sh && python smoke_test.py`.
2. **Contract parity**: script so sánh OpenAPI/route list giữa 2 stack (hoặc Postman collection chạy cả hai `BASE_URL`).
3. **FE**: `cd frontend && npm run build` phải xanh; `npm run dev -- -p 3100` → thử luồng thật qua route mới (login → wallet → nạp QR → poll; profile → follow; messages realtime 2 tab; comments optimistic).
4. **Generic check**: `grep -riE 'property|agent|swipe|listing' backend/*/src/features/<new> frontend/src/features/<new>` = rỗng.
