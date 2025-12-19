-- Triggers and helper functions (idempotent, safe)
-- NOTE: PostgreSQL does NOT support SELECT triggers. Decryption on read must be
-- handled by the application or via explicit SECURITY DEFINER functions / views.
-- These trigger stubs are NO-OP placeholders so DB-level triggers do not break migrations.
-- Real encryption/decryption must be performed in the app using unwrapped keys from KMS/HSM.

-- Drop any old triggers (safe if not present)
DROP TRIGGER IF EXISTS before_insert_users ON users;
DROP TRIGGER IF EXISTS before_update_users ON users;
DROP TRIGGER IF EXISTS before_delete_users ON users;

-- Placeholder trigger function for encrypting fields on INSERT/UPDATE.
-- Intentionally a NO-OP: application must perform encryption before INSERT/UPDATE
-- using the proper per-conversation / per-field keys from KMS.
CREATE OR REPLACE FUNCTION public.encrypt_field()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- No automatic encryption in DB to avoid keeping plaintext keys in DB.
  -- If you want DB-side encryption, replace this implementation to call
  -- admin_vault.encrypt_bytes(...) after securely unwrapping keys in server memory.
  RETURN NEW;
END;
$$;

-- Optional placeholder trigger function for log/side-effects on DELETE.
CREATE OR REPLACE FUNCTION public.after_delete_user()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Placeholder: can insert audit row if needed.
  -- INSERT INTO admin_audit (admin_id, action, target, created_at)
  -- VALUES (NULL, 'user_deleted', jsonb_build_object('user_id', OLD.id), now());
  RETURN OLD;
END;
$$;

-- Create BEFORE INSERT/UPDATE triggers that call stub encrypt_field
CREATE TRIGGER before_insert_users
BEFORE INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION public.encrypt_field();

CREATE TRIGGER before_update_users
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION public.encrypt_field();

CREATE TRIGGER after_delete_users
AFTER DELETE ON users
FOR EACH ROW
EXECUTE FUNCTION public.after_delete_user();

-- Conditional grants / indexes: only touch messages/media if they already exist.
DO $$
BEGIN
  IF to_regclass('public.messages') IS NOT NULL THEN
    -- Avoid referencing non-existent table; use EXECUTE for safety
    EXECUTE 'REVOKE ALL ON public.messages FROM PUBLIC';
    EXECUTE 'GRANT SELECT (id, convo_id, sender_id, recipient_id, created_at, recipient_deleted_at, admin_deleted_at, data_key_id) ON public.messages TO PUBLIC';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_messages_recipient_not_deleted ON public.messages(recipient_id) WHERE recipient_deleted_at IS NULL';
  END IF;

  IF to_regclass('public.media') IS NOT NULL THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_media_recipient_not_deleted ON public.media(recipient_deleted_at) WHERE recipient_deleted_at IS NULL';
  END IF;
END;
$$ LANGUAGE plpgsql;