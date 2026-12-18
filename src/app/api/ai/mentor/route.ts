import { NextResponse } from 'next/server';
import { askAiMentor } from '@/lib/ai/mentor';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { mentorRequestSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  let userId = 'guest';
  if (isFirebaseAdminConfigured()) {
    const user = await getAuthenticatedUser();
    if (!user || !user.emailVerified) {
      return NextResponse.json(
        { error: 'Please log in with a verified account to use the AI Learning Mentor.' },
        { status: 401 }
      );
    }
    userId = user.uid;
  }

  const rate = checkRateLimit({
    key: `ai-mentor:${userId}`,
    limit: 15,
    windowMs: 10 * 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `AI Mentor rate limit reached (15 requests per 10 minutes). Try again in ${rate.retryAfterSec}s.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = mentorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid mentor question.' },
      { status: 400 }
    );
  }

  try {
    const result = await askAiMentor(parsed.data);
    const db = getAdminDb();

    if (db && userId !== 'guest' && result.available) {
      await db.collection('ai_usage_logs').add({
        user_id: userId,
        provider: result.provider,
        model: result.model,
        action_type: parsed.data.action,
        prompt_chars: parsed.data.question.length + parsed.data.code.length,
        response_chars: result.reply.length,
        created_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      ok: true,
      ...result,
      remainingQuota: rate.remaining,
    });
  } catch (err) {
    console.error('AI Mentor error:', err);
    return NextResponse.json(
      {
        error:
          'The AI Mentor encountered a temporary provider error. Use built-in lesson hints and test diagnostics while retrying.',
      },
      { status: 502 }
    );
  }
}
