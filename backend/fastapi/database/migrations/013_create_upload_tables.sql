-- 013_create_upload_tables.sql
-- Bảng quản lý upload ảnh/file bất đồng bộ qua BullMQ + Redis.
-- Lưu trạng thái xử lý tạm thời (temp_uploads) trước khi được liên kết chính thức
-- vào các entity (users, posts, products, v.v.).

CREATE TABLE IF NOT EXISTS temp_uploads (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_name     TEXT NOT NULL,
  mime_type         TEXT,
  file_size         INTEGER,
  file_path         TEXT,                           -- Tên file buffer trên disk (<temp_id>.bin)
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','done','failed')),
  result_url        TEXT,                           -- URL cSDL / Cloudinary sau khi upload xong
  result_thumb      TEXT,                           -- URL thumbnail
  result_public_id  TEXT,                           -- Key/public_id trên cloud storage để xoá khi cần
  error             TEXT,                           -- Thông báo lỗi nếu thất bại
  owner             TEXT,                           -- INSTANCE_ID của server nhận file (chống race chéo server)
  defer_processing  BOOLEAN NOT NULL DEFAULT FALSE, -- Trạng thái chờ (vd: chờ admin duyệt)
  entity_type       TEXT,                           -- Loại entity đính kèm (vd: 'post', 'product', 'user')
  entity_id         TEXT,                           -- ID entity đính kèm
  sort_order        INTEGER NOT NULL DEFAULT 0,
  caption           TEXT,
  is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_temp_uploads_user ON temp_uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_temp_uploads_status ON temp_uploads(status);
CREATE INDEX IF NOT EXISTS idx_temp_uploads_entity ON temp_uploads(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_temp_uploads_owner_status ON temp_uploads(owner, status);

SELECT 'Migration 013 done.';
