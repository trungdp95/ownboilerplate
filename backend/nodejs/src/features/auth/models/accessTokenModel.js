// NOTE: These functions need to be adapted to your database setup
// Replace pool.query with your ORM/database client

/** Ghi jti vào blacklist để access token ngừng hoạt động ngay lập tức. */
export async function revokeAccessToken(userId, jti, expiresAt) {
  // Dọn dẹp các dòng đã hết hạn — access token chỉ sống 15 phút nên bảng
  // không bao giờ to; làm ngay trên mỗi lần insert, không cần cron job.
  // await pool.query('DELETE FROM revoked_access_tokens WHERE expires_at < NOW()');
  // await pool.query(
  //   `INSERT INTO revoked_access_tokens (user_id, jti, expires_at)
  //    VALUES ($1, $2, $3)
  //    ON CONFLICT (jti) DO NOTHING`,
  //   [userId, jti, expiresAt]
  // );
  throw new Error('TODO: Implement with your database client');
}

/** Kiểm tra một jti có nằm trong blacklist (và chưa hết hạn) hay không. */
export async function isAccessTokenRevoked(jti) {
  // const r = await pool.query(
  //   `SELECT 1 FROM revoked_access_tokens WHERE jti = $1 AND expires_at > NOW()`,
  //   [jti]
  // );
  // return r.rows.length > 0;
  throw new Error('TODO: Implement with your database client');
}
