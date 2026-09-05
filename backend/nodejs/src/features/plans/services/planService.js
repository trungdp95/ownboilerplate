// services/planService.js — logic nghiệp vụ subscription: trạng thái user,
// tạo yêu cầu nâng cấp (ref_code + QR), activate khi webhook SePay khớp,
// admin cấp/gia hạn tay.
import pool from '../../../core/database/connection.js';
import { PLANS, PLAN_DURATIONS, ALLOWED_DURATIONS, REF_CODE_PREFIX, resolveGuards, computePlanAmount } from '../../../core/config/plans.js';
import { getUsage } from './usageService.js';

export const DEFAULT_PLAN = 'free';
const REQUEST_TTL_MINUTES = 30; // yêu cầu nâng cấp hết hạn sau 30 phút nếu chưa thanh toán

// ── Trạng thái plan hiện tại của user ────────────────────────────────────────
// planCode + expires_at từ user_plan_state (được guard/lookup cache lại); nếu
// chưa có row → free. Trả kèm guards đã resolve để FE hiển thị/giới hạn.
export async function getPlanStatus(userId) {
  const state = await pool.query(
    `SELECT plan_code, expires_at FROM user_plan_state WHERE user_id = $1`,
    [userId]
  );

  const now = new Date();
  let planCode = DEFAULT_PLAN;
  let expiresAt = null;
  let isTrial = false;

  if (state.rows[0]) {
    const row = state.rows[0];
    // Plan trả phí hết hạn → fallback về free (không xoá row, giữ lịch sử)
    if (row.plan_code !== DEFAULT_PLAN && row.expires_at && new Date(row.expires_at) <= now) {
      planCode = DEFAULT_PLAN;
    } else if (row.plan_code !== DEFAULT_PLAN && row.expires_at) {
      planCode = row.plan_code;
      expiresAt = row.expires_at;
    } else {
      planCode = row.plan_code;
    }
  }

  const plan = PLANS[planCode] || PLANS[DEFAULT_PLAN];
  const guards = resolveGuards(plan.code);

  return {
    plan: {
      code: plan.code,
      name: plan.name,
      price_per_day: plan.price_per_day,
    },
    expires_at: expiresAt ? expiresAt.toISOString() : null,
    is_trial: isTrial,
    guards,
    // Số bài đã đăng thực tế trong ngày/tháng — FE hiển thị "đã dùng X/Y tin".
    usage: {
      listing_day: {
        current: await getUsage(userId, 'listing', 'day'),
        limit: guards['listing.daily'],
      },
      listing_month: {
        current: await getUsage(userId, 'listing', 'month'),
        limit: guards['listing.monthly'],
      },
    },
    upgrade_url: `/api/plans/upgrade`,
  };
}

// ── Public: danh sách gói (kèm guards để FE hiển thị giới hạn) ────────────────
export async function listPlans() {
  const result = await pool.query(
    `SELECT code, name, description, price_per_day, features, sort_order
     FROM plans WHERE is_active = TRUE ORDER BY sort_order, price_per_day`
  );

  const dbRows = result.rows.reduce((acc, r) => { acc[r.code] = r; return acc; }, {});

  // Merge: luôn có đủ mọi gói từ config (kể cả khi chưa seed DB) + features resolve DB
  return Object.values(PLANS)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((plan) => {
      const db = dbRows[plan.code];
      return {
        code: plan.code,
        name: plan.name,
        description: plan.description,
        price_per_day: db ? db.price_per_day : plan.price_per_day,
        durations: PLAN_DURATIONS[plan.code] || { 7: computePlanAmount(plan.code, 7) },
        guards: resolveGuards(plan.code, db?.features),
        active: db ? db.is_active : true,
      };
    });
}

