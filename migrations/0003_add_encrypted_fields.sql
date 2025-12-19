ALTER TABLE users
ADD COLUMN encrypted_email BYTEA,
ADD COLUMN encrypted_phone BYTEA;

CREATE INDEX idx_encrypted_email ON users(encrypted_email);
CREATE INDEX idx_encrypted_phone ON users(encrypted_phone);