-- 008_create_payment_requests_table.sql
-- Payment requests for bank transfer (SePay)
-- ref_code is used in transfer content for gateway matching

CREATE TABLE IF NOT EXISTS payment_requests (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_code             VARCHAR(50) NOT NULL,
  days                  INTEGER NOT NULL,
  amount                NUMERIC(12,0) NOT NULL,
  ref_code              VARCHAR(20) NOT NULL UNIQUE,
  status                VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | paid | expired
  expires_at            TIMESTAMPTZ NOT NULL,
  paid_at               TIMESTAMPTZ,
  transaction_id        BIGINT,
  resource_id           UUID, -- ID of created resource (subscription, listing, etc.)
  payload               JSONB NOT NULL DEFAULT '{}',
  created_by            INTEGER REFERENCES users(id),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_requests_user   ON payment_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_requests_refcode ON payment_requests(ref_code);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status);

SELECT 'Migration 008 done.';
