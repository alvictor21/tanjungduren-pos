-- PostgreSQL reference schema. Laravel migrations in database/migrations are the canonical source.
-- IDs are generated bigint primary keys; every relationship below uses an *_id foreign key.

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  email_verified_at TIMESTAMPTZ NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'cashier',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  remember_token VARCHAR(100) NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL
);

CREATE TABLE categories (
  id BIGSERIAL PRIMARY KEY,
  category_code VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE products (
  id BIGSERIAL PRIMARY KEY,
  product_code VARCHAR(100) NOT NULL UNIQUE,
  category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name VARCHAR(150) NOT NULL,
  cost_price BIGINT NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  sale_price BIGINT NOT NULL CHECK (sale_price >= 0),
  image_path VARCHAR(255) NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL
);
CREATE INDEX products_category_active_idx ON products(category_id, is_active);

CREATE TABLE orders (
  id BIGSERIAL PRIMARY KEY,
  order_number VARCHAR(80) NOT NULL UNIQUE,
  customer_name VARCHAR(150) NOT NULL DEFAULT 'Umum',
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100),
  tax_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tax_percent BETWEEN 0 AND 100),
  subtotal BIGINT NOT NULL DEFAULT 0,
  total BIGINT NOT NULL DEFAULT 0,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  paid_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL,
  deleted_at TIMESTAMPTZ NULL
);
CREATE INDEX orders_status_idx ON orders(status);
CREATE INDEX orders_paid_at_idx ON orders(paid_at);

CREATE TABLE order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  category_id BIGINT NULL REFERENCES categories(id) ON DELETE SET NULL,
  product_name_snapshot VARCHAR(150) NOT NULL,
  category_name_snapshot VARCHAR(100) NULL,
  unit_price BIGINT NOT NULL,
  cost_price_snapshot BIGINT NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  discount_type VARCHAR(10) NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent', 'idr')),
  discount_value BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL,
  UNIQUE(order_id, product_id)
);

CREATE TABLE payments (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
  received_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  method VARCHAR(30) NOT NULL DEFAULT 'cash',
  amount BIGINT NOT NULL,
  reference VARCHAR(255) NULL,
  paid_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL
);
CREATE INDEX payments_paid_at_idx ON payments(paid_at);

CREATE TABLE stock_movements (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment')),
  quantity INTEGER NOT NULL,
  stock_before INTEGER NOT NULL,
  stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
  note VARCHAR(500) NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL
);
CREATE INDEX stock_movements_product_created_idx ON stock_movements(product_id, created_at);

CREATE TABLE work_sessions (
  id BIGSERIAL PRIMARY KEY,
  started_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  ended_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  opened_at TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ NULL,
  closing_note TEXT NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL
);
CREATE INDEX work_sessions_status_idx ON work_sessions(status);
CREATE UNIQUE INDEX work_sessions_one_open_idx ON work_sessions(status) WHERE status = 'open';

CREATE TABLE daily_reports (
  id BIGSERIAL PRIMARY KEY,
  report_code VARCHAR(100) NOT NULL UNIQUE,
  work_session_id BIGINT NULL UNIQUE REFERENCES work_sessions(id) ON DELETE SET NULL,
  report_date DATE NOT NULL,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  total_revenue BIGINT NOT NULL DEFAULT 0,
  total_cost BIGINT NOT NULL DEFAULT 0,
  total_profit BIGINT NOT NULL DEFAULT 0,
  transaction_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT NULL,
  generated_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  generated_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL
);
CREATE INDEX daily_reports_report_date_idx ON daily_reports(report_date);

CREATE TABLE report_category_summaries (
  id BIGSERIAL PRIMARY KEY,
  daily_report_id BIGINT NOT NULL REFERENCES daily_reports(id) ON DELETE CASCADE,
  category_id BIGINT NULL REFERENCES categories(id) ON DELETE SET NULL,
  category_name_snapshot VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  revenue BIGINT NOT NULL DEFAULT 0,
  cost BIGINT NOT NULL DEFAULT 0,
  profit BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL,
  UNIQUE(daily_report_id, category_name_snapshot)
);

CREATE TABLE personal_access_tokens (
  id BIGSERIAL PRIMARY KEY,
  tokenable_type VARCHAR(255) NOT NULL,
  tokenable_id BIGINT NOT NULL,
  name TEXT NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  abilities TEXT NULL,
  last_used_at TIMESTAMPTZ NULL,
  expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NULL
);
CREATE INDEX personal_access_tokens_tokenable_idx ON personal_access_tokens(tokenable_type, tokenable_id);
