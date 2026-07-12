-- =============================================================================
-- Client Portal – Database Migration
-- Project: ksndpsxfrhmxshdofdkt (dz-palm-portfolio)
-- Run this entire file in: Supabase Dashboard → SQL Editor
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Extensions (safe to run multiple times)
-- ---------------------------------------------------------------------------
-- pgcrypto gives us gen_random_uuid() on older Postgres; on PG 13+ it is
-- available natively via the standard gen_random_uuid() function, but adding
-- the extension is harmless.
CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- ---------------------------------------------------------------------------
-- 1. TABLE: clients
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clients (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text        NOT NULL,
  email            text        NOT NULL,
  -- Store only the hash (SHA-256 hex or bcrypt).  The raw access code is
  -- NEVER persisted. Verify by hashing the submitted code server-side and
  -- comparing with constant-time equality.
  access_code_hash text        NOT NULL,
  project_name     text        NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  -- 'active' | 'paused' | 'completed'
  status           text        NOT NULL DEFAULT 'active',

  CONSTRAINT clients_status_check
    CHECK (status IN ('active', 'paused', 'completed'))
);

COMMENT ON TABLE  public.clients                  IS 'One row per portal client/project.';
COMMENT ON COLUMN public.clients.access_code_hash IS 'SHA-256 (hex) or bcrypt hash of the one-time portal access code. Never store the raw code.';
COMMENT ON COLUMN public.clients.status           IS 'Lifecycle state: active | paused | completed';


-- ---------------------------------------------------------------------------
-- 2. TABLE: meetings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.meetings (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id      uuid        NOT NULL REFERENCES public.clients (id) ON DELETE CASCADE,
  requested_date date        NOT NULL,
  requested_time time        NOT NULL,
  -- 'pending' | 'confirmed' | 'declined' | 'done'
  status         text        NOT NULL DEFAULT 'pending',
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT meetings_status_check
    CHECK (status IN ('pending', 'confirmed', 'declined', 'done'))
);

CREATE INDEX IF NOT EXISTS meetings_client_id_idx ON public.meetings (client_id);

COMMENT ON TABLE  public.meetings        IS 'Meeting requests made by or for a client.';
COMMENT ON COLUMN public.meetings.status IS 'Lifecycle state: pending | confirmed | declined | done';


-- ---------------------------------------------------------------------------
-- 3. TABLE: client_notes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.client_notes (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id  uuid        NOT NULL REFERENCES public.clients (id) ON DELETE CASCADE,
  content    text        NOT NULL,
  -- Highlight colour for the "decorate" UI feature.
  -- Values: 'default' | 'yellow' | 'green' | 'red' | 'blue'
  color_tag  text        NOT NULL DEFAULT 'default',
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT client_notes_color_tag_check
    CHECK (color_tag IN ('default', 'yellow', 'green', 'red', 'blue'))
);

CREATE INDEX IF NOT EXISTS client_notes_client_id_idx ON public.client_notes (client_id);

COMMENT ON TABLE  public.client_notes           IS 'Notes (with optional highlight colour) attached to a client.';
COMMENT ON COLUMN public.client_notes.color_tag IS 'UI highlight colour: default | yellow | green | red | blue';


