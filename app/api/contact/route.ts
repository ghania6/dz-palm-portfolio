import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

// ── Rate limiting (same pattern as portal/auth) ────────────────
interface RateLimitRecord { attempts: number; resetTime: number }
const rateLimitMap = new Map<string, RateLimitRecord>()
let lastCleanup = Date.now()

function cleanupRateLimits() {
  const now = Date.now()
  if (now - lastCleanup > 15 * 60 * 1000) {
    for (const [ip, record] of rateLimitMap.entries()) {
      if (now > record.resetTime) rateLimitMap.delete(ip)
    }
    lastCleanup = now
  }
}

function checkRateLimit(ip: string): boolean {
  cleanupRateLimits()
  const now = Date.now()
  const record = rateLimitMap.get(ip)

  if (!record) {
    rateLimitMap.set(ip, { attempts: 1, resetTime: now + 15 * 60 * 1000 })
    return true
  }
  if (now > record.resetTime) {
    record.attempts = 1
    record.resetTime = now + 15 * 60 * 1000
    return true
  }
  record.attempts++
  return record.attempts <= 5
}

// ── Validation ─────────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_DEPLOYMENT = ['E-COMMERCE', 'WEB_APP', 'CREATIVE_PORTFOLIO', 'SAAS_PLATFORM'] as const
const VALID_BUDGET = ['< $1,000', '$1,000 - $5,000', '$5,000+'] as const

// ── Padded response (prevents timing analysis) ─────────────────
async function paddedResponse(
  body: Record<string, unknown>,
  status: number,
  startTime: number,
) {
  const elapsed = Date.now() - startTime
  if (elapsed < 500) await new Promise((r) => setTimeout(r, 500 - elapsed))
  return NextResponse.json(body, { status })
}

export async function POST(req: NextRequest) {
  const startTime = Date.now()

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'

  if (!checkRateLimit(ip)) {
    return paddedResponse({ error: 'RATE_LIMIT_EXCEEDED' }, 429, startTime)
  }

  try {
    const body = await req.json()
    const { partner_name, email, deployment_type, resource_allocation, additional_notes } = body ?? {}

    // ── Validate required fields ───────────────────────────────
    if (!partner_name || typeof partner_name !== 'string' || !partner_name.trim()) {
      return paddedResponse({ error: 'PARTNER_NAME_REQUIRED' }, 400, startTime)
    }
    if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return paddedResponse({ error: 'VALID_EMAIL_REQUIRED' }, 400, startTime)
    }
    if (!VALID_DEPLOYMENT.includes(deployment_type)) {
      return paddedResponse({ error: 'INVALID_DEPLOYMENT_TYPE' }, 400, startTime)
    }
    if (!VALID_BUDGET.includes(resource_allocation)) {
      return paddedResponse({ error: 'INVALID_RESOURCE_ALLOCATION' }, 400, startTime)
    }

    // ── Sanitize ───────────────────────────────────────────────
    const record = {
      partner_name: partner_name.trim(),
      email: email.trim().toLowerCase(),
      deployment_type,
      resource_alloc: resource_allocation,
      additional_notes: (typeof additional_notes === 'string' && additional_notes.trim()) || null,
    }

    // ── Insert ─────────────────────────────────────────────────
    if (!isSupabaseConfigured()) {
      // Offline / sandbox mode — return success without DB write
      console.log('[api/contact] Supabase not configured — storing in-memory only:', record)
      return paddedResponse({ success: true, mode: 'sandbox' }, 200, startTime)
    }

    const supabase = createServiceClient()
    const { error } = await supabase.from('contact_submissions').insert(record)

    if (error) {
      console.error('[api/contact] Supabase insert error:', error.message)
      return paddedResponse({ error: 'SUBMISSION_FAILED' }, 500, startTime)
    }

    return paddedResponse({ success: true }, 200, startTime)
  } catch (err) {
    console.error('[api/contact] Unexpected error:', err)
    return paddedResponse({ error: 'SERVER_ERROR' }, 500, startTime)
  }
}
