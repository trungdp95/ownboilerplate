-- 010_create_device_tokens_table.sql
-- FCM push notification device tokens

CREATE TABLE IF NOT EXISTS device_tokens (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token                 TEXT NOT NULL,
  platform              VARCHAR(10) NOT NULL DEFAULT 'android', -- android, ios, web
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, token)
);

CREATE INDEX IF NOT EXISTS idx_device_tokens_user ON device_tokens(user_id);

-- Cột đánh dấu admin (dùng cho sendPushToAdmins trong services/fcmService.js)
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

SELECT 'Migration 010 done.';
