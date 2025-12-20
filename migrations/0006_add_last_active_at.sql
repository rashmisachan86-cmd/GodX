-- migrations/0006_add_last_active_at.sql
ALTER TABLE IF EXISTS users
ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP;
