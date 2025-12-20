-- migrations/0007_create_admin_keys_table.sql
CREATE TABLE IF NOT EXISTS admin_keys (
  id SERIAL PRIMARY KEY,
  key_name TEXT NOT NULL UNIQUE,
  secret_value TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_admin_keys_key_name ON admin_keys (key_name);
