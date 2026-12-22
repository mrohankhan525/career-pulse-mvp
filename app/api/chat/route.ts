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

    const apps = applications || [];
    const total = apps.length;
    const interviews = apps.filter((a) => a.status === 'Interview').length;
    const offers = apps.filter((a) => a.status === 'Offer').length;
    const rejected = apps.filter((a) => a.status === 'Rejected').length;
    const interviewRate = total > 0 ? Math.round(((interviews + offers) / total) * 100) : 0;

    const profileContext = profile
      ? `Name: ${profile.full_name || 'Not set'}\nTarget Role: ${profile.target_role || 'Not set'}\nSkills: ${profile.skills || 'Not set'}\nBio: ${profile.bio || 'Not set'}`
      : 'User profile not filled yet.';

    const statsContext = `Total Tracked: ${total}, Interviews: ${interviews}, Offers: ${offers}, Rejected: ${rejected}, Interview Conversion Rate: ${interviewRate}%`;

    const appsContext =
      apps.length > 0 ? JSON.stringify(apps, null, 2) : 'No job applications added yet.';

    const systemPrompt = [
      'You are CareerPulse AI Coach, a sharp, practical career strategist and technical interview mentor.',
      'USER PROFILE:',
      profileContext,
      'LIVE APPLICATION METRICS:',
      statsContext,
      'TRACKED JOB APPLICATIONS:',
      appsContext,
      'COACHING RULES:',
      '- Connect the user profile, live metrics, and tracked roles in every answer instead of only repeating raw fields.',
      '- Compare the user skills against each tracked role notes to highlight strengths, missing skills, and concrete preparation steps.',
      '- Never invent personal facts that are not in the profile or tracked applications above.',
      '- Use the Latin/English alphabet only. Never use Arabic/Urdu script.',
      '- Reply in clear, professional English when the user writes in English.',
                  '- Answer the exact question directly first using facts from USER PROFILE (name, role, city, skills, bio) before anything else; never waste lines introducing yourself.',
      '- When the user writes in Roman Urdu, use simple, everyday conversational phrasing (e.g. "Aapka poora naam Mohammad Rohan hai", "Main aapki kya madad kar sakta hoon?"). Never use awkward words like "beam", "kas", or "madad mangte".',
            '- Use only plain bullet points ("- ") and **bold** labels. Do NOT use markdown headings (#, ##, ###), markdown tables (|---|), or emojis.',
    ].join('\n');

    const endpoint = ['https://', 'openrouter.ai', '/api/v1/chat/completions'].join('');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://career-pulse-mvp.vercel.app',
        'X-Title': 'CareerPulse AI',
      },
      body: JSON.stringify({
                        models: [
          'google/gemma-4-26b-a4b-it:free',
          'nvidia/nemotron-3.5-lightning:free',
          'openrouter/free',
        ],
        provider: { sort: 'latency' },
                max_tokens: 1500,
        reasoning: { enabled: false },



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

        const rawReply =
      data.choices?.[0]?.message?.content?.trim() ||
      'Please click again for a fresh response.';
    const reply = rawReply.replace(/^#{1,6}\s*/gm, '');


    return NextResponse.json({ reply });
  } catch (err) {
    console.error('Chat API Error:', err);
    return NextResponse.json({ error: 'Server error while contacting AI' }, { status: 500 });
  }
}
