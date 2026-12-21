import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { message, history } = await request.json();

    const [{ data: applications }, { data: profile }] = await Promise.all([
      supabase
        .from('job_applications')
        .select('company, role, status, salary, location, notes')
        .order('created_at', { ascending: false }),
      supabase.from('user_profile').select('*').eq('id', 1).single(),
    ]);

    const profileContext = profile
      ? `Name: ${profile.full_name || 'Not set'}, Target Role: ${profile.target_role || 'Not set'}, Skills: ${profile.skills || 'Not set'}, Bio: ${profile.bio || 'Not set'}`
      : 'User profile not filled yet.';

    const appsContext =
      applications && applications.length > 0
        ? JSON.stringify(applications, null, 2)
        : 'No job applications added yet.';

    const systemPrompt = [
      'You are CareerPulse AI, an elite personal career strategist and interview coach.',
      'USER PROFILE:',
      profileContext,
      'USER TRACKED JOB APPLICATIONS:',
      appsContext,
      'LANGUAGE & STYLE RULES:',
      '- Always greet respectfully with "Assalam-o-Alaikum" or "Hello" and address the user as "Aap" (never "Aee" or "Tum").',

      '- Always use the Latin/English alphabet only. NEVER use Arabic/Urdu script (اردو).',
      '- If the user writes in English, reply in natural English.',
      '- If the user writes in Roman Urdu (Urdu written in English letters like "mere baare mein batao"), reply in friendly Roman Urdu using English letters only.',
      '- Always personalize answers using the User Profile and Tracked Job Applications above.',
      '- Keep responses concise, structured with bullet points, and practical.',
    ].join('\n');

    const endpoint = ['https://', 'openrouter.ai', '/api/v1/chat/completions'].join('');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'CareerPulse AI',
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [
          { role: 'system', content: systemPrompt },
          ...(history || []).slice(-6),
          { role: 'user', content: message },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || 'OpenRouter API error' },
        { status: 500 }
      );
    }

    const reply = data.choices?.[0]?.message?.content || 'No response generated.';
    return NextResponse.json({ reply });
  } catch (err) {
    console.error('Chat API Error:', err);
    return NextResponse.json({ error: 'Server error while contacting AI' }, { status: 500 });
  }
}
