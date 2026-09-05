-- Revoked access tokens table (blacklist)
CREATE TABLE IF NOT EXISTS revoked_access_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  jti VARCHAR(32) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_revoked_access_tokens_jti ON revoked_access_tokens(jti);
CREATE INDEX idx_revoked_access_tokens_expires_at ON revoked_access_tokens(expires_at);

-- Auto-cleanup old entries (optional - can be done via cron job instead)
-- DELETE FROM revoked_access_tokens WHERE expires_at < NOW();
