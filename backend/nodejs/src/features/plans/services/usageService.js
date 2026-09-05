// services/usageService.js — đếm usage theo guard (daily/monthly), atomic.
// Dựa trên bảng plan_usage với UNIQUE (user_id, guard_key, period, period_key).
// Mọi guard trong hệ thống dùng chung service này — KHÔNG viết query count
// rời ở nơi khác, tránh lệch period/tiêu chuẩn.
import pool from '../../../core/database/connection.js';

function periodKey(period, date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return period === 'month' ? `${y}-${m}` : `${y}-${m}-${d}`;
}

/**
 * Đếm tăng atomic 1 đơn vị cho (user, guard, period).
 * @returns {Promise<number>} count mới sau khi tăng
 */
export async function incrementUsage(userId, guardKey, period = 'day', now = new Date()) {
  const key = periodKey(period, now);
  const result = await pool.query(
    `INSERT INTO plan_usage (user_id, guard_key, period, period_key, count)
     VALUES ($1, $2, $3, $4, 1)
     ON CONFLICT (user_id, guard_key, period, period_key)
     DO UPDATE SET count = plan_usage.count + 1, updated_at = now()
     RETURNING count`,
    [userId, guardKey, period, key]
  );
  return result.rows[0].count;
}

/**
 * Đọc count hiện tại (KHÔNG tăng). period: 'day' | 'month'.
 * Dùng trong guard để kiểm tra trước khi cho thực hiện hành động.
 */
export async function getUsage(userId, guardKey, period = 'day', now = new Date()) {
  const key = periodKey(period, now);
  const result = await pool.query(
    `SELECT count FROM plan_usage
     WHERE user_id = $1 AND guard_key = $2 AND period = $3 AND period_key = $4`,
    [userId, guardKey, period, key]
  );
  return result.rows[0]?.count ?? 0;
}

/**
 * Kiểm tra giới hạn trước hành động (KHÔNG tăng count).
 * @returns {{allowed:boolean, current:number, limit:number|null}}
 *  limit === null → không giới hạn (luôn allowed).
 */
export async function checkQuota(userId, guardKey, limit, period = 'day', now = new Date()) {
  const current = await getUsage(userId, guardKey, period, now);
  if (limit === null || limit === undefined) {
    return { allowed: true, current, limit: null, remaining: Infinity };
  }
  const allowed = current < limit;
  return { allowed, current, limit, remaining: Math.max(0, limit - current) };
}

export { periodKey };
