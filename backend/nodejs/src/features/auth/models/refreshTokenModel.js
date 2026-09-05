// NOTE: These functions need to be adapted to your database setup
// Replace pool.query with your ORM/database client

export async function saveRefreshToken(userId, tokenHash, expiresAt) {
  // await pool.query(
  //   `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
  //   [userId, tokenHash, expiresAt]
  // );
  throw new Error('TODO: Implement with your database client');
}

export async function findRefreshToken(tokenHash) {
  // const r = await pool.query(
  //   `SELECT id, user_id, expires_at, revoked_at
  //    FROM refresh_tokens
  //    WHERE token_hash = $1`,
  //   [tokenHash]
  // );
  // return r.rows[0] ?? null;
  throw new Error('TODO: Implement with your database client');
}

export async function revokeRefreshToken(tokenHash) {
  // await pool.query(
  //   `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`,
  //   [tokenHash]
  // );
  throw new Error('TODO: Implement with your database client');
}

export async function revokeAllUserRefreshTokens(userId) {
  // await pool.query(
  //   `UPDATE refresh_tokens SET revoked_at = NOW()
  //    WHERE user_id = $1 AND revoked_at IS NULL`,
  //   [userId]
  // );
  throw new Error('TODO: Implement with your database client');
}
