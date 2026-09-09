-- Migration 019 — Audit log (actor-based).
-- Viết mới (không copy ~/quetnha: bảng system_events cũ ở đó là error-log rồi bị drop).
-- Ghi lại "ai làm gì với entity nào" — dùng cho admin moderation (reports, ban user, duyệt...).
-- Cùng contract với backend/fastapi migration 019.

CREATE TABLE IF NOT EXISTS system_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(40),
  entity_id TEXT,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip VARCHAR(45),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_system_events_actor  ON system_events(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_events_entity ON system_events(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_events_action ON system_events(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_events_created ON system_events(created_at DESC);

SELECT 'Migration 019 done.';
