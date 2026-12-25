import { NextResponse } from 'next/server';
import { askAiMentor } from '@/lib/ai/mentor';
import { getPlatformAiSettings } from '@/lib/admin/settings';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { checkRateLimitAsync, rateLimitHeaders } from '@/lib/security/rate-limit';
import { getClientIp, verifySameOrigin } from '@/lib/security/request-guard';
import { mentorRequestSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  let userId = `ip:${getClientIp(request)}`;
  if (isFirebaseAdminConfigured()) {
    const user = await getAuthenticatedUser(request);
    if (!user || !user.emailVerified) {
      return NextResponse.json(
        { error: 'Please log in with a verified account to use the AI Learning Mentor.' },
        { status: 401 }
      );
    }
    userId = user.uid;
  }

  const aiSettings = await getPlatformAiSettings();
  if (!aiSettings.ai_enabled) {
    return NextResponse.json(
      { error: 'The AI Learning Mentor has been temporarily paused by the administrator.' },
      { status: 503 }
    );
  }

  const rateLimitCount = Math.max(1, aiSettings.rate_limit_per_10min || 15);
  const rate = await checkRateLimitAsync({
    key: `ai-mentor:${userId}`,
    limit: rateLimitCount,
    windowMs: 10 * 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `AI Mentor rate limit reached (${rateLimitCount} requests per 10 minutes). Try again in ${rate.retryAfterSec}s.`,
      },
      { status: 429, headers: rateLimitHeaders(rate, rateLimitCount) }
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

  if (!aiSettings.allowed_actions.includes(parsed.data.action)) {
    return NextResponse.json(
      { error: `The "${parsed.data.action}" AI action is currently disabled by administrators.` },
      { status: 403 }
    );
  }

  try {
    const result = await askAiMentor({
      ...parsed.data,
      systemPromptAddendum: aiSettings.system_prompt_addendum,
      maxOutputTokens: aiSettings.max_output_tokens,
    });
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
