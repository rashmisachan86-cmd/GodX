-- migrations/0010_admin_vault_functions.sql
CREATE SCHEMA IF NOT EXISTS admin_vault;

CREATE OR REPLACE FUNCTION admin_vault.wipe_recipient_messages(user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, admin_vault, pg_temp
AS $$
BEGIN
  UPDATE public.messages 
  SET recipient_deleted_at = now()
  WHERE recipient_id = user_id AND recipient_deleted_at IS NULL;

  UPDATE public.attachments
  SET recipient_deleted_at = now()
  WHERE message_id IN (
    SELECT id FROM public.messages WHERE recipient_id = user_id
  )
  AND recipient_deleted_at IS NULL;

  INSERT INTO public.admin_audit (admin_id, action, target, created_at)
  VALUES (NULL, 'wipe_recipient_messages', jsonb_build_object('user_id', user_id), now())
  ON CONFLICT DO NOTHING;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'admin_vault.wipe_recipient_messages error for user %: %', user_id, SQLERRM;
END;
$$;

CREATE OR REPLACE FUNCTION admin_vault.invalidate_user_sessions(user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, admin_vault, pg_temp
AS $$
BEGIN
  DELETE FROM public.sessions WHERE user_id = user_id;

  INSERT INTO public.admin_audit (admin_id, action, target, created_at)
  VALUES (NULL, 'invalidate_user_sessions', jsonb_build_object('user_id', user_id), now())
  ON CONFLICT DO NOTHING;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'admin_vault.invalidate_user_sessions error for user %: %', user_id, SQLERRM;
END;
$$;

CREATE OR REPLACE FUNCTION admin_vault.mark_screenshot_handled(event_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, admin_vault, pg_temp
AS $$
BEGIN
  UPDATE public.screenshot_events SET handled = true WHERE id = event_id;
END;
$$;
