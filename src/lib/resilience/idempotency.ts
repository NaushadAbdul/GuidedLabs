import { NextResponse } from 'next/server';
import { getCachedJson, setCachedJson } from '@/lib/cache/redis-cache';

interface CachedIdempotentResponse {
  status: number;
  body: unknown;
  createdAt: string;
}

const inflightLocks = new Set<string>();

/**
 * Enforces `Idempotency-Key` / `x-idempotency-key` on state-mutating API requests.
 * Replays return the exact previously recorded JSON response cleanly without re-executing
 * side effects such as duplicate submission writes or duplicate XP awards.
 */
export async function withIdempotency(
  request: Request,
  scope: string,
  handler: () => Promise<NextResponse>,
  ttlSeconds = 600
): Promise<NextResponse> {
  const rawKey =
    request.headers.get('idempotency-key')?.trim() ||
    request.headers.get('x-idempotency-key')?.trim();

  if (!rawKey) {
    return handler();
  }

  const normalizedKey = rawKey.replace(/[^a-zA-Z0-9:_-]/g, '').slice(0, 120);
  if (!normalizedKey) {
    return NextResponse.json({ error: 'Invalid Idempotency-Key header.' }, { status: 400 });
  }

  const cacheKey = `idem:${scope}:${normalizedKey}`;
  const cached = await getCachedJson<CachedIdempotentResponse>(cacheKey);
  if (cached) {
    return NextResponse.json(cached.body, {
      status: cached.status,
      headers: {
        'X-Idempotent-Replay': 'true',
      },
    });
  }

  if (inflightLocks.has(cacheKey)) {
    return NextResponse.json(
      { error: 'A matching request with this Idempotency-Key is already in progress.' },
      { status: 409 }
    );
  }

  inflightLocks.add(cacheKey);
  try {
    const response = await handler();
    if (response.status >= 200 && response.status < 500) {
      const cloned = response.clone();
      const body = await cloned.json().catch(() => null);
      if (body !== null) {
        await setCachedJson<CachedIdempotentResponse>(
          cacheKey,
          {
            status: response.status,
            body,
            createdAt: new Date().toISOString(),
          },
          ttlSeconds
        );
      }
    }
    return response;
  } finally {
    inflightLocks.delete(cacheKey);
  }
}
