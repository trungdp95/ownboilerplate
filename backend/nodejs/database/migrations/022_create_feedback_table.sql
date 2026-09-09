-- Migration 022 — App feedback (góp ý / báo lỗi / đề xuất tính năng).
-- Nguồn: ~/quetnha/migrations/41_feedback.sql (+ image_url từ routes/feedback.js).
-- Chỉnh: user_id -> INTEGER. Giữ riêng với `reports` (B4) vì khác mục đích.
-- Cùng contract với backend/fastapi migration 022.

CREATE TABLE IF NOT EXISTS feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'suggestion',   -- suggestion | bug | feature
  content TEXT NOT NULL,
  image_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',    -- pending | noted | done
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_user   ON feedback(user_id, created_at DESC);

SELECT 'Migration 022 done.';
