/**
 * lib/supabase/jwt.ts
 *
 * Universal Web Crypto-based JWT helper.
 * Works seamlessly in both Node.js (Route Handlers) and Edge Runtime (Next.js Middleware).
 * Offers zero-dependency HMAC SHA-256 sign and verify.
 */

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder()
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

/**
 * Signs a payload with HS256 JWT using Web Crypto API.
 */
export async function signJwt(
  payload: Record<string, any>,
  secret: string,
  expiresInSeconds: number,
): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' }
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds
  const fullPayload = { ...payload, exp }

  const encodedHeader = btoa(JSON.stringify(header))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
  const encodedPayload = btoa(JSON.stringify(fullPayload))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  const signatureInput = `${encodedHeader}.${encodedPayload}`
  const key = await getCryptoKey(secret)
  const enc = new TextEncoder()
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(signatureInput),
  )

  const encodedSignature = btoa(
    String.fromCharCode(...new Uint8Array(sigBuffer)),
  )
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${signatureInput}.${encodedSignature}`
}

/**
 * Verifies a HS256 JWT using Web Crypto API.
 * Returns the decoded payload if valid and not expired, otherwise null.
 */
export async function verifyJwt(
  token: string,
  secret: string,
): Promise<Record<string, any> | null> {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    const [encodedHeader, encodedPayload, encodedSignature] = parts
    const signatureInput = `${encodedHeader}.${encodedPayload}`

    // Reconstruct signature buffer from base64url
    const sigBinary = atob(encodedSignature.replace(/-/g, '+').replace(/_/g, '/'))
    const sigBuffer = new Uint8Array(sigBinary.length)
    for (let i = 0; i < sigBinary.length; i++) {
      sigBuffer[i] = sigBinary.charCodeAt(i)
    }

    const key = await getCryptoKey(secret)
    const enc = new TextEncoder()
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBuffer,
      enc.encode(signatureInput),
    )

    if (!isValid) return null

    const payloadJson = atob(encodedPayload.replace(/-/g, '+').replace(/_/g, '/'))
    const payload = JSON.parse(payloadJson)

    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null // Expired
    }

    return payload
  } catch {
    return null
  }
}
