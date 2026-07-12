import { NextRequest, NextResponse } from 'next/server'
import { verifyJwt } from '@/lib/supabase/jwt'

export async function GET(req: NextRequest) {
  const sessionCookie = req.cookies.get('portal_session')?.value

  if (!sessionCookie) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  }

  const jwtSecret =
    process.env.JWT_SECRET || 'secure-fallback-secret-for-dz-palm-portal-2026'

  const payload = await verifyJwt(sessionCookie, jwtSecret)

  if (!payload) {
    return NextResponse.json({ error: 'SESSION_EXPIRED' }, { status: 401 })
  }

  return NextResponse.json({
    id: payload.client_id as string,
    name: payload.client_name as string,
    project_name: payload.project_name as string,
  })
}
