// middleware/planGuard.js — guard theo policy-as-data.
//
// Mọi giới hạn đọc từ core/config/plans.js (single source of truth). Guard chỉ
// cần khai báo guardKey + period; limit lấy tự động theo plan hiện tại của user.
//
// Cách dùng (trong route):
//   import { planGuard } from '../middleware/planGuard.js'; // trong features/plans
//   router.post('/', planGuard('listing', 'daily'), handler);   // quota daily
//   router.post('/', planGuard('listing', 'both'), handler);    // daily + monthly
//   router.post('/', planGuard('image.max', null, 'max_images'), handler); // non-quota
import { DEFAULT_PLAN, getPlanStatus } from '../services/planService.js';
import { checkQuota } from '../services/usageService.js';

// Biến thể guard: quota (đếm usage, có daily/monthly) hay feature/flag.
const QUOTA_GUARDS = new Set(['listing', 'phone_view', 'saved_search']);

// Quy ước: period của middleware khớp hậu tố trong config/plans.js
// ('listing.daily' / 'listing.monthly'); period của plan_usage là 'day'/'month'.
const PERIOD_TO_USAGE = { daily: 'day', monthly: 'month' };

/**
 * Tạo guard middleware.
 * @param {string} guardKey  khóa trong config/plans.js (vd 'listing', 'image.max')
 * @param {string} period    'daily' | 'monthly' | 'both' (chỉ dùng cho quota)
 * @param {string} [countKey] guardKey dùng để đếm usage (mặc định = guardKey)
 */
export function planGuard(guardKey, period = 'daily', countKey = null) {
  return async (req, res, next) => {
    try {
      const userId = req.user?.id || req.body?.user_id;
      if (!userId) {
        return res.status(401).json({ error: 'Chưa đăng nhập.' });
      }

      const status = await getPlanStatus(userId);
      const planCode = status.plan.code;

      if (QUOTA_GUARDS.has(guardKey)) {
        // Quota guard — check limit theo period(s) từ config, KHÔNG tăng count ở đây.
        const periods = period === 'both' ? ['daily', 'monthly'] : [period === 'monthly' ? 'monthly' : 'daily'];
        for (const p of periods) {
          const limit = status.guards[`${guardKey}.${p}`] ?? status.guards[guardKey];
          if (limit === null || limit === undefined) continue; // không giới hạn
          const { allowed, current } = await checkQuota(userId, countKey || guardKey, limit, PERIOD_TO_USAGE[p] || 'day');
          if (!allowed) {
            return res.status(403).json({
              error: `Bạn đã đạt giới hạn ${p === 'daily' ? 'trong ngày' : 'trong tháng'}`,
              code: 'PLAN_LIMIT',
              guard: guardKey,
              period: p,
              limit,
              current,
              plan: planCode,
            });
          }
        }
        return next();
      }

      // Feature flag / non-quota limit (vd image.max) — check value từ config
      const limit = status.guards[guardKey];
      if (typeof limit === 'boolean' && limit === false) {
        return res.status(403).json({
          error: 'Gói hiện tại không hỗ trợ tính năng này.',
          code: 'PLAN_FEATURE_DISABLED',
          guard: guardKey,
          plan: planCode,
        });
      }
      req.plan = { code: planCode, guards: status.guards };
      next();
    } catch (e) {
      console.error('planGuard error:', e.message);
      next(e);
    }
  };
}

// Helper: resolve guard value cho 1 user (dùng trong route/service, không qua middleware)
export async function getGuardValue(userId, guardKey) {
  const status = await getPlanStatus(userId);
  return status.guards[guardKey] ?? null;
}

export { DEFAULT_PLAN };
