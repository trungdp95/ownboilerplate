-- User profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  phone BIGINT,
  avatar_url TEXT,
  bio TEXT,
  account_type VARCHAR(20) NOT NULL, -- 'buyer' or 'agent'
  province_code VARCHAR(10),
  reputation_score DECIMAL(3,2) DEFAULT 0.00,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_user_profiles_account_type ON user_profiles(account_type);
CREATE INDEX idx_user_profiles_province_code ON user_profiles(province_code);

-- Trigger for updated_at
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
