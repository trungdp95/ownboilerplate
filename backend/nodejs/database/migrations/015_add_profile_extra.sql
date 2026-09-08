ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS extra JSONB NOT NULL DEFAULT '{}'::jsonb;

SELECT 'Migration 015 — Added generic profile extension data.' AS result;
