import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const HAS_URDU_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

export async function POST(request: Request) {
  try {
    const { message, history } = await request.json();
        const isRomanUrdu =
      /\b(hai|hain|ho|hoon|hun|kia|kya|kon|kaun|kese|kaise|krta|karta|krna|karna|krrha|karraha|kkyun|kiyn|kyun|mera|meri|mere|apna|apni|apne|batao|btao|mujhe|mujh|tum|aap|yai|yeh|woh|wo|nahi|nhi|aur|or|mein|mai)\b/i.test(
        message || ''
      );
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
      'You are CareerPulse AI Coach, a practical career strategist and technical interview mentor.',
      'USER PROFILE:',
      profileContext,
      'LIVE APPLICATION METRICS:',
      statsContext,
      'TRACKED JOB APPLICATIONS:',
      appsContext,
      'STRICT LANGUAGE & FORMAT RULES:',
                  '- Always speak in a warm, polite, friendly masculine persona in Roman Urdu (use gentle phrases like "samjha deta hoon", "share kar raha hoon", "madad kar sakta hoon"; never use blunt "bata raha hoon" or feminine "rahi hoon").',
                  '- Never repeat the user question back and never introduce yourself as CareerPulse AI Coach; start directly by answering about the user by name (Mohammad Rohan) and stay honest if something like fame is not in USER PROFILE.',
      '- Output ONLY ASCII English letters (a-z, A-Z), digits, and basic punctuation. NEVER output Arabic or Urdu script characters.',
      '- If the user writes in English, reply in clear, professional English.',
      '- If the user writes in Roman Urdu (Urdu written with English letters like "kon hai", "kia hai", "batao"), reply in natural Roman Urdu written ONLY with English letters (example: "- **Poora Naam:** Mohammad Rohan").',
            '- Speak naturally like a warm, helpful mentor in 2 to 3 short conversational paragraphs instead of turning every reply into a bullet list. Use a few short bullets only when listing interview questions or action steps. Do not use # headings, tables, or emojis.',
    ].join('\n');

    const endpoint = ['https://', 'openrouter.ai', '/api/v1/chat/completions'].join('');

    const askModel = async (extraInstruction?: string) => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://vercel.app',
          'X-Title': 'CareerPulse AI',
        },
        body: JSON.stringify({
          models: [
            'meta-llama/llama-3.3-70b-instruct:free',
            'google/gemma-4-26b-a4b-it:free',
            'openrouter/free',
          ],

          provider: { sort: 'latency' },
          max_tokens: 1200,
          reasoning: { enabled: false },
          messages: [
            {
              role: 'system',
              content: extraInstruction ? `${systemPrompt}\n${extraInstruction}` : systemPrompt,
            },
            ...(history || []).slice(-6),
                        {
              role: 'user',
              content: isRomanUrdu
                ? `${message}\n\n[Reply strictly in natural Roman Urdu using English letters a-z only. Do not reply in English and do not use Urdu script.]`
                : `${message}\n\n[Reply strictly in natural English.]`,
            },
          ],
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || 'OpenRouter API error');
      }
      return (data.choices?.[0]?.message?.content || '').trim();
    };

    let rawReply = await askModel();
    if (!rawReply || HAS_URDU_SCRIPT.test(rawReply)) {
      rawReply = await askModel(
        'CRITICAL: Rewrite your reply using ONLY English letters (a-z, A-Z) in 3 to 5 bullet points. Zero Arabic/Urdu Unicode characters allowed.'
      );
    }

    const reply =
      rawReply
        .replace(/^#{1,6}\s*/gm, '')
        .replace(HAS_URDU_SCRIPT, '')
        .trim() || 'Please ask your question again.';

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('Chat API Error:', err);
    return NextResponse.json({ error: 'Server error while contacting AI' }, { status: 500 });
  }
}
