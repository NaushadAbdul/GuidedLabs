import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCachedJson, setCachedJson } from '@/lib/cache/redis-cache';
import { analyzeJavaScriptSource } from '@/lib/compiler-viz/javascript-analyzer';
import { analyzeNativeCompiledSource } from '@/lib/compiler-viz/native-compiled-analyzer';
import { analyzePythonServer } from '@/lib/compiler-viz/python-analyzer';
import { computeSourceHash, type CompilerPipelineResult } from '@/lib/compiler-viz/types';
import { observeApiRoute } from '@/lib/observability/observe-route';
import { checkRateLimitAsync, rateLimitHeaders } from '@/lib/security/rate-limit';
import { getClientIp, verifySameOrigin } from '@/lib/security/request-guard';

export const maxDuration = 15;

const requestSchema = z.object({
  language: z.enum(['python', 'c', 'cpp', 'java', 'javascript']),
  sourceCode: z.string().max(25_000, 'Source code exceeds 25 KB analysis limit.'),
  executionId: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  return observeApiRoute('/api/compiler-visualize', request, async () => {
    const originError = verifySameOrigin(request);
    if (originError) return originError;

    const rate = await checkRateLimitAsync({
      key: `cviz:${getClientIp(request)}`,
      limit: 60,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Analysis rate limit reached. Retry in ${rate.retryAfterSec}s.` },
        { status: 429, headers: rateLimitHeaders(rate, 60) }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid compiler visualization request.' },
        { status: 400 }
      );
    }

    const { language, sourceCode } = parsed.data;
    const executionId =
      parsed.data.executionId ||
      `exec_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const sourceHash = computeSourceHash(language, sourceCode);
    const cacheKey = `cviz:v1:${language}:${sourceHash}`;

    const cached = await getCachedJson<CompilerPipelineResult>(cacheKey);
    if (cached) {
      return NextResponse.json({
        ...cached,
        executionId,
        events: cached.events.map((e) => ({ ...e, executionId })),
      });
    }

    let result: CompilerPipelineResult;
    if (language === 'python') {
      result = await analyzePythonServer(sourceCode, executionId);
    } else if (language === 'javascript') {
      result = analyzeJavaScriptSource(sourceCode, executionId);
    } else {
      result = await analyzeNativeCompiledSource(language, sourceCode, executionId);
    }

    void setCachedJson(cacheKey, result, 300);
    return NextResponse.json(result);
  });
}
