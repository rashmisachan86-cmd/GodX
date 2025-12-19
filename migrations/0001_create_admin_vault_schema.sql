CREATE TABLE admin_vault (
    id SERIAL PRIMARY KEY,
    secret_key BYTEA NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_secret_key UNIQUE (secret_key)
);

CREATE INDEX idx_admin_vault_created_at ON admin_vault (created_at);