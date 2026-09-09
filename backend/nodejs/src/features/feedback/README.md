# feedback — app feedback (B3)

Bóc từ `~/quetnha` (`routes/feedback.js`, `routes/admin/feedback.js`, `migrations/41_feedback.sql`).
Giữ riêng với `reports` (B4) vì khác mục đích: đây là góp ý về **app**, không gắn entity.

## Endpoint (giống hệt `backend/fastapi`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/feedback` | user | `{ type?, content, image_url? }` → `201 { id }` |
| `GET` | `/feedback/mine?page=&limit=` | user | góp ý của chính mình |
| `GET` | `/feedback?status=&type=&page=&limit=` | **ADMIN** | `{ feedback: [{…, username, full_name}], pagination }` |
| `PATCH` | `/feedback/:id` | **ADMIN** | `{ status?, admin_note? }` → `{ feedback }` |

`type` ∈ `suggestion | bug | feature` (mặc định `suggestion`). `content` ≤ 2000 ký tự.
`status` ∈ `pending | noted | done`. Config: `core/config/feedback.js`.

## Ảnh đính kèm

`feedback` chỉ lưu `image_url` (chuỗi). Client tự upload ảnh qua feature `upload`
(`POST /upload/images` → poll `GET /upload/status/:tempId` → lấy URL cuối) rồi truyền
`image_url` vào `POST /feedback`. Không có endpoint upload riêng ở đây → contract giống nhau
cả 2 stack (fastapi chưa port `upload`).

## Tích hợp sẵn

- **A4 audit**: `feedback.create` / `feedback.update`.

## Migration

`022_create_feedback_table` (cả 2 stack).

## FE

`shared/components/FeedbackDialog` (dumb) + `features/feedback/hooks/useFeedback` — **pending**.

## Trạng thái

- ✅ nodejs + fastapi cùng contract, syntax check pass
- ⏳ E2E PostgreSQL: pending (không có DB trong môi trường bóc)
