// config/payment.js — Payment configuration for bank transfer (SePay)
// This is the single source of truth for payment plans and pricing

// Payment plans configuration
export const PAYMENT_PLANS = {
  free: {
    code: 'free',
    name: 'Gói miễn phí',
    description: 'Dùng thử — đủ để bắt đầu.',
    price_per_day: 0,
    sort_order: 0,
  },
  basic: {
    code: 'basic',
    name: 'Gói cơ bản',
    description: 'Cho người cần dùng cơ bản.',
    price_per_day: 3300,
    sort_order: 1,
  },
  standard: {
    code: 'standard',
    name: 'Gói chuẩn',
    description: 'Cho người dùng chuyên nghiệp.',
    price_per_day: 32400,
    sort_order: 2,
  },
  expert: {
    code: 'expert',
    name: 'Gói chuyên gia',
    description: 'Cho doanh nghiệp lớn.',
    price_per_day: 64800,
    sort_order: 3,
  },
};

// Reference code prefix for bank transfer
// Must match the "Payment Code Structure" configured on SePay Dashboard
export const REF_CODE_PREFIX = 'PAY';

// Allowed plan durations (in days)
export const PLAN_DURATIONS = [7, 15, 30, 60];

/**
 * Calculate payment amount for a plan based on days
 * This must match the frontend calculation exactly
 */
export function computePaymentAmount(planCode, days) {
  const plan = PAYMENT_PLANS[planCode];
  if (!plan) return { total: 0 };
  return { total: plan.price_per_day * days };
}

/**
 * Get plan by code
 */
export function getPlan(planCode) {
  return PAYMENT_PLANS[planCode] || PAYMENT_PLANS.free;
}

export default PAYMENT_PLANS;
