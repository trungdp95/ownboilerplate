-- Migration 017 — Generic polymorphic activity tracking.
-- Nguồn: ~/quetnha/routes/interactions.js (bảng `interactions`, cột target_*).
-- Generic hoá: target_type/target_id -> entity_type/entity_id, bỏ action 'inquiry'.
-- Cùng contract với backend/nodejs migration 017.

CREATE TABLE IF NOT EXISTS activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id TEXT NOT NULL,
  action VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_entity ON activity_events(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_trending ON activity_events(entity_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_events(user_id, created_at DESC);

SELECT 'Migration 017 done.';
