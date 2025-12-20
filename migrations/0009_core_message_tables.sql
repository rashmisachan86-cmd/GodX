-- migrations/0009_core_message_tables.sql
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by INTEGER NOT NULL, -- Changed to INTEGER
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conversation_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL, -- Changed to INTEGER
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL, -- Changed to INTEGER
  recipient_id INTEGER NOT NULL, -- Changed to INTEGER
  encrypted_payload BYTEA NOT NULL,
  admin_encrypted_copy BYTEA NOT NULL,
  data_key_id TEXT NOT NULL,
  recipient_deleted_at TIMESTAMP WITH TIME ZONE NULL,
  sender_deleted_at TIMESTAMP WITH TIME ZONE NULL, -- Added/Fixed for sender delete logic
  admin_deleted_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT not_both_deleted CHECK (NOT (recipient_deleted_at IS NOT NULL AND admin_deleted_at IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_not_deleted ON public.messages(recipient_id) WHERE recipient_deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  file_key TEXT NOT NULL,
  filename TEXT,
  mime_type TEXT,
  size_bytes BIGINT,
  recipient_deleted_at TIMESTAMP WITH TIME ZONE NULL,
  admin_deleted_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_attachments_recipient_not_deleted ON public.attachments(recipient_deleted_at) WHERE recipient_deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER NOT NULL, -- Changed to INTEGER
  refresh_token_hash TEXT NOT NULL UNIQUE,
  ip_address INET,
  user_agent TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);

CREATE TABLE IF NOT EXISTS public.screenshot_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  target_user INTEGER NOT NULL, -- Changed to INTEGER
  event_type VARCHAR(50) NOT NULL,
  score FLOAT DEFAULT 0.0,
  handled BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_screenshot_events_target_user ON public.screenshot_events(target_user);
