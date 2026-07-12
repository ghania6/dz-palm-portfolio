/**
 * lib/supabase/config.ts
 *
 * Check if the Supabase integration environment variables are configured with actual
 * service-role credentials rather than placeholders or anon keys.
 *
 * If false, Route Handlers fall back to "Offline/Sandbox Mode" so the client portal
 * can be verified visually and interactively without a live database.
 *
 * Detection strategy: decode the JWT payload of SUPABASE_SERVICE_ROLE_KEY (no
 * signature verification — we only need the "role" claim) and confirm it equals
 * "service_role".  This is robust across any Supabase project and avoids fragile
 * hardcoded string comparisons.
 */

/**
 * Decode the payload section of a JWT and return the value of the "role" claim,
 * or null if the token is not a valid JWT or decoding fails.
 *
 * We deliberately do NOT verify the signature here — we're only doing a sanity
 * check on the key type, not authenticating a request.
 */
function getJwtRole(token: string): string | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    // Base64url → Base64 → UTF-8 string
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'))
    return typeof payload.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  // (a) Both vars must be present and non-empty
  if (!url || !key) return false

  // (a) URL must parse as a valid https URL
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return false
  } catch {
    return false
  }

  // (b) Key must be present (already checked above)

  // (c) The JWT "role" claim must be exactly "service_role".
  //     An anon key has role === "anon" — catching that here is the real fix.
  const role = getJwtRole(key)
  if (role !== 'service_role') return false

  return true
}