// ── Tạo yêu cầu nâng cấp (tạo ref_code để chuyển khoản) ──────────────────────
// ref_code: REF_CODE_PREFIX + 6-8 chữ số ngẫu nhiên — PHẢI khớp pattern cấu hình SePay.
// Lưu ý: mã KM (promo code) đã được cắt khỏi boilerplate — nếu cần giảm giá,
// bóc feature `promos` (promoCodeService + bảng promo_codes) rồi nối vào đây.
export async function createUpgradeRequest(userId, { planCode, days, adminId = null }) {
  if (!PLANS[planCode] || planCode === DEFAULT_PLAN) {
    const err = new Error('Gói không hợp lệ.');
    err.status = 400;
    throw err;
  }
  if (!ALLOWED_DURATIONS.includes(days)) {
    const err = new Error(`Kỳ hạn không hợp lệ. Chỉ chấp nhận: ${ALLOWED_DURATIONS.join(', ')} ngày.`);
    err.status = 400;
    throw err;
  }

  const amount = computePlanAmount(planCode, days);

  let refCode;
  do {
    // Generate 6-8 random digits to match SePay configuration (prefix + 6-8 digits)
    const digitCount = Math.floor(Math.random() * 3) + 6; // 6, 7, or 8 digits
    const min = Math.pow(10, digitCount - 1);
    const max = Math.pow(10, digitCount) - 1;
    const randomDigits = String(Math.floor(min + Math.random() * (max - min + 1)));
    refCode = REF_CODE_PREFIX + randomDigits;
    const dup = await pool.query('SELECT 1 FROM plan_upgrade_requests WHERE ref_code = $1', [refCode]);
    if (!dup.rowCount) break;
  } while (true);

  const expiresAt = new Date(Date.now() + REQUEST_TTL_MINUTES * 60 * 1000);
  const result = await pool.query(
    `INSERT INTO plan_upgrade_requests
       (user_id, plan_code, days, amount, original_amount, discount_amount, ref_code, status, expires_at, created_by)
     VALUES ($1, $2, $3, $4, NULL, NULL, $5, 'pending', $6, $7)
     RETURNING *`,
    [userId, planCode, days, amount, refCode, expiresAt, adminId ?? userId]
  );
  return result.rows[0];
}

// ── Activate plan cho user (từ webhook SePay hoặc admin cấp tay) ─────────────
// Idempotent: nếu đã active cùng plan cùng hạn → không chồng. Gia hạn (top-up)
// sẽ cộng dồn thời gian nếu plan giống nhau và chưa hết hạn.
export async function activatePlan(userId, planCode, { days = 7, source = 'sepay', ref = null, price = null, note = null, adminId = null, client: givenClient = null } = {}) {
  if (!PLANS[planCode]) throw new Error(`Gói không tồn tại: ${planCode}`);

  const ownsClient = !givenClient;
  const client = givenClient || (await pool.connect());
  try {
    if (ownsClient) await client.query('BEGIN');

    const planRow = await client.query('SELECT id FROM plans WHERE code = $1', [planCode]);
    let planId = planRow.rows[0]?.id;
    if (!planId) {
      // Config có gói nhưng chưa seed DB → sync lại để FK không lỗi
      const p = PLANS[planCode];
      const ins = await client.query(
        `INSERT INTO plans (code, name, description, price_per_day, features, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (code) DO UPDATE SET updated_at = now()
         RETURNING id`,
        [p.code, p.name, p.description, p.price_per_day, p.guards, p.sort_order]
      );
      planId = ins.rows[0].id;
    }

    const now = new Date();
    const state = await client.query(
      'SELECT plan_code, expires_at FROM user_plan_state WHERE user_id = $1 FOR UPDATE',
      [userId]
    );

    let startsAt = now;
    let endsAt = new Date(now);
    endsAt.setUTCDate(endsAt.getUTCDate() + days);

    if (state.rows[0]?.plan_code === planCode && state.rows[0].expires_at && new Date(state.rows[0].expires_at) > now) {
      // Cùng plan, còn hạn → cộng dồn từ ngày hết hạn hiện tại
      startsAt = new Date(state.rows[0].expires_at);
      endsAt = new Date(startsAt);
      endsAt.setUTCDate(endsAt.getUTCDate() + days);
    }

    const effectivePrice = price ?? computePlanAmount(planCode, days);

    await client.query(
      `INSERT INTO user_subscriptions
         (user_id, plan_id, status, starts_at, ends_at, price_paid, payment_method, payment_ref, note, created_by)
       VALUES ($1, $2, 'active', $3, $4, $5, $6, $7, $8, $9)`,
      [userId, planId, startsAt, endsAt, effectivePrice, source, ref, note, adminId ?? userId]
    );

    await client.query(
      `INSERT INTO user_plan_state (user_id, plan_code, expires_at, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (user_id) DO UPDATE SET
         plan_code = EXCLUDED.plan_code,
         expires_at = EXCLUDED.expires_at,
         updated_at = now()`,
      [userId, planCode, endsAt]
    );

    if (ownsClient) await client.query('COMMIT');
    return { plan_code: planCode, starts_at: startsAt, ends_at: endsAt };
  } catch (e) {
    if (ownsClient) await client.query('ROLLBACK');
    throw e;
  } finally {
    if (ownsClient) client.release();
  }
}

