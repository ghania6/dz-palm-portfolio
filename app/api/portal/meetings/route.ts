import { NextRequest, NextResponse } from 'next/server'
import { verifyJwt } from '@/lib/supabase/jwt'
import { createServiceClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

/** Extract and verify the client_id from the session cookie — never from the request body. */
async function getClientId(req: NextRequest): Promise<string | null> {
  const sessionCookie = req.cookies.get('portal_session')?.value
  if (!sessionCookie) return null

  const jwtSecret =
    process.env.JWT_SECRET || 'secure-fallback-secret-for-dz-palm-portal-2026'
  const payload = await verifyJwt(sessionCookie, jwtSecret)
  return (payload?.client_id as string) ?? null
}

// In-memory store for Sandbox Mode mock meetings
interface SandboxMeeting {
  id: string
  requested_date: string
  requested_time: string
  status: 'pending' | 'confirmed' | 'declined' | 'done'
  notes: string | null
  created_at: string
}

let sandboxMeetings: SandboxMeeting[] = [
  {
    id: 'mock-meet-1',
    requested_date: '2026-07-15',
    requested_time: '11:00:00',
    status: 'confirmed',
    notes: 'Kick-off session to align on the anti-gravity visual engine parameters.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'mock-meet-2',
    requested_date: '2026-07-22',
    requested_time: '14:00:00',
    status: 'pending',
    notes: 'Reviewing the initial GLSL shader layouts and user feedback implementation.',
    created_at: new Date().toISOString(),
  },
]

// ─── GET /api/portal/meetings — list client's own meetings ───────────────────

export async function GET(req: NextRequest) {
  const clientId = await getClientId(req)
  if (!clientId) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  }

  if (!isSupabaseConfigured()) {
    // Return sandbox meetings sorted
    const sorted = [...sandboxMeetings].sort((a, b) =>
      a.requested_date.localeCompare(b.requested_date) ||
      a.requested_time.localeCompare(b.requested_time)
    )
    return NextResponse.json({ meetings: sorted })
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('meetings')
    .select('id, requested_date, requested_time, status, notes, created_at')
    .eq('client_id', clientId)
    .order('requested_date', { ascending: true })
    .order('requested_time', { ascending: true })

  if (error) {
    console.error('[meetings GET]', error.message)
    return NextResponse.json({ error: 'FETCH_FAILED' }, { status: 500 })
  }

  return NextResponse.json({ meetings: data ?? [] })
}

// ─── POST /api/portal/meetings — request a new meeting ───────────────────────

export async function POST(req: NextRequest) {
  const clientId = await getClientId(req)
  if (!clientId) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  }

  let body: { date?: string; time?: string; notes?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'INVALID_BODY' }, { status: 400 })
  }

  const { date, time, notes } = body

  // Validate required fields
  if (!date || !time) {
    return NextResponse.json(
      { error: 'DATE_AND_TIME_REQUIRED' },
      { status: 400 },
    )
  }

  // Validate date format (YYYY-MM-DD)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'INVALID_DATE_FORMAT' }, { status: 400 })
  }

  // Reject past dates
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const requested = new Date(date + 'T00:00:00')
  if (requested < today) {
    return NextResponse.json({ error: 'PAST_DATE_NOT_ALLOWED' }, { status: 400 })
  }

  // Reject weekends (0 = Sunday, 6 = Saturday)
  const dayOfWeek = requested.getDay()
  if (dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6) {
    return NextResponse.json(
      { error: 'WEEKENDS_AND_FRIDAYS_NOT_AVAILABLE' },
      { status: 400 },
    )
  }

  // Validate time slot (allowed static slots)
  const ALLOWED_TIMES = ['09:00', '11:00', '14:00', '16:00']
  if (!ALLOWED_TIMES.includes(time)) {
    return NextResponse.json({ error: 'INVALID_TIME_SLOT' }, { status: 400 })
  }

  if (!isSupabaseConfigured()) {
    // Add meeting to sandbox store
    const newMeet: SandboxMeeting = {
      id: 'mock-meet-' + Math.random().toString(36).substr(2, 9),
      requested_date: date,
      requested_time: time + ':00',
      status: 'pending',
      notes: notes?.trim() || null,
      created_at: new Date().toISOString(),
    }
    sandboxMeetings.push(newMeet)
    return NextResponse.json({ meeting: newMeet }, { status: 201 })
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('meetings')
    .insert({
      client_id: clientId,
      requested_date: date,
      requested_time: time + ':00', // store as HH:MM:SS
      notes: notes?.trim() || null,
      status: 'pending',
    })
    .select('id, requested_date, requested_time, status, notes, created_at')
    .single()

  if (error) {
    console.error('[meetings POST]', error.message)
    return NextResponse.json({ error: 'INSERT_FAILED' }, { status: 500 })
  }

  return NextResponse.json({ meeting: data }, { status: 201 })
}
