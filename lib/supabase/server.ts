/**
 * lib/supabase/server.ts
 *
 * Two server-side Supabase client factories for the App Router:
 *
 *  1. createClient()
 *     ─ Standard cookie-aware server client (anon/publishable key + RLS).
 *     ─ Use in Server Components, Server Actions, and Route Handlers when you
 *       want per-user auth context forwarded via cookies.
 *     ─ Must be called inside a request scope (can access `cookies()`).
 *
 *  2. createServiceClient()
 *     ─ Elevated service-role client that BYPASSES RLS entirely.
 *     ─ Use ONLY in /app/api/portal/* Route Handlers after you have
 *       already validated the portal session server-side.
 *     ─ NEVER import or use this in Client Components or expose the key
 *       to the browser. The SUPABASE_SERVICE_ROLE_KEY env var intentionally
 *       has no NEXT_PUBLIC_ prefix so it is never bundled for the client.
 *
 * Docs reference:
 *   https://supabase.com/docs/guides/auth/server-side/creating-a-client
 */

import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

// ─── 1. Cookie-aware server client (respects RLS) ───────────────────────────

export async function createClient() {
  // next/headers cookies() must be awaited in Next.js App Router
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // setAll is called from Server Components where cookie writes are
            // not possible. The Proxy (middleware) handles the actual write.
          }
        },
      },
    },
  )
}

// ─── 2. Service-role client (bypasses RLS) ──────────────────────────────────

/**
 * Returns a Supabase admin client that uses the service-role key.
 *
 * Call this ONLY inside server-side Route Handlers (/app/api/portal/*) after
 * you have independently verified that the requester holds a valid portal
 * session (e.g. matching hashed access code stored in an httpOnly cookie or
 * verified JWT).
 *
 * Example:
 *   // app/api/portal/clients/route.ts
 *   import { createServiceClient } from '@/lib/supabase/server'
 *
 *   export async function GET() {
 *     // 1. Verify portal session first …
 *     // 2. Then query with elevated permissions:
 *     const supabase = createServiceClient()
 *     const { data } = await supabase.from('clients').select('*')
 *     return Response.json(data)
 *   }
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error(
      '[createServiceClient] Missing NEXT_PUBLIC_SUPABASE_URL or ' +
        'SUPABASE_SERVICE_ROLE_KEY environment variables. ' +
        'Never use this client in browser code.',
    )
  }

  // auth.persistSession: false ensures no session state is cached server-side.
  // autoRefreshToken: false prevents background refresh on a short-lived handler.
  return createSupabaseClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
