-- Translation text is shipped as static JSON. DB stores preference only.
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS language VARCHAR(10) NOT NULL DEFAULT 'vi';

SELECT 'Migration 014 — Added user language preference.' AS result;
