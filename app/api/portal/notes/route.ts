import { NextRequest, NextResponse } from 'next/server'
import { verifyJwt } from '@/lib/supabase/jwt'
import { createServiceClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const COLOR_TAGS = ['default', 'yellow', 'green', 'red', 'blue'] as const
type ColorTag = (typeof COLOR_TAGS)[number]

async function getClientId(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get('portal_session')?.value
  if (!token) return null
  const secret =
    process.env.JWT_SECRET || 'secure-fallback-secret-for-dz-palm-portal-2026'
  const payload = await verifyJwt(token, secret)
  return (payload?.client_id as string) ?? null
}

interface SandboxNote {
  id: string
  content: string
  color_tag: ColorTag
  created_at: string
}

let sandboxNotes: SandboxNote[] = [
  {
    id: 'mock-note-1',
    content: 'The terminal overlay has a fantastic grain pattern. Can we try a gold color scheme for some parts?',
    color_tag: 'yellow',
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
  },
  {
    id: 'mock-note-2',
    content: "Initial performance on mobile seems stable, but let's keep testing the three.js memory leaks.",
    color_tag: 'green',
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
  },
]

// ─── GET — list client's notes (reverse-chron) ────────────────────────────────
export async function GET(req: NextRequest) {
  const clientId = await getClientId(req)
  if (!clientId)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  if (!isSupabaseConfigured()) {
    // Return sandbox notes sorted descending by created_at
    const sorted = [...sandboxNotes].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    )
    return NextResponse.json({ notes: sorted })
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('client_notes')
    .select('id, content, color_tag, created_at')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[notes GET]', error.message)
    return NextResponse.json({ error: 'FETCH_FAILED' }, { status: 500 })
  }

  return NextResponse.json({ notes: data ?? [] })
}

// ─── POST — create a new note ─────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const clientId = await getClientId(req)
  if (!clientId)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  let body: { content?: string; color_tag?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'INVALID_BODY' }, { status: 400 })
  }

  const content = body.content?.trim()
  if (!content || content.length === 0)
    return NextResponse.json({ error: 'CONTENT_REQUIRED' }, { status: 400 })
  if (content.length > 2000)
    return NextResponse.json({ error: 'CONTENT_TOO_LONG' }, { status: 400 })

  const color_tag: ColorTag = COLOR_TAGS.includes(body.color_tag as ColorTag)
    ? (body.color_tag as ColorTag)
    : 'default'

  if (!isSupabaseConfigured()) {
    const newNote: SandboxNote = {
      id: 'mock-note-' + Math.random().toString(36).substr(2, 9),
      content,
      color_tag,
      created_at: new Date().toISOString(),
    }
    sandboxNotes.push(newNote)
    return NextResponse.json({ note: newNote }, { status: 201 })
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('client_notes')
    .insert({ client_id: clientId, content, color_tag })
    .select('id, content, color_tag, created_at')
    .single()

  if (error) {
    console.error('[notes POST]', error.message)
    return NextResponse.json({ error: 'INSERT_FAILED' }, { status: 500 })
  }

  return NextResponse.json({ note: data }, { status: 201 })
}