-- ---------------------------------------------------------------------------
-- 4. TABLE: project_screenshots
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_screenshots (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   uuid        NOT NULL REFERENCES public.clients (id) ON DELETE CASCADE,
  -- Public URL from Supabase Storage bucket "project-screenshots"
  image_url   text        NOT NULL,
  caption     text,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS project_screenshots_client_id_idx
  ON public.project_screenshots (client_id);

COMMENT ON TABLE  public.project_screenshots           IS 'Project progress screenshots uploaded per client.';
COMMENT ON COLUMN public.project_screenshots.image_url IS 'Public URL from Supabase Storage bucket "project-screenshots".';


-- =============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
--
-- Strategy: "deny-all from the client, allow-all from the server".
--
-- The portal does NOT use Supabase Auth (no JWT user claims).  Instead,
-- access is validated by server-side Route Handlers using the service-role
-- key, which bypasses RLS entirely.  The RLS policies below therefore lock
-- every table down so that:
--
--   • Anon (browser) requests  → BLOCKED on all operations
--   • Authenticated user JWTs  → BLOCKED (no Supabase Auth users exist for
--                                 portal clients, so this never applies)
--   • Service-role key          → ALWAYS bypasses RLS (Supabase built-in)
--
-- This means: if a bug accidentally exposes the anon client to a portal table,
-- the browser receives zero data.  All reads/writes go through
-- /app/api/portal/* Route Handlers that call createServiceClient().
-- =============================================================================

-- Enable RLS ──────────────────────────────────────────────────────────────────
ALTER TABLE public.clients             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_notes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_screenshots ENABLE ROW LEVEL SECURITY;

-- Force RLS even for table owners (extra safety) ──────────────────────────────
ALTER TABLE public.clients             FORCE ROW LEVEL SECURITY;
ALTER TABLE public.meetings            FORCE ROW LEVEL SECURITY;
ALTER TABLE public.client_notes        FORCE ROW LEVEL SECURITY;
ALTER TABLE public.project_screenshots FORCE ROW LEVEL SECURITY;

-- Drop any pre-existing policies so re-running this migration is idempotent ───
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM   pg_policies
    WHERE  schemaname = 'public'
    AND    tablename IN ('clients','meetings','client_notes','project_screenshots')
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      r.policyname, r.schemaname, r.tablename
    );
  END LOOP;
END;
$$;

-- "Deny all" policies ─────────────────────────────────────────────────────────
-- One blanket USING (false) policy per table suffices: any role that is NOT
-- the service role (which skips RLS) will match no rows and all writes fail.

CREATE POLICY "deny_all_anon_clients"
  ON public.clients
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

CREATE POLICY "deny_all_anon_meetings"
  ON public.meetings
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

CREATE POLICY "deny_all_anon_client_notes"
  ON public.client_notes
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

CREATE POLICY "deny_all_anon_project_screenshots"
  ON public.project_screenshots
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);


-- =============================================================================
-- 6. STORAGE BUCKET: project-screenshots
--
-- Create the bucket that holds screenshot images.
--
--   • Public read  → anyone with the public URL can view the image (suitable
--     for displaying in the portal UI without an auth token).
--   • Write (INSERT / UPDATE / DELETE) → BLOCKED for anon/authenticated roles.
--     Only the service-role key (used in Route Handlers) can upload/delete.
--
-- Run the INSERT only once; the ON CONFLICT clause makes re-runs safe.
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-screenshots',
  'project-screenshots',
  true,                          -- public read (GET object URLs work without a token)
  5242880,                       -- 5 MB per file (adjust to taste)
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE
  SET public             = EXCLUDED.public,
      file_size_limit    = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS – drop any pre-existing policies first (idempotent) ─────────────
DROP POLICY IF EXISTS "allow_public_read_screenshots"          ON storage.objects;
DROP POLICY IF EXISTS "deny_anon_insert_screenshots"           ON storage.objects;
DROP POLICY IF EXISTS "deny_anon_update_screenshots"           ON storage.objects;
DROP POLICY IF EXISTS "deny_anon_delete_screenshots"           ON storage.objects;

-- Public read: anyone may GET an object in this bucket ────────────────────────
CREATE POLICY "allow_public_read_screenshots"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'project-screenshots');

-- Deny anon writes (INSERT / UPDATE / DELETE) ─────────────────────────────────
CREATE POLICY "deny_anon_insert_screenshots"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

CREATE POLICY "deny_anon_update_screenshots"
  ON storage.objects
  FOR UPDATE
  TO anon, authenticated
  USING (false);

CREATE POLICY "deny_anon_delete_screenshots"
  ON storage.objects
  FOR DELETE
  TO anon, authenticated
  USING (false);

-- =============================================================================
-- Done!  Summary of what was created:
--
--  Tables (all with RLS "deny all for anon/authenticated"):
--    public.clients
--    public.meetings            → FK → clients.id (CASCADE DELETE)
--    public.client_notes        → FK → clients.id (CASCADE DELETE)
--    public.project_screenshots → FK → clients.id (CASCADE DELETE)
--
--  Storage bucket:
--    project-screenshots  (public read, write via service-role only)
--
--  Next steps:
--    1. Copy SUPABASE_SERVICE_ROLE_KEY from the Supabase Dashboard into
--       your .env.local (already has a placeholder).
--    2. Build Route Handlers under /app/api/portal/* that:
--         a. Validate the portal session (compare hashed access code).
--         b. Call createServiceClient() from lib/supabase/server.ts.
--         c. Query the tables and return JSON.
-- =============================================================================
