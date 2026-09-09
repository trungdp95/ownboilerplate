# reports — abuse report + moderation queue (B4)

Bóc từ `~/quetnha` (`routes/reports.js`, `reportService.js`, `reportModel.js`,
`migrations/07_reports.sql`).

**Generic hoá:** bỏ CHECK `reported_user_id XOR property_id` → `entity_type` + `entity_id`
(cho phép `entity_type = 'user'`). `reason` enum → `core/config/reports.js`. FK → INTEGER.

## Endpoint (giống hệt `backend/fastapi`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/reports` | user | `{ entity_type, entity_id, reason, description? }` → `201 { message, report }` |
| `GET` | `/reports?status=&entity_type=&page=&limit=` | **ADMIN** | `{ reports, pagination }` — mặc định `status='open'`, `status=all` để lấy hết |
| `GET` | `/reports/:id` | reporter hoặc ADMIN | `{ report }` (404 nếu không có quyền — không lộ tồn tại) |
| `PATCH` | `/reports/:id` | **ADMIN** | `{ action: 'reviewing'\|'resolve'\|'dismiss', resolution_notes? }` → `{ message, report }` |

`reason` ∈ `REPORT_REASONS` (`core/config/reports.js`). Vòng đời: `open → reviewing → resolved | rejected`.
Mỗi reporter chỉ 1 report `open` / entity (unique index) → trùng trả `409`.

## Kiểm tra tồn tại entity

- `entity_type = 'user'` → check bảng `users`.
- entity type khác → chỉ check khi app đã `registerEntity(type, …)` với entity-resolver (A2);
  chưa đăng ký thì tin tưởng client (app tự lo).

## Tích hợp sẵn

- **A4 audit**: `logEvent` cho `report.create` / `report.resolve` / `report.dismiss` / `report.reviewing`.
- **notifications** (nodejs): báo cho reporter khi report được `resolve` / `dismiss`.
  > FastAPI: đã port notifications (A9) — notify reporter hoạt động cả 2 stack.

## Migration

`020_create_reports_table` (cả 2 stack).

## FE

`shared/components/ReportDialog` + `features/reports/hooks/useReport` — **pending**
(frontend boilerplate chưa có feature thật; nguồn `~/frontendMVP` không có trên máy bóc).

## Trạng thái

- ✅ nodejs + fastapi cùng contract, syntax check pass
- ⏳ E2E PostgreSQL: pending (không có DB trong môi trường bóc)
