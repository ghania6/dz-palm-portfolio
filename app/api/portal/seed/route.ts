import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { createHash } from 'crypto'

export async function GET(req: NextRequest) {
  // Simple auth key to prevent unauthorized seeding in prod, though this is local dev
  const authHeader = req.nextUrl.searchParams.get('key')
  if (authHeader !== 'palmseed2026') {
    return NextResponse.json({ error: 'UNAUTHORIZED_SEEDER' }, { status: 401 })
  }

  const { isSupabaseConfigured } = require('@/lib/supabase/config')
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      success: true,
      mode: 'sandbox',
      message: 'Supabase credentials are not configured. Running in Offline Sandbox Mode. Use access code TEST-1234 to log in.',
      access_code: 'TEST-1234',
    })
  }

  const supabase = createServiceClient()
  const startTime = Date.now()

  try {
    // 1. Check/Create Client
    const testCode = 'TEST-1234'
    const hashedCode = createHash('sha256').update(testCode).digest('hex')

    let { data: client, error: fetchErr } = await supabase
      .from('clients')
      .select('*')
      .eq('access_code_hash', hashedCode)
      .maybeSingle()

    if (fetchErr) {
      return NextResponse.json({ error: 'FETCH_CLIENT_ERROR', details: fetchErr.message }, { status: 500 })
    }

    if (!client) {
      const { data: newClient, error: insertErr } = await supabase
        .from('clients')
        .insert({
          name: 'Test Client',
          email: 'test@example.com',
          access_code_hash: hashedCode,
          project_name: 'Anti-Gravity Portfolio Design',
          status: 'active',
        })
        .select('*')
        .single()

      if (insertErr) {
        return NextResponse.json({ error: 'INSERT_CLIENT_ERROR', details: insertErr.message }, { status: 500 })
      }
      client = newClient
    }

    // 2. Clear pre-existing test data to allow clean re-runs
    await supabase.from('meetings').delete().eq('client_id', client.id)
    await supabase.from('client_notes').delete().eq('client_id', client.id)
    await supabase.from('project_screenshots').delete().eq('client_id', client.id)

    // 3. Add Sample Meetings
    const { error: meetErr } = await supabase.from('meetings').insert([
      {
        client_id: client.id,
        requested_date: '2026-07-15',
        requested_time: '11:00:00',
        status: 'confirmed',
        notes: 'Kick-off session to align on the anti-gravity visual engine parameters.',
      },
      {
        client_id: client.id,
        requested_date: '2026-07-22',
        requested_time: '14:00:00',
        status: 'pending',
        notes: 'Reviewing the initial GLSL shader layouts and user feedback implementation.',
      },
    ])

    if (meetErr) {
      return NextResponse.json({ error: 'MEETINGS_SEED_ERROR', details: meetErr.message }, { status: 500 })
    }

    // 4. Add Sample Notes (Feedback)
    const { error: notesErr } = await supabase.from('client_notes').insert([
      {
        client_id: client.id,
        content: 'The terminal overlay has a fantastic grain pattern. Can we try a gold color scheme for some parts?',
        color_tag: 'yellow',
      },
      {
        client_id: client.id,
        content: 'Initial performance on mobile seems stable, but let\'s keep testing the three.js memory leaks.',
        color_tag: 'green',
      },
    ])

    if (notesErr) {
      return NextResponse.json({ error: 'NOTES_SEED_ERROR', details: notesErr.message }, { status: 500 })
    }

    // 5. Add Sample Progress Screenshots (using mock or public placeholder images for visual testing)
    const { error: shotsErr } = await supabase.from('project_screenshots').insert([
      {
        client_id: client.id,
        image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
        caption: 'GLSL Shader composition draft showing anti-gravity displacement grid.',
      },
      {
        client_id: client.id,
        image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80',
        caption: 'Terminal auth prompt logic wireframe with constant-time response pads.',
      },
    ])

    if (shotsErr) {
      return NextResponse.json({ error: 'SCREENSHOTS_SEED_ERROR', details: shotsErr.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Database seeded successfully with test client and mock data.',
      client_id: client.id,
      access_code: testCode,
      execution_time_ms: Date.now() - startTime,
    })
  } catch (err: any) {
    return NextResponse.json({ error: 'UNHANDLED_SEED_EXCEPTION', details: err.message }, { status: 500 })
  }
}
