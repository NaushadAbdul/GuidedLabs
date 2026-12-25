import { executeRedisPipeline, isRedisConfigured } from '@/lib/cache/redis-cache';

const MAX_LOCAL_BUCKETS = 5000;
const bucket = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

function pruneBuckets(): void {
  if (bucket.size <= MAX_LOCAL_BUCKETS) return;
  const now = Date.now();
  for (const [k, entry] of bucket) {
    if (now > entry.resetAt || bucket.size > MAX_LOCAL_BUCKETS) {
      bucket.delete(k);
    }
    if (bucket.size <= MAX_LOCAL_BUCKETS * 0.8) break;
  }
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  const entry = bucket.get(params.key);

  if (!entry || now > entry.resetAt) {
    bucket.set(params.key, { count: 1, resetAt: now + params.windowMs });
    pruneBuckets();
    return { allowed: true, remaining: params.limit - 1, retryAfterSec: 0 };
  }

  if (entry.count >= params.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, params.limit - entry.count),
    retryAfterSec: 0,
  };
}

/**
 * Distributed rate limiter backed by Upstash Redis when configured,
 * falling back cleanly to the bounded local bucket in dev/test mode.
 */
export async function checkRateLimitAsync(params: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  if (isRedisConfigured()) {
    const windowSec = Math.max(1, Math.ceil(params.windowMs / 1000));
    const bucketWindow = Math.floor(Date.now() / params.windowMs);
    const redisKey = `rl:${params.key}:${bucketWindow}`;
    const results = await executeRedisPipeline([
      ['INCR', redisKey],
      ['EXPIRE', redisKey, windowSec + 1],
    ]);

    if (results && typeof results[0] === 'number') {
      const count = results[0];
      if (count > params.limit) {
        const elapsedMs = Date.now() % params.windowMs;
        const retryAfterSec = Math.max(1, Math.ceil((params.windowMs - elapsedMs) / 1000));
        return { allowed: false, remaining: 0, retryAfterSec };
      }
      return {
        allowed: true,
        remaining: Math.max(0, params.limit - count),
        retryAfterSec: 0,
      };
    }
  }

  return checkRateLimit(params);
}

export function rateLimitHeaders(result: RateLimitResult, limit: number): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(result.remaining),
  };
  if (!result.allowed) {
    headers['Retry-After'] = String(result.retryAfterSec);
  }
  return headers;
}
