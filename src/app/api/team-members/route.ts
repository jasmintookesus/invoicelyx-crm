import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { user_id, first_name, last_name, email, role = 'owner' } = body

    const supabase = await createClient()

    // Insert team member record
    const { data, error } = await supabase
      .from('team_members')
      .insert([{
        user_id,
        first_name,
        last_name,
        email,
        role,
        status: 'active',
      }])
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
