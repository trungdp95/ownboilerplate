# ratings — polymorphic 1–5★ ratings + reviews (B6)

Gộp `property_reviews` + `agent_ratings` từ `~/quetnha` thành 1 bảng generic.

**Generic hoá:** `ratings(subject_type, subject_id, reviewer_id, rating SMALLINT 1..5, body, tags text[])`.
UNIQUE `(subject_type, subject_id, reviewer_id)` → 1 người 1 đánh giá / subject, POST là **upsert**.

## Endpoint (giống hệt `backend/fastapi`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/ratings` | user | `{ subject_type, subject_id, rating, body?, tags? }` → `201 { rating }` (upsert; `rating.created` = true nếu tạo mới) |
| `GET` | `/ratings?subject_type=&subject_id=&page=&limit=` | public | `{ ratings: [{…, reviewer_name, reviewer_avatar}], pagination }` |
| `GET` | `/ratings/summary/:subjectType/:subjectId` | public | `{ subject_type, subject_id, average, count, distribution: { 1..5 } }` |
| `DELETE` | `/ratings/:id` | owner | `{ message }` |

`rating` số nguyên 1–5 · `body` ≤ 2000 ký tự · `tags` tối đa 10, unique, trim.

## Kiểm tra subject + chống tự đánh giá

- `subject_type = 'user'` → check bảng `users`; chặn tự đánh giá mình.
- type khác đã `registerEntity` (A2) → check tồn tại + lấy owner qua resolver; chặn đánh giá subject của chính mình.
- type chưa đăng ký → tin client (app tự lo).

## Tích hợp sẵn

- **A4 audit**: `rating.create` / `rating.update` / `rating.delete`.
- **notifications** (nodejs): báo cho user (subject='user') hoặc owner của entity khi nhận đánh giá.
  > FastAPI: đã port notifications (A9) — notify hoạt động cả 2 stack.

## Cache avg/count lên bảng chủ thể

Optional — không làm ở core. App muốn cache thì thêm hook sau `upsertRating` / `deleteRating`
(ví dụ `UPDATE user_profiles SET avg_rating = …`).

## Migration

`021_create_ratings_table` (cả 2 stack).

## FE

`shared/components/StarRating` (đọc + nhập) + `features/ratings/hooks/useRatings` — **pending**.

## Trạng thái

- ✅ nodejs + fastapi cùng contract, syntax check pass
- ⏳ E2E PostgreSQL: pending (không có DB trong môi trường bóc)
