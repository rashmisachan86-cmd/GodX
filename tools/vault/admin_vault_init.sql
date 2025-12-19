CREATE TABLE admin_vault (
    id SERIAL PRIMARY KEY,
    secret_key VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION init_admin_vault() RETURNS VOID AS $$
BEGIN
    INSERT INTO admin_vault (secret_key) VALUES ('your-initial-secret-key');
END;
$$ LANGUAGE plpgsql;

-- Call the initialization function
SELECT init_admin_vault();