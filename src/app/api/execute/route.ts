import { NextResponse } from 'next/server';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isRemoteRunnerConfigured } from '@/lib/firebase/config';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { remoteExecutionSchema } from '@/lib/validation/schemas';

const PISTON_LANGUAGE_MAP = {
  c: { language: 'c', version: '10.2.0', filename: 'main.c' },
  cpp: { language: 'c++', version: '10.2.0', filename: 'main.cpp' },
  java: { language: 'java', version: '15.0.2', filename: 'Main.java' },
} as const;

const COMPILER12_POLL_INTERVAL_MS = 250;
const COMPILER12_MAX_WAIT_MS = 25_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function executeWithCompiler12(params: {
  endpoint: string;
  language: 'c' | 'cpp' | 'java';
  sourceCode: string;
  stdin: string;
  apiKey?: string;
}) {
  const { endpoint, language, sourceCode, stdin, apiKey } = params;
  const started = Date.now();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  // 1. Enqueue execution job on Compiler12 API server
  const enqueueRes = await fetch(`${endpoint}/api/execute`, {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ language, code: sourceCode, stdin }),
  });

  const enqueueData = await enqueueRes.json().catch(() => ({}));
  if (!enqueueRes.ok) {
    return NextResponse.json(
      {
        error: enqueueData?.error || `Compiler12 returned HTTP ${enqueueRes.status}.`,
        runner: 'remote-api',
      },
      { status: enqueueRes.status === 429 ? 429 : 502 }
    );
  }

  const jobId = enqueueData?.jobId as string | undefined;
  const sessionToken = enqueueData?.sessionToken as string | undefined;
  if (!jobId) {
    return NextResponse.json(
      { error: 'Compiler12 did not return a job ID.', runner: 'remote-api' },
      { status: 502 }
    );
  }

  // 2. Poll Compiler12 job status using its issued session token header
  const statusHeaders: Record<string, string> = {};
  if (apiKey) {
    statusHeaders['Authorization'] = `Bearer ${apiKey}`;
  }
  if (sessionToken) {
    statusHeaders['x-rce-session'] = sessionToken;
  }

  const deadline = Date.now() + COMPILER12_MAX_WAIT_MS;
  while (Date.now() < deadline) {
    await sleep(COMPILER12_POLL_INTERVAL_MS);

    const statusRes = await fetch(`${endpoint}/api/status/${encodeURIComponent(jobId)}`, {
      method: 'GET',
      headers: statusHeaders,
      signal: AbortSignal.timeout(8_000),
      cache: 'no-store',
    });

    const statusData = await statusRes.json().catch(() => ({}));
    if (!statusRes.ok) {
      return NextResponse.json(
        {
          error: statusData?.error || `Compiler12 status check failed (HTTP ${statusRes.status}).`,
          runner: 'remote-api',
        },
        { status: 502 }
      );
    }

    if (statusData?.status === 'completed') {
      const result = statusData.result ?? {};
      const stdout = typeof result.stdout === 'string' ? result.stdout : '';
      const stderr = typeof result.stderr === 'string' ? result.stderr : '';
      const exitCode = typeof result.exitCode === 'number' ? result.exitCode : 1;
      const timedOut = Boolean(result.timedOut);

      return NextResponse.json({
        success: exitCode === 0 && !timedOut,
        stdout,
        stderr,
        durationMs:
          typeof result.executionTimeMs === 'number'
            ? result.executionTimeMs
            : Date.now() - started,
        runner: 'remote-api',
      });
    }

    if (statusData?.status === 'failed') {
      return NextResponse.json(
        {
          success: false,
          stdout: '',
          stderr: statusData.error || 'Compiler12 execution failed.',
          durationMs: Date.now() - started,
          runner: 'remote-api',
        },
        { status: 200 }
      );
    }
  }

  return NextResponse.json(
    {
      success: false,
      stdout: '',
      stderr: `Compiler12 execution timed out after ${Math.round(COMPILER12_MAX_WAIT_MS / 1000)}s.`,
      durationMs: Date.now() - started,
      runner: 'remote-api',
    },
    { status: 504 }
  );
}

export async function POST(request: Request) {
  if (!isRemoteRunnerConfigured()) {
    return NextResponse.json(
      {
        runner: 'unavailable',
        error:
          'Remote sandboxed runner is not configured for C/C++/Java. Set CODE_EXECUTION_API_URL (e.g., http://127.0.0.1:5000 for Compiler12) and CODE_EXECUTION_PROVIDER=compiler12 in .env.local.',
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
  const endpoint = process.env.CODE_EXECUTION_API_URL!.replace(/\/$/, '');
  const provider = (process.env.CODE_EXECUTION_PROVIDER || 'compiler12').trim().toLowerCase();
  const apiKey = process.env.CODE_EXECUTION_API_KEY?.trim() || undefined;
  const started = Date.now();
  const db = getAdminDb();

  const logExecution = async (status: string, durationMs: number, runnerName: string) => {
    if (!db) return;
    await db
      .collection('code_execution_logs')
      .add({
        user_id: user?.uid ?? 'guest',
        language,
        runner: runnerName,
        duration_ms: durationMs,
        status,
        created_at: new Date().toISOString(),
      })
      .catch(() => {});
  };

  try {
    if (provider === 'compiler12') {
      const compilerRes = await executeWithCompiler12({ endpoint, language, sourceCode, stdin, apiKey });
      await logExecution(compilerRes.ok ? 'ok' : 'error', Date.now() - started, 'compiler12');
      return compilerRes;
    }

    const spec = PISTON_LANGUAGE_MAP[language];
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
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
    const durationMs = Date.now() - started;
    const success = !combinedErr && (data?.run?.code ?? 0) === 0;
    await logExecution(success ? 'success' : 'runtime_error', durationMs, 'piston');

    return NextResponse.json({
      success,
      stdout: runOut,
      stderr: combinedErr,
      durationMs,
      runner: 'remote-api',
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to reach code execution service.';
    const isUnreachable =
      provider === 'compiler12' &&
      (rawMsg.includes('fetch failed') || rawMsg.includes('ECONNREFUSED'));

    return NextResponse.json(
      {
        error: isUnreachable
          ? `Compiler12 is not running at ${endpoint}. Start Docker Desktop and run: docker compose -f services/compiler12/docker-compose.yml up -d --build redis executor-service server workers`
          : rawMsg,
        runner: 'remote-api',
      },
      { status: isUnreachable ? 503 : 502 }
    );
  }
}
