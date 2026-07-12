import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { createServiceClient } from '@/lib/supabase/server'
import { signJwt } from '@/lib/supabase/jwt'

// In-memory rate limiting map
// Keys: IP addresses, Values: { attempts, resetTime }
interface RateLimitRecord {
  attempts: number
  resetTime: number
}
const rateLimitMap = new Map<string, RateLimitRecord>()

// Simple cleanup function to prevent memory leaks
let lastCleanup = Date.now()
function cleanupRateLimits() {
  const now = Date.now()
  if (now - lastCleanup > 15 * 60 * 1000) {
    for (const [ip, record] of rateLimitMap.entries()) {
      if (now > record.resetTime) {
        rateLimitMap.delete(ip)
      }
    }
    lastCleanup = now
  }
}

function checkRateLimit(ip: string): boolean {
  cleanupRateLimits()
  const now = Date.now()
  const record = rateLimitMap.get(ip)

  if (!record) {
    rateLimitMap.set(ip, {
      attempts: 1,
      resetTime: now + 15 * 60 * 1000, // 15 minutes window
    })
    return true
  }

  if (now > record.resetTime) {
    // Reset window if it has expired
    record.attempts = 1
    record.resetTime = now + 15 * 60 * 1000
    return true
  }

  record.attempts++
  if (record.attempts > 5) {
    return false // Rate limit exceeded
  }

  return true
}

export async function POST(req: NextRequest) {
  const startTime = Date.now()

  // Get user IP address
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'

  // Apply Rate Limiting
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'RATE_LIMIT_EXCEEDED' },
      { status: 429 },
    )
  }

  try {
    const { code } = await req.json()

    if (!code || typeof code !== 'string') {
      return paddedResponse({ error: 'ACCESS_CODE_INVALID' }, 401, startTime)
    }

    // Hash the input code using SHA-256 (hex format)
    const hashedCode = createHash('sha256').update(code).digest('hex')

    let client = null

    const { isSupabaseConfigured } = require('@/lib/supabase/config')
    // TEMP: remove after confirming isSupabaseConfigured() returns true
    console.log('[portal/auth] isSupabaseConfigured():', isSupabaseConfigured())
    if (!isSupabaseConfigured()) {
      // Offline/Sandbox Mode: Authenticate any request using TEST-1234 or matching code format
      if (code.toUpperCase() === 'TEST-1234' || /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code.toUpperCase())) {
        client = {
          id: '00000000-0000-0000-0000-000000000000',
          name: 'Sandbox Client',
          project_name: 'Anti-Gravity Sandbox',
        }
      }
    } else {
      // Query clients table via the Supabase service-role client
      const supabase = createServiceClient()
      const { data, error } = await supabase
        .from('clients')
        .select('id, name, project_name')
        .eq('access_code_hash', hashedCode)
        .eq('status', 'active') // Only allow active clients
        .maybeSingle()

      if (!error && data) {
        client = data
      }
    }

    if (!client) {
      return paddedResponse({ error: 'ACCESS_CODE_INVALID' }, 401, startTime)
    }

    // Generate a signed session JWT
    const jwtSecret =
      process.env.JWT_SECRET || 'secure-fallback-secret-for-dz-palm-portal-2026'
    const payload = {
      client_id: client.id,
      client_name: client.name,
      project_name: client.project_name,
    }
    
    // Expires in 7 days (7 * 24 * 60 * 60 seconds)
    const token = await signJwt(payload, jwtSecret, 7 * 24 * 60 * 60)

    // Set signed cookie
    const response = NextResponse.json({ success: true, redirect: '/portal' })
    response.cookies.set('portal_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
      path: '/',
    })

    return response
  } catch (err) {
    return paddedResponse({ error: 'SERVER_ERROR' }, 500, startTime)
  }
}

/**
 * Padded response utility to prevent timing analysis attacks.
 * Guarantees a minimum request execution time of 500ms.
 */
async function paddedResponse(
  body: Record<string, any>,
  status: number,
  startTime: number,
) {
  const elapsed = Date.now() - startTime
  if (elapsed < 500) {
    await new Promise((resolve) => setTimeout(resolve, 500 - elapsed))
  }
  return NextResponse.json(body, { status })
}
