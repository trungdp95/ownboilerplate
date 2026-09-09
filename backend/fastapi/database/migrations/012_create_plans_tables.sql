-- 012_create_plans_tables.sql
-- Hệ thống plan subscription + quota guard.
-- NGUYÊN TẮC: core/config/plans.js là nguồn chân lý cho guard values (sửa 1 file là
-- có hiệu lực ngay). Bảng plans dưới đây chỉ để: (1) lưu giá/features hiển thị
-- trên FE + admin, (2) đối chiếu lịch sử subscription. Guard tại thời điểm chạy
-- luôn đọc từ config/plans.js, KHÔNG phụ thuộc bảng này.
--
-- Lưu ý: users.id là SERIAL (INTEGER) trong boilerplate → mọi FK user_id dùng INTEGER.

-- ── 1. plans ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS plans (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          VARCHAR(50) NOT NULL UNIQUE,        -- free, basic, standard, expert
  name          VARCHAR(100) NOT NULL,
  description   TEXT,
  price_per_day NUMERIC(12,0) NOT NULL DEFAULT 0,
  features      JSONB NOT NULL DEFAULT '{}',        -- guard values (dự phòng hiển thị)
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── 2. user_subscriptions ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id        UUID NOT NULL REFERENCES plans(id),
  status         VARCHAR(20) NOT NULL DEFAULT 'active',  -- active | expired | canceled
  starts_at      TIMESTAMPTZ NOT NULL,
  ends_at        TIMESTAMPTZ,
  price_paid     NUMERIC(12,0) NOT NULL DEFAULT 0,
  payment_method VARCHAR(50),                            -- sepay, manual, trial
  payment_ref    VARCHAR(255),
  note           TEXT,
  created_by     INTEGER REFERENCES users(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(status);

-- Trạng thái hiện tại của user (plan đang dùng + hạn) — lookup nhanh cho guard.
CREATE TABLE IF NOT EXISTS user_plan_state (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  plan_code   VARCHAR(50) NOT NULL DEFAULT 'free',
  expires_at  TIMESTAMPTZ,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── 3. plan_upgrade_requests ────────────────────────────────────────────────
-- Yêu cầu nâng cấp đang chờ thanh toán SePay. ref_code ghi vào nội dung chuyển
-- khoản; webhook SePay khớp ref_code để activate.
-- original_amount / discount_amount dành cho promo code (feature `promos` chưa bóc).
CREATE TABLE IF NOT EXISTS plan_upgrade_requests (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_code           VARCHAR(50) NOT NULL,
  days                INTEGER NOT NULL,
  amount              NUMERIC(12,0) NOT NULL,
  original_amount     NUMERIC(12,2),
  discount_amount     NUMERIC(12,2),
  ref_code            VARCHAR(20) NOT NULL UNIQUE,
  status              VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending | paid | expired
  expires_at          TIMESTAMPTZ NOT NULL,
  paid_at             TIMESTAMPTZ,
  sepay_transaction_id BIGINT,
  created_by          INTEGER REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_upgrade_req_user ON plan_upgrade_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_upgrade_req_refcode ON plan_upgrade_requests(ref_code);

-- ── 4. plan_usage — đếm usage theo guard (atomic, period-based) ─────────────
-- period: 'day' | 'month'. period_key: 'YYYY-MM-DD' hoặc 'YYYY-MM'.
-- Atomic increment bằng INSERT ... ON CONFLICT DO UPDATE SET count = count + 1.
CREATE TABLE IF NOT EXISTS plan_usage (
  id         BIGSERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  guard_key  VARCHAR(100) NOT NULL,              -- vd: listing, phone_view
  period     VARCHAR(10) NOT NULL,               -- day | month
  period_key VARCHAR(10) NOT NULL,               -- YYYY-MM-DD | YYYY-MM
  count      INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, guard_key, period, period_key)
);
CREATE INDEX IF NOT EXISTS idx_plan_usage_user ON plan_usage(user_id, guard_key, period, period_key);

-- Seed mặc định — giá trị thật lấy từ core/config/plans.js khi runtime (config
-- luôn là nguồn chân lý). Row ở đây chỉ để FK `plan_id` hợp lệ khi chưa có ai
-- gọi sync. Dùng ON CONFLICT để chạy lại an toàn.
INSERT INTO plans (code, name, description, price_per_day, features, sort_order) VALUES
  ('free',     'Gói miễn phí',    'Dùng thử — đủ để bắt đầu.',             0,
   '{"listing.daily":2,"listing.monthly":15,"image.max":5,"phone_view.daily":10,"saved_search.max":5,"push.price":5000,"push.manual_max":0}', 0),
  ('basic',    'Quẹt bán chuyên',    'Cho người cần bán nhanh.',              3300,
   '{"listing.daily":2,"listing.monthly":30,"image.max":10,"phone_view.daily":30,"saved_search.max":20,"push.manual_max":1}', 1),
  ('standard', 'Quẹt chuyên nghiệp', 'Cho môi giới chuyên nghiệp.',           32400,
   '{"listing.daily":5,"listing.monthly":100,"image.max":15,"phone_view.daily":50,"saved_search.max":50,"push.manual_max":2}', 2),
  ('expert',   'Chuyên gia',         'Cho sàn giao dịch lớn.',                64800,
   '{"listing.daily":5,"image.max":30,"phone_view.daily":200,"saved_search.max":200,"push.auto_interval_days":5}', 3)
ON CONFLICT (code) DO NOTHING;

SELECT 'Migration 012 done.';
