import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  const [{ data: apps, error }, { data: profile }] = await Promise.all([
    supabase.from('job_applications').select('*').order('created_at', { ascending: false }),
    supabase.from('user_profile').select('*').eq('id', 1).single(),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ applications: apps || [], profile: profile || {} });
}

export async function POST(request: Request) {
  const body = await request.json();

  // If saving user profile
  if (body.type === 'profile') {
    const { full_name, target_role, skills, bio } = body;
    const { data, error } = await supabase
      .from('user_profile')
      .upsert([{ id: 1, full_name, target_role, skills, bio }])
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(data[0], { status: 201 });
  }

  // Otherwise saving a job application
  const { company, role, status, salary, location, notes } = body;
  if (!company || !role) {
    return NextResponse.json({ error: 'Company and Role are required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('job_applications')
    .insert([{ company, role, status: status || 'Applied', salary, location, notes }])
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data[0], { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const { id, status } = body;
  const { data, error } = await supabase
    .from('job_applications')
    .update({ status })
    .eq('id', id)
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data[0]);
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const { error } = await supabase.from('job_applications').delete().eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
