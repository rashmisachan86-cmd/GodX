-- Idempotent grants migration that only touches objects if they exist.

-- create app_role (login) if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_role') THEN
    CREATE ROLE app_role LOGIN PASSWORD 'changeme';
  END IF;
END$$;

-- create vault_reader role (no login)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vault_reader') THEN
    CREATE ROLE vault_reader NOINHERIT;
  END IF;
END$$;

-- Only modify admin_vault schema if it exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'admin_vault') THEN
    -- Restrict admin_vault schema and grant vault_reader minimal read access
    EXECUTE 'REVOKE ALL ON SCHEMA admin_vault FROM PUBLIC';
    EXECUTE 'GRANT USAGE ON SCHEMA admin_vault TO vault_reader';

    IF to_regclass('admin_vault.keys') IS NOT NULL THEN
      EXECUTE 'GRANT SELECT ON admin_vault.keys TO vault_reader';
    END IF;
  END IF;
END$$ LANGUAGE plpgsql;

-- Grant connect & public schema usage to app_role (dynamic for current DB)
DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO app_role', current_database());
  EXECUTE 'GRANT USAGE ON SCHEMA public TO app_role';
END$$ LANGUAGE plpgsql;

-- Grant permissions to app_role only if the target tables exist
DO $$
BEGIN
  IF to_regclass('public.messages') IS NOT NULL THEN
    EXECUTE 'GRANT SELECT (id, convo_id, sender_id, recipient_id, created_at, recipient_deleted_at, admin_deleted_at, data_key_id) ON public.messages TO app_role';
    EXECUTE 'GRANT INSERT (convo_id, sender_id, recipient_id, encrypted_payload, data_key_id, admin_encrypted_copy, created_at) ON public.messages TO app_role';
    EXECUTE 'GRANT UPDATE (recipient_deleted_at, admin_deleted_at) ON public.messages TO app_role';
    EXECUTE 'REVOKE ALL ON public.messages FROM PUBLIC';
  END IF;

  IF to_regclass('public.users') IS NOT NULL THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO app_role';
  END IF;

  IF to_regclass('public.sessions') IS NOT NULL THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.sessions TO app_role';
  END IF;

  IF to_regclass('public.conversations') IS NOT NULL THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO app_role';
  END IF;

  IF to_regclass('public.media') IS NOT NULL THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO app_role';
  END IF;
END$$ LANGUAGE plpgsql;