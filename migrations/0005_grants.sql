-- Create minimal DB roles and limit access to sensitive columns
-- NOTE: Change passwords / role names to match your security policy.

-- create app_role (login) if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_role') THEN
    CREATE ROLE app_role LOGIN PASSWORD 'changeme';
  END IF;
END$$;

-- create vault_reader role (no login, used to grant vault-only read permission)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vault_reader') THEN
    CREATE ROLE vault_reader NOINHERIT;
  END IF;
END$$;

-- Restrict public access to admin_vault schema and keys
REVOKE ALL ON SCHEMA admin_vault FROM PUBLIC;
GRANT USAGE ON SCHEMA admin_vault TO vault_reader;
GRANT SELECT ON admin_vault.keys TO vault_reader;

-- App role: allow connect and schema usage
GRANT CONNECT ON DATABASE current_database() TO app_role;
GRANT USAGE ON SCHEMA public TO app_role;

-- Grant app_role only necessary table privileges. Avoid granting access to raw admin copies.
-- For messages: expose non-sensitive columns to general SELECT; allow INSERT/UPDATE as needed.
GRANT SELECT (id, convo_id, sender_id, recipient_id, created_at, recipient_deleted_at, admin_deleted_at, data_key_id)
  ON public.messages TO app_role;

GRANT INSERT (convo_id, sender_id, recipient_id, encrypted_payload, data_key_id, admin_encrypted_copy, created_at)
  ON public.messages TO app_role;

GRANT UPDATE (recipient_deleted_at, admin_deleted_at) ON public.messages TO app_role;

-- Grant app_role on other application tables
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sessions TO app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO app_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO app_role;

-- Ensure public role is not leaking sensitive columns
REVOKE ALL ON public.messages FROM PUBLIC;
-- (Public now only has the limited SELECT columns above via app_role grant)

-- Notes:
-- - vault_reader should be assigned only to admin processes that need to inspect wrapped keys.
-- - app_role should be used by application servers; keep its password rotated.