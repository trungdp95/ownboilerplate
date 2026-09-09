-- Migration 020 — Abuse reports + moderation queue (generic / polymorphic).
-- Nguồn: ~/quetnha/migrations/07_reports.sql.
-- Generic hoá: bỏ CHECK (reported_user_id XOR property_id) -> entity_type + entity_id
--   (cho phép entity_type = 'user'). reason enum -> core/config/reports.js.
-- Cùng contract với backend/fastapi migration 020.

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type VARCHAR(40) NOT NULL,
  entity_id TEXT NOT NULL,
  reason VARCHAR(50) NOT NULL,
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'open',   -- open | reviewing | resolved | rejected
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resolution_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_reports_reporter ON reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_entity   ON reports(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_reports_status   ON reports(status, created_at DESC);

-- Mỗi reporter chỉ có 1 report đang mở cho cùng 1 entity.
CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_open_unique
  ON reports(reporter_id, entity_type, entity_id)
  WHERE status = 'open';

SELECT 'Migration 020 done.';
