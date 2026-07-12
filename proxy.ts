import { NextRequest, NextResponse } from 'next/server'
import { verifyJwt } from './lib/supabase/jwt'

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Only protect portal pages (but not the auth API endpoint itself)
  if (pathname.startsWith('/portal')) {
    const sessionCookie = req.cookies.get('portal_session')?.value

    if (!sessionCookie) {
      // Redirect to homepage with login modal trigger
      const redirectUrl = req.nextUrl.clone()
      redirectUrl.pathname = '/'
      redirectUrl.search = '?login=required'
      return NextResponse.redirect(redirectUrl)
    }

    const jwtSecret =
      process.env.JWT_SECRET || 'secure-fallback-secret-for-dz-palm-portal-2026'

    // Verify the signed JWT
    const decoded = await verifyJwt(sessionCookie, jwtSecret)

    if (!decoded) {
      // Session is invalid or expired – clear cookie and redirect
      const redirectUrl = req.nextUrl.clone()
      redirectUrl.pathname = '/'
      redirectUrl.search = '?login=required'

      const response = NextResponse.redirect(redirectUrl)
      response.cookies.delete('portal_session')
      return response
    }
  }

  return NextResponse.next()
}

// Config to specify the matcher for proxy
export const config = {
  matcher: ['/portal/:path*'],
}
