import { NextResponse } from 'next/server';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isRemoteRunnerConfigured } from '@/lib/firebase/config';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { remoteExecutionSchema } from '@/lib/validation/schemas';

export const maxDuration = 20;

const ONLINECOMPILER_DEFAULT_ENDPOINT = 'https://api.onlinecompiler.io/api/run-code-sync/';
const MAX_OUTPUT_CHARS = 100_000;

const ONLINECOMPILER_LANGUAGE_MAP = {
  python: 'python-3.14',
  c: 'gcc-15',
  cpp: 'g++-15',
  java: 'openjdk-25',
} as const;

export async function POST(request: Request) {
  if (!isRemoteRunnerConfigured()) {
    return NextResponse.json(
      {
        runner: 'unavailable',
        error:
          'OnlineCompiler.io API key is not configured for Python/C/C++/Java. Set ONLINECOMPILER_API_KEY in .env.local (create a key at https://onlinecompiler.io).',
      },
      { status: 503 }
    );
  }

  const user = await getAuthenticatedUser(request);
  const clientIp =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';
  const rateKey = user ? `exec:${user.uid}` : `anon:${clientIp}`;

  const rate = checkRateLimit({ key: rateKey, limit: 20, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Retry in ${rate.retryAfterSec}s.`, runner: 'onlinecompiler.io' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = remoteExecutionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid execution request.' },
      { status: 400 }
    );
  }

  const { language, sourceCode, stdin } = parsed.data;
  const endpoint =
    process.env.ONLINECOMPILER_API_URL?.trim() || ONLINECOMPILER_DEFAULT_ENDPOINT;
  const apiKey = process.env.ONLINECOMPILER_API_KEY?.trim() || '';
  const compiler = ONLINECOMPILER_LANGUAGE_MAP[language];
  const started = Date.now();
  const db = getAdminDb();

  const logExecution = async (status: string, durationMs: number) => {
    if (!db) return;
    await db
      .collection('code_execution_logs')
      .add({
        user_id: user?.uid ?? 'guest',
        language,
        runner: 'onlinecompiler.io',
        duration_ms: durationMs,
        status,
        created_at: new Date().toISOString(),
      })
      .catch(() => {});
  };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: apiKey,
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        compiler,
        code: sourceCode,
        input: stdin,
      }),
    });

    const data = await res.json().catch(() => ({}));
    const durationMs =
      typeof data?.time === 'number' && Number.isFinite(data.time)
        ? Math.round(data.time * 1000)
        : Date.now() - started;

    if (!res.ok) {
      const errMsg =
        typeof data?.error === 'string' && data.error.trim()
          ? data.error
          : typeof data?.message === 'string' && data.message.trim()
            ? data.message
            : `OnlineCompiler.io returned HTTP ${res.status}.`;
      await logExecution('error', durationMs);
      return NextResponse.json(
        { error: errMsg, runner: 'onlinecompiler.io' },
        { status: res.status === 429 ? 429 : 502 }
      );
    }

    const rawStdout = typeof data?.output === 'string' ? data.output : '';
    const rawStderr = typeof data?.error === 'string' ? data.error : '';
    const stdout =
      rawStdout.length > MAX_OUTPUT_CHARS
        ? `${rawStdout.slice(0, MAX_OUTPUT_CHARS)}\n... [output truncated at 100KB]`
        : rawStdout;
    const stderr =
      rawStderr.length > MAX_OUTPUT_CHARS
        ? `${rawStderr.slice(0, MAX_OUTPUT_CHARS)}\n... [stderr truncated at 100KB]`
        : rawStderr;
    const exitCode =
      typeof data?.exit_code === 'number' ? data.exit_code : stderr ? 1 : 0;
    const statusStr = typeof data?.status === 'string' ? data.status.toLowerCase() : '';
    const success = exitCode === 0 && (!statusStr || statusStr === 'success');

    await logExecution(success ? 'success' : 'runtime_error', durationMs);

    return NextResponse.json({
      success,
      stdout,
      stderr,
      durationMs,
      runner: 'onlinecompiler.io',
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    if (isTimeout) {
      await logExecution('timeout', Date.now() - started);
      return NextResponse.json(
        {
          error:
            'Execution timed out after 15s (possible infinite loop or slow program). Check your loops and try again.',
          runner: 'onlinecompiler.io',
        },
        { status: 408 }
      );
    }
    const rawMsg = err instanceof Error ? err.message : 'Failed to reach OnlineCompiler.io.';
    await logExecution('error', Date.now() - started);
    return NextResponse.json(
      {
        error: `Unable to reach OnlineCompiler.io (${rawMsg}).`,
        runner: 'onlinecompiler.io',
      },
      { status: 502 }
    );
  }
}
