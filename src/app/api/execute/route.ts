import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/firebase/admin';
import { isRemoteRunnerConfigured } from '@/lib/firebase/config';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { remoteExecutionSchema } from '@/lib/validation/schemas';

const PISTON_LANGUAGE_MAP = {
  c: { language: 'c', version: '10.2.0', filename: 'main.c' },
  cpp: { language: 'c++', version: '10.2.0', filename: 'main.cpp' },
  java: { language: 'java', version: '15.0.2', filename: 'Main.java' },
} as const;

export async function POST(request: Request) {
  if (!isRemoteRunnerConfigured()) {
    return NextResponse.json(
      {
        runner: 'unavailable',
        error:
          'Remote sandboxed runner is not configured for C/C++/Java. Set CODE_EXECUTION_API_URL (e.g., a self-hosted Piston endpoint) in .env.local. Python, JavaScript, HTML/CSS, and SQL run locally in browser sandboxes.',
      },
      { status: 503 }
    );
  }

  const user = await getAuthenticatedUser();
  const rateKey = user ? `exec:${user.uid}` : 'anon-ip';

  const rate = checkRateLimit({ key: rateKey, limit: 20, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Retry in ${rate.retryAfterSec}s.`, runner: 'remote-api' },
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
  const spec = PISTON_LANGUAGE_MAP[language];
  const endpoint = process.env.CODE_EXECUTION_API_URL!.replace(/\/$/, '');
  const started = Date.now();

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.CODE_EXECUTION_API_KEY) {
      headers['Authorization'] = `Bearer ${process.env.CODE_EXECUTION_API_KEY}`;
    }

    const res = await fetch(`${endpoint}/execute`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(12_000),
      body: JSON.stringify({
        language: spec.language,
        version: spec.version,
        files: [{ name: spec.filename, content: sourceCode }],
        stdin,
        run_timeout: 5000,
        compile_timeout: 8000,
        run_memory_limit: 128 * 1024 * 1024,
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Remote runner returned HTTP ${res.status}.`, runner: 'remote-api' },
        { status: 502 }
      );
    }

    const data = await res.json();
    const compileErr = data?.compile?.stderr || '';
    const runOut = data?.run?.stdout || '';
    const runErr = data?.run?.stderr || '';
    const combinedErr = [compileErr, runErr].filter(Boolean).join('\n');

    return NextResponse.json({
      success: !combinedErr && (data?.run?.code ?? 0) === 0,
      stdout: runOut,
      stderr: combinedErr,
      durationMs: Date.now() - started,
      runner: 'remote-api',
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : 'Failed to reach code execution service.',
        runner: 'remote-api',
      },
      { status: 502 }
    );
  }
}