// ── Mark request paid (khi webhook SePay khớp ref_code) ──────────────────────
// Atomic: chỉ thành công nếu request còn 'pending' và chưa hết hạn.
export async function markUpgradeRequestPaid(refCode, sepayTransactionId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const upd = await client.query(
      `UPDATE plan_upgrade_requests
       SET status = 'paid', paid_at = now(), sepay_transaction_id = $2
       WHERE ref_code = $1 AND status = 'pending' AND expires_at > now()
       RETURNING id, user_id, plan_code, days, amount`,
      [refCode, sepayTransactionId]
    );

    if (upd.rowCount === 0) {
      const existing = await client.query(
        `SELECT status FROM plan_upgrade_requests WHERE ref_code = $1`, [refCode]
      );
      await client.query('COMMIT');
      if (!existing.rows[0]) return { ok: false, reason: 'REF_CODE_NOT_FOUND' };
      if (existing.rows[0].status === 'paid') return { ok: false, reason: 'ALREADY_PAID' };
      return { ok: false, reason: 'EXPIRED' };
    }

    const req = upd.rows[0];
    const activated = await activatePlan(req.user_id, req.plan_code, {
      days: req.days,
      source: 'sepay',
      ref: refCode,
      price: req.amount,
      note: `SePay ${sepayTransactionId}`,
      client, // dùng chung transaction với phần UPDATE ref_code ở trên
    });
    await client.query('COMMIT');

    return { ok: true, request_id: req.id, ...activated };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

// ── Truy vấn yêu cầu nâng cấp ─────────────────────────────────────────────────
export async function getUpgradeRequest(requestId, userId) {
  const result = await pool.query(
    `SELECT id, plan_code, days, amount, ref_code, status, paid_at, expires_at
     FROM plan_upgrade_requests WHERE id = $1 AND user_id = $2`,
    [requestId, userId]
  );
  return result.rows[0] || null;
}

// Match Python behavior: trả status 'expired' nếu còn 'pending' nhưng đã hết hạn.
export async function getUpgradeRequestByRefCode(refCode, userId) {
  const result = await pool.query(
    `SELECT id, plan_code, days, amount, ref_code, status, paid_at, expires_at
     FROM plan_upgrade_requests WHERE ref_code = $1 AND user_id = $2`,
    [refCode, userId]
  );
  const row = result.rows[0];
  if (!row) return null;
  if (row.status === 'pending' && new Date(row.expires_at) <= new Date()) {
    row.status = 'expired';
  }
  return row;
}

export async function listUpgradeRequests() {
  const result = await pool.query(
    `SELECT r.*, u.email
     FROM plan_upgrade_requests r
     LEFT JOIN users u ON u.id = r.user_id
     ORDER BY r.created_at DESC
     LIMIT 200`
  );
  return result.rows;
}

// ── Admin: cấp/gia hạn tay ────────────────────────────────────────────────────
export async function adminGrantPlan(adminId, userId, planCode, days, note) {
  return activatePlan(userId, planCode, {
    days,
    source: 'manual',
    ref: null,
    price: 0,
    note: note || null,
    adminId,
  });
}

// ── Chạy hàng ngày: expire subscriptions hết hạn (lazy cũng đủ, nhưng vệ sinh) ─
export async function expireOverdue() {
  const result = await pool.query(
    `UPDATE user_plan_state SET plan_code = 'free', expires_at = NULL, updated_at = now()
     WHERE plan_code <> 'free' AND expires_at IS NOT NULL AND expires_at <= now()
     RETURNING user_id`
  );
  return result.rowCount;
}
