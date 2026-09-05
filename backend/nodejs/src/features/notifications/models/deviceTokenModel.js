import pool from '../../../core/database/connection.js';

// ── Device tokens (FCM push) ─────────────────────────────────────────────────

/**
 * Đăng ký FCM token cho user. Token vật lý (1 trình duyệt/thiết bị) chỉ nên
 * thuộc về 1 tài khoản tại 1 thời điểm — nếu trước đó nó từng được đăng ký dưới
 * 1 user khác (vd dùng chung máy/trình duyệt để đăng nhập nhiều tài khoản), xoá
 * đăng ký cũ đi để tránh gửi nhầm push của user này sang thiết bị đang là user khác.
 */
export async function upsertDeviceToken(userId, token, platform) {
  await pool.query(
    `DELETE FROM device_tokens WHERE token = $1 AND user_id != $2`,
    [token, userId]
  );
  await pool.query(
    `INSERT INTO device_tokens (user_id, token, platform, updated_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, token) DO UPDATE SET platform = $3, updated_at = CURRENT_TIMESTAMP`,
    [userId, token, platform]
  );
}

export async function findTokensByUser(userId) {
  const r = await pool.query(
    `SELECT token, platform, user_id, updated_at FROM device_tokens WHERE user_id = $1`,
    [userId]
  );
  return r.rows;
}

/** Tất cả tokens của mọi admin (dự án mới chờ duyệt, report mới, ...) */
export async function findAdminTokens() {
  const r = await pool.query(
    `SELECT dt.token, dt.platform, dt.user_id, dt.updated_at
     FROM device_tokens dt
     JOIN user_profiles up ON up.user_id = dt.user_id
     WHERE up.is_admin = TRUE`
  );
  return r.rows;
}

export async function deleteDeviceToken(userId, token) {
  await pool.query(
    `DELETE FROM device_tokens WHERE user_id = $1 AND token = $2`,
    [userId, token]
  );
}

/** Xoá các token đã chết (registration token không còn hợp lệ trên FCM) */
export async function deleteDeadTokens(tokens) {
  await pool.query(`DELETE FROM device_tokens WHERE token = ANY($1::text[])`, [tokens]);
}

/** Danh sách thiết bị của user (dùng cho endpoint GET /devices) */
export async function listDeviceTokens(userId) {
  const r = await pool.query(
    `SELECT id, platform, LEFT(token, 20) || '...' AS token_preview, created_at
     FROM device_tokens WHERE user_id = $1`,
    [userId]
  );
  return r.rows;
}
