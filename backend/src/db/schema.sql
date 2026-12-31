CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  username VARCHAR(80) NOT NULL,
  pin_hash VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255),
  avatar_path TEXT,
  role VARCHAR(20) NOT NULL DEFAULT 'attendant',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_lower ON users (LOWER(username));

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(80) PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings(key,value) VALUES ('businessName','Ability Business Center'),('currency','Le')
ON CONFLICT(key) DO NOTHING;

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL UNIQUE,
  category_id UUID REFERENCES categories(id),
  subcategory VARCHAR(120),
  purchase_unit VARCHAR(60) NOT NULL,
  units_per_purchase INTEGER NOT NULL CHECK (units_per_purchase > 0),
  selling_unit VARCHAR(60) NOT NULL,
  cost_price NUMERIC(14,4) NOT NULL CHECK (cost_price >= 0),
  selling_price NUMERIC(14,4) NOT NULL CHECK (selling_price >= 0),
  stock INTEGER NOT NULL CHECK (stock >= 0),
  image_path TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  units_received INTEGER NOT NULL CHECK (units_received > 0),
  unit_cost NUMERIC(14,4) NOT NULL CHECK (unit_cost >= 0),
  total_cost NUMERIC(14,4) NOT NULL CHECK (total_cost >= 0),
  supplier VARCHAR(120),
  purchase_date DATE NOT NULL,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14,4) NOT NULL CHECK (unit_price >= 0),
  total NUMERIC(14,4) NOT NULL CHECK (total >= 0),
  cost NUMERIC(14,4) NOT NULL CHECK (cost >= 0),
  profit NUMERIC(14,4) NOT NULL,
  sale_date DATE NOT NULL,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_purchases_product ON purchases(product_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchase_date);
CREATE INDEX IF NOT EXISTS idx_sales_product ON sales(product_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);

CREATE TABLE IF NOT EXISTS failed_login_attempts (
  id BIGSERIAL PRIMARY KEY,
  attempt_key VARCHAR(255) NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  first_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_failed_login_attempt_key ON failed_login_attempts(attempt_key);
CREATE INDEX IF NOT EXISTS idx_failed_login_locked_until ON failed_login_attempts(locked_until);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  idempotency_key VARCHAR(255) PRIMARY KEY,
  operation VARCHAR(40) NOT NULL,
  request_hash VARCHAR(64) NOT NULL,
  response_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_idempotency_operation ON idempotency_keys(operation);
