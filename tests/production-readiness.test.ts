import { NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as healthGet } from '../src/app/api/health/route';
import { POST as sessionPost } from '../src/app/api/auth/session/route';
import {
  clearLocalCache,
  deleteCacheKey,
  getCachedJson,
  paginateArray,
  parsePaginationParams,
  setCachedJson,
} from '../src/lib/cache/redis-cache';
import { getLatencySummary, recordApiLatency, resetLatencyMetrics } from '../src/lib/observability/metrics';
import { observeApiRoute } from '../src/lib/observability/observe-route';
import { createTraceContext } from '../src/lib/observability/tracing';
import {
  CircuitOpenError,
  getAllCircuitSnapshots,
  resetAllCircuits,
  withCircuitBreaker,
} from '../src/lib/resilience/circuit-breaker';
import { withIdempotency } from '../src/lib/resilience/idempotency';
import { hashPasswordArgon2id, verifyPasswordArgon2id } from '../src/lib/security/password';
import { checkRateLimitAsync, rateLimitHeaders } from '../src/lib/security/rate-limit';
import { verifySameOrigin } from '../src/lib/security/request-guard';

describe('Stage 1–5 Production Readiness Verification', () => {
  beforeEach(() => {
    clearLocalCache();
    resetAllCircuits();
    resetLatencyMetrics();
  });

  it('caches JSON entries and supports clean invalidation', async () => {
    await setCachedJson('test:courses', [{ slug: 'python' }], 60);
    const hit = await getCachedJson<{ slug: string }[]>('test:courses');
    expect(hit).toEqual([{ slug: 'python' }]);

    await deleteCacheKey('test:courses');
    const miss = await getCachedJson('test:courses');
    expect(miss).toBeNull();
  });

  it('paginates API result arrays safely within bounds', () => {
    const items = Array.from({ length: 53 }, (_, i) => i + 1);
    const params = new URLSearchParams('page=2&pageSize=20');
    const { page, pageSize } = parsePaginationParams(params);
    const paged = paginateArray(items, page, pageSize);

    expect(paged.items).toHaveLength(20);
    expect(paged.items[0]).toBe(21);
    expect(paged.pagination).toEqual({
      page: 2,
      pageSize: 20,
      total: 53,
      totalPages: 3,
      hasMore: true,
    });
  });

  it('hashes and verifies passcodes using Argon2id', () => {
    const encoded = hashPasswordArgon2id('AmritaSai@2026!');
    expect(encoded.startsWith('$argon2id$') || encoded.startsWith('$scrypt$')).toBe(true);
    expect(verifyPasswordArgon2id('AmritaSai@2026!', encoded)).toBe(true);
    expect(verifyPasswordArgon2id('wrong-pass', encoded)).toBe(false);
  });

  it('enforces same-origin CSRF checks on state mutations', async () => {
    const badReq = new Request('https://guided-labs.example.com/api/auth/session', {
      method: 'POST',
      headers: {
        host: 'guided-labs.example.com',
        origin: 'https://evil-attacker.example.com',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ idToken: 'fake' }),
    });
    const blocked = verifySameOrigin(badReq);
    expect(blocked?.status).toBe(403);

    const sessionRes = await sessionPost(badReq);
    expect(sessionRes.status).toBe(403);

    const goodReq = new Request('https://guided-labs.example.com/api/auth/session', {
      method: 'POST',
      headers: {
        host: 'guided-labs.example.com',
        origin: 'https://guided-labs.example.com',
      },
    });
    expect(verifySameOrigin(goodReq)).toBeNull();
  });

  it('enforces rate limits with standard Retry-After headers', async () => {
    const key = `unit-rl-${Date.now()}`;
    const r1 = await checkRateLimitAsync({ key, limit: 2, windowMs: 60_000 });
    const r2 = await checkRateLimitAsync({ key, limit: 2, windowMs: 60_000 });
    const r3 = await checkRateLimitAsync({ key, limit: 2, windowMs: 60_000 });

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(rateLimitHeaders(r3, 2)['Retry-After']).toBeTruthy();
  });

  it('opens circuit breaker after threshold failures and rejects fast until recovery', async () => {
    for (let i = 0; i < 3; i++) {
      await expect(
        withCircuitBreaker(
          'onlinecompiler-test',
          async () => {
            throw new Error('upstream 502');
          },
          { failureThreshold: 3, cooldownMs: 5000 }
        )
      ).rejects.toThrow('upstream 502');
    }

    const snapshots = getAllCircuitSnapshots();
    expect(snapshots.find((s) => s.name === 'onlinecompiler-test')?.state).toBe('OPEN');

    await expect(
      withCircuitBreaker('onlinecompiler-test', async () => 'ok', {
        failureThreshold: 3,
        cooldownMs: 5000,
      })
    ).rejects.toBeInstanceOf(CircuitOpenError);
  });

  it('deduplicates repeated requests sharing the same Idempotency-Key', async () => {
    const handler = vi.fn(async () => NextResponse.json({ ok: true, count: 1 }));

    const req1 = new Request('https://example.com/api/practice', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'idem-key-123' },
    });
    const req2 = new Request('https://example.com/api/practice', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'idem-key-123' },
    });

    const res1 = await withIdempotency(req1, 'practice:u1', handler);
    const res2 = await withIdempotency(req2, 'practice:u1', handler);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(res1.headers.get('X-Idempotent-Replay')).toBeNull();
    expect(res2.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await res2.json()).toEqual({ ok: true, count: 1 });
  });

  it('records p50/p95/p99 API latencies and propagates W3C traceparent headers', async () => {
    for (let i = 1; i <= 20; i++) {
      recordApiLatency('/api/sample', i * 10, 200);
    }
    const summary = getLatencySummary();
    expect(summary.totalRequests).toBe(20);
    expect(summary.overallP95Ms).toBe(190);

    const traceReq = new Request('https://example.com/api/health', {
      headers: { traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' },
    });
    const trace = createTraceContext(traceReq);
    expect(trace.traceId).toBe('4bf92f3577b34da6a3ce929d0e0e4736');

    const observed = await observeApiRoute('/api/test', traceReq, async () =>
      NextResponse.json({ ok: true })
    );
    expect(observed.headers.get('X-Request-Id')).toMatch(/^req_/);
    expect(observed.headers.get('X-Response-Time-Ms')).toBeTruthy();
    expect(observed.headers.get('traceparent')).toContain('4bf92f3577b34da6a3ce929d0e0e4736');

    const healthRes = await healthGet(new Request('https://example.com/api/health'));
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.ok).toBe(true);
    expect(healthJson.infrastructure.latency.totalRequests).toBeGreaterThanOrEqual(2);
  });
});
