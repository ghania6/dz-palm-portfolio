import { NextRequest, NextResponse } from 'next/server'
import { verifyJwt } from '@/lib/supabase/jwt'
import { createServiceClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

async function getClientId(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get('portal_session')?.value
  if (!token) return null
  const secret =
    process.env.JWT_SECRET || 'secure-fallback-secret-for-dz-palm-portal-2026'
  const payload = await verifyJwt(token, secret)
  return (payload?.client_id as string) ?? null
}

const sandboxScreenshots = [
  {
    id: 'mock-shot-1',
    image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    caption: 'GLSL Shader composition draft showing anti-gravity displacement grid.',
    uploaded_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
  },
  {
    id: 'mock-shot-2',
    image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80',
    caption: 'Terminal auth prompt logic wireframe with constant-time response pads.',
    uploaded_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
  },
]

// ─── GET — list client's project screenshots ──────────────────────────────────
export async function GET(req: NextRequest) {
  const clientId = await getClientId(req)
  if (!clientId)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ screenshots: sandboxScreenshots })
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('project_screenshots')
    .select('id, image_url, caption, uploaded_at')
    .eq('client_id', clientId)
    .order('uploaded_at', { ascending: false })

  if (error) {
    console.error('[screenshots GET]', error.message)
    return NextResponse.json({ error: 'FETCH_FAILED' }, { status: 500 })
  }

  return NextResponse.json({ screenshots: data ?? [] })
}
