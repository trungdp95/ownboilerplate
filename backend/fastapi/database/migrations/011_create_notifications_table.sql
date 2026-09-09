-- 011_create_notifications_table.sql
-- In-app notifications (bảng đồng hành với FCM push trong features/notifications)

CREATE TABLE IF NOT EXISTS notifications (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id              INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type                  VARCHAR(30) NOT NULL,
  reference_id          UUID,
  content               TEXT,
  read_at               TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user   ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id) WHERE read_at IS NULL;

SELECT 'Migration 011 done.';
