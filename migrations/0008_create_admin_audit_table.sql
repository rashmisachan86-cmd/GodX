-- migrations/0008_create_admin_audit_table.sql
CREATE TABLE IF NOT EXISTS public.admin_audit (
  id SERIAL PRIMARY KEY,
  admin_id UUID NULL,
  action TEXT NOT NULL,
  target JSONB NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created_at ON public.admin_audit (created_at);
