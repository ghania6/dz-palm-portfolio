-- =============================================================
-- Migration: contact_submissions
-- Stores public contact form submissions for the SYSTEM_INITIATE
-- form. RLS is enabled but all direct writes are denied; inserts
-- go through the server-side Route Handler using the service-role
-- client which bypasses RLS.
-- =============================================================

CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_name     text NOT NULL,
  email            text NOT NULL,
  deployment_type  text NOT NULL,
  resource_alloc   text NOT NULL,
  additional_notes text,
  status           text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Force RLS for table owners too (matches existing migration pattern)
ALTER TABLE public.contact_submissions FORCE ROW LEVEL SECURITY;

-- Deny all direct access for anon and authenticated roles.
-- The service-role client (used by the Route Handler) bypasses RLS.
CREATE POLICY "Deny all direct access to contact_submissions"
  ON public.contact_submissions
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- Index for admin queries by status / recency
CREATE INDEX IF NOT EXISTS idx_contact_submissions_status
  ON public.contact_submissions (status, created_at DESC);
