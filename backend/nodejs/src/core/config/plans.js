// config/plans.js — SINGLE SOURCE OF TRUTH cho mọi gói + guard policy.
//
// ⚠️  Đây là FILE DUY NHẤT cần sửa khi muốn:
//   - thêm/bớt gói,
//   - đổi giới hạn tính năng của bất kỳ gói nào,
//   - thêm guard mới (feature flag hay quota).
// Không cần sửa code route/middleware — guard tự động đọc policy từ đây.
//
// Guard values ở đây là tham chiếu "kỳ vọng"; khi chạy, guard middleware luôn
// merge với bản lưu trong DB (bảng plans.features) nếu tồn tại, để admin có
// thể chỉnh trên UI mà không cần deploy. Thứ tự ưu tiên: DB → file này.
//
// Model gói theo NGÀY — giữ đồng bộ với FE: cùng tên gói, cùng giá/ngày,
// cùng kỳ hạn tính bằng ngày. Chỉ sửa file này nếu muốn đổi chính sách gói.

export const PLANS = {
  free: {
    code: 'free',
    name: 'Gói miễn phí',
    description: 'Dùng thử — đủ để bắt đầu.',
    price_per_day: 0,
    sort_order: 0,
    guards: {
      // Quota đăng tin
      'listing.daily': 2,            // tối đa 2 tin/ngày
      'listing.monthly': 15,         // tối đa 15 tin/tháng
      // Giới hạn nội dung
      'image.max': 5,                // số ảnh tối đa / tin
      'description.max_chars': 2000, // độ dài mô tả tối đa (ký tự)
      // Quota khác
      'phone_view.daily': 10,        // số lần xem SĐT/ngày
      'saved_search.max': 5,         // số bộ lọc tìm kiếm đã lưu
      // Đẩy tin
      'push.price': 5000,
      'push.manual_max': 0,
      'push.auto_interval_days': null,
      // Feature flags (boolean)
      'feature.verified_badge': false,
      'feature.priority_listing': false,
      'feature.analytics': false,
      'feature.custom_slug': false,
      'feature.no_watermark': false,
    },
  },

  basic: {
    code: 'basic',
    name: 'Quẹt bán chuyên',
    description: 'Cho người cần bán nhanh — ưu tiên hiển thị cao hơn.',
    price_per_day: 3300,
    sort_order: 1,
    guards: {
      'listing.daily': 2,
      'listing.monthly': 30,
      'image.max': 10,
      'description.max_chars': 5000,
      'phone_view.daily': 30,
      'saved_search.max': 20,
      'push.price': 5000,
      'push.manual_max': 1,
      'push.auto_interval_days': null,
      'feature.verified_badge': false,
      'feature.priority_listing': true,
      'feature.analytics': true,
      'feature.custom_slug': true,
      'feature.no_watermark': false,
    },
  },

  standard: {
    code: 'standard',
    name: 'Quẹt chuyên nghiệp',
    description: 'Cho môi giới chuyên nghiệp — nổi bật trong kết quả tìm kiếm.',
    price_per_day: 32400,
    sort_order: 2,
    guards: {
      'listing.daily': 5,
      'listing.monthly': 100,
      'image.max': 15,
      'description.max_chars': 8000,
      'phone_view.daily': 50,
      'saved_search.max': 50,
      'push.price': 5000,
      'push.manual_max': 2,
      'push.auto_interval_days': null,
      'feature.verified_badge': true,
      'feature.priority_listing': true,
      'feature.analytics': true,
      'feature.custom_slug': true,
      'feature.no_watermark': false,
    },
  },

  expert: {
    code: 'expert',
    name: 'Chuyên gia',
    description: 'Cho sàn giao dịch lớn — tin nổi bật trang chủ.',
    price_per_day: 64800,
    sort_order: 3,
    guards: {
      'listing.daily': 5,
      'listing.monthly': null,
      'image.max': 30,
      'description.max_chars': 20000,
      'phone_view.daily': 200,
      'saved_search.max': 200,
      'push.price': 5000,
      'push.manual_max': null,
      'push.auto_interval_days': 5,
      'feature.verified_badge': true,
      'feature.priority_listing': true,
      'feature.analytics': true,
      'feature.custom_slug': true,
      'feature.no_watermark': true,
    },
  },
};

// Tiền tố mã tham chiếu chuyển khoản — PHẢI khớp "Cấu trúc mã thanh toán" đã
// cấu hình trên Dashboard SePay (Công ty → Cấu hình chung).
export const REF_CODE_PREFIX = 'QN';

// Kỳ hạn được phép mua (ngày) — đồng bộ PLAN_DURATIONS của FE.
export const ALLOWED_DURATIONS = [7, 15, 30, 60];

/**
 * Tính số tiền gốc phải thanh toán cho gói theo số ngày — GIỐNG HỆT computePayment()
 * bên FE để QR/ref_code/amount khớp với số tiền người dùng nhìn thấy.
 * KHÔNG có khuyến mại cứng ở đây — giảm giá chỉ đến từ mã KM (promo codes).
 */
export function computePlanAmount(planCode, days) {
  const plan = PLANS[planCode];
  if (!plan) return 0;
  return plan.price_per_day * days;
}

// Giá theo kỳ hạn (ngày) cho từng gói — tính bằng computePlanAmount() để khớp
// 100% số tiền FE hiển thị (cùng công thức giảm giá).
export const PLAN_DURATIONS = {
  basic:    { 7: computePlanAmount('basic', 7),    15: computePlanAmount('basic', 15),    30: computePlanAmount('basic', 30),    60: computePlanAmount('basic', 60) },
  standard: { 7: computePlanAmount('standard', 7), 15: computePlanAmount('standard', 15), 30: computePlanAmount('standard', 30), 60: computePlanAmount('standard', 60) },
  expert:   { 7: computePlanAmount('expert', 7),   15: computePlanAmount('expert', 15),   30: computePlanAmount('expert', 30),   60: computePlanAmount('expert', 60) },
};

/** Lấy guard value cho 1 gói (nếu có). Nếu chưa định nghĩa → null (không giới hạn). */
export function getPlanGuard(planCode, guardKey, dbFeatures = null) {
  const plan = PLANS[planCode] || PLANS.free;
  const fromDb = dbFeatures?.[guardKey];
  if (fromDb !== undefined && fromDb !== null) return fromDb;
  return plan.guards?.[guardKey] ?? null;
}

/** Lấy toàn bộ guards của gói (merge DB → file). */
export function resolveGuards(planCode, dbFeatures = null) {
  const plan = PLANS[planCode] || PLANS.free;
  const base = { ...(PLANS.free.guards || {}) };
  Object.assign(base, plan.guards || {});
  if (dbFeatures && typeof dbFeatures === 'object') {
    for (const [k, v] of Object.entries(dbFeatures)) {
      if (v !== null && v !== undefined) base[k] = v;
    }
  }
  return base;
}

export default PLANS;
