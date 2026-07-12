/**
 * lib/supabase/client.ts
 *
 * Browser (Client Component) Supabase client.
 *
 * Usage:
 *   'use client'
 *   import { createClient } from '@/lib/supabase/client'
 *   const supabase = createClient()
 *
 * createBrowserClient automatically applies a singleton pattern,
 * so calling this function multiple times is safe and cheap.
 *
 * ⚠️  This client uses the anon/publishable key and is subject to RLS.
 *     For the client portal, all sensitive data access goes through
 *     /app/api/portal/* Route Handlers (which use the service-role client).
 *     Do NOT use this client to query portal tables directly from the browser.
 */

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
}
