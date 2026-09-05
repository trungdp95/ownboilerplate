-- 009_create_payment_transactions_table.sql
-- Transaction log from payment gateway (SePay)
-- Used for reconciliation and audit

CREATE TABLE IF NOT EXISTS payment_transactions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id        VARCHAR(100) NOT NULL UNIQUE, -- Gateway transaction ID
  gateway               VARCHAR(50) NOT NULL,
  transaction_date      TIMESTAMPTZ,
  account_number        VARCHAR(50),
  amount                NUMERIC(12,0) NOT NULL,
  content               TEXT,
  reference_code        VARCHAR(50),
  matched_request_id    UUID REFERENCES payment_requests(id) ON DELETE SET NULL,
  body                  JSONB NOT NULL DEFAULT '{}',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_tx_id ON payment_transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_matched ON payment_transactions(matched_request_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_date ON payment_transactions(transaction_date DESC);

SELECT 'Migration 009 done.';
