import {
  listPlans,
  getPlanStatus,
  createUpgradeRequest,
  adminGrantPlan,
  getUpgradeRequest,
  getUpgradeRequestByRefCode,
  listUpgradeRequests,
} from '../services/planService.js';
import { ALLOWED_DURATIONS } from '../../../core/config/plans.js';

// ── GET /api/plans — danh sách gói (public, kèm guards cho FE) ────────────────
export async function listPlansHandler(req, res, next) {
  try {
    res.json({ plans: await listPlans() });
  } catch (e) { next(e); }
}

// ── GET /api/plans/status — trạng thái plan của user đang đăng nhập ─────────
export async function getStatus(req, res, next) {
  try {
    res.json(await getPlanStatus(req.user.id));
  } catch (e) { next(e); }
}

// ── POST /api/plans/upgrade — tạo yêu cầu nâng cấp (trả ref_code để chuyển khoản) ─
export async function createUpgrade(req, res, next) {
  const { plan_code, days } = req.body || {};
  if (!plan_code) return res.status(400).json({ error: 'Thiếu plan_code' });
  try {
    const request = await createUpgradeRequest(req.user.id, {
      planCode: plan_code,
      days: Number(days) || 30,
    });

    const accountNumber = process.env.SEPAY_CENTRAL_ACCOUNT_NUMBER;
    const bankCode = process.env.SEPAY_CENTRAL_BANK_CODE || '';
    const qrUrl = accountNumber
      ? `https://img.vietqr.io/image/${bankCode}-${accountNumber}-compact2.png?amount=${request.amount}&addInfo=${request.ref_code}`
      : null;

    res.status(201).json({
      request_id: request.id,
      ref_code: request.ref_code,
      amount: Number(request.amount),
      days: request.days,
      plan_code: request.plan_code,
      expires_at: request.expires_at,
      allowed_durations: ALLOWED_DURATIONS,
      qr_url: qrUrl,
      bank_account: accountNumber || null,
      bank_code: bankCode || null,
      message: `Chuyển khoản nội dung "${request.ref_code}" để kích hoạt.`,
    });
  } catch (e) { next(e); }
}

// ── GET /api/plans/upgrade/:id — poll trạng thái yêu cầu ─────────────────────
export async function getUpgrade(req, res, next) {
  try {
    const row = await getUpgradeRequest(req.params.id, req.user.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
    res.json(row);
  } catch (e) { next(e); }
}

// ── GET /api/plans/upgrade-request/:ref_code/status — poll theo ref_code ──────
export async function getUpgradeByRefCode(req, res, next) {
  try {
    const row = await getUpgradeRequestByRefCode(req.params.ref_code, req.user.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });
    res.json({ ref_code: row.ref_code, status: row.status, expires_at: row.expires_at });
  } catch (e) { next(e); }
}

// ── ADMIN ─────────────────────────────────────────────────────────────────────

// ── GET /api/plans/admin/requests — danh sách yêu cầu nâng cấp ───────────────
export async function adminListRequests(req, res, next) {
  try {
    res.json(await listUpgradeRequests());
  } catch (e) { next(e); }
}

// ── POST /api/plans/admin/grant — admin cấp/gia hạn plan cho user ────────────
export async function adminGrant(req, res, next) {
  const { user_id, plan_code, days = 7, note } = req.body || {};
  if (!user_id || !plan_code) {
    return res.status(400).json({ error: 'Thiếu user_id hoặc plan_code' });
  }
  try {
    const result = await adminGrantPlan(req.user.id, user_id, plan_code, days, note);
    res.status(201).json({ ok: true, ...result });
  } catch (e) { next(e); }
}
