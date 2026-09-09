-- Migration 021 — Ratings (gộp property_reviews + agent_ratings từ ~/quetnha).
-- Nguồn: migrations/02_locations_and_reviews.sql, 15_stories_ratings_*.sql.
-- Generic hoá: 1 bảng polymorphic `ratings(subject_type, subject_id, reviewer_id, rating, body, tags)`.
-- UNIQUE (subject_type, subject_id, reviewer_id) -> upsert. FK -> INTEGER.
-- Cùng contract với backend/fastapi migration 021.

CREATE TABLE IF NOT EXISTS ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_type VARCHAR(40) NOT NULL,
  subject_id TEXT NOT NULL,
  reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ratings_unique_reviewer UNIQUE (subject_type, subject_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_ratings_subject  ON ratings(subject_type, subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ratings_reviewer ON ratings(reviewer_id);

SELECT 'Migration 021 done.';
