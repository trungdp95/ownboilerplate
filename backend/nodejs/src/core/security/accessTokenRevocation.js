import pool from '../database/connection.js';

/**
 * Persisted JTI deny-list for access tokens. This is infrastructure-level
 * session security, so both auth flows and authentication middleware depend on
 * it without core depending back on the auth feature.
 */
export async function revokeAccessToken(userId, jti, expiresAt) {
  // Access tokens are short-lived. Pruning during writes keeps this table
  // bounded without requiring a separate scheduler.
  await pool.query('DELETE FROM revoked_access_tokens WHERE expires_at < NOW()');
  await pool.query(
    `INSERT INTO revoked_access_tokens (user_id, jti, expires_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (jti) DO NOTHING`,
    [userId, jti, expiresAt]
  );
}

export async function isAccessTokenRevoked(jti) {
  const result = await pool.query(
    `SELECT 1 FROM revoked_access_tokens WHERE jti = $1 AND expires_at > NOW()`,
    [jti]
  );
  return result.rows.length > 0;
}
