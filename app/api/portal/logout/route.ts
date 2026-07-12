import { NextResponse } from 'next/server'

export async function POST() {
  const response = NextResponse.json({ success: true, redirect: '/' })

  // Clear the session cookie by setting maxAge to 0
  response.cookies.set('portal_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  })

  return response
}
