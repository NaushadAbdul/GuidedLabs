/**
 * Distributed cache + pagination utilities.
 *
 * Uses Upstash Redis REST API (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`)
 * when configured so state is shared cleanly across horizontally scaled serverless instances,
 * with a bounded in-memory TTL fallback for local development and tests.
 */

interface LocalCacheEntry {
  value: string;
  expiresAt: number;
}

const MAX_LOCAL_CACHE_ENTRIES = 500;
const localCache = new Map<string, LocalCacheEntry>();

function pruneLocalCache(): void {
  if (localCache.size <= MAX_LOCAL_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [k, v] of localCache) {
    if (now > v.expiresAt || localCache.size > MAX_LOCAL_CACHE_ENTRIES) {
      localCache.delete(k);
    }
    if (localCache.size <= MAX_LOCAL_CACHE_ENTRIES * 0.8) break;
  }
}

export function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

function getRedisEndpoint(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

export async function executeRedisCommand<T = unknown>(
  args: (string | number)[],
  timeoutMs = 1500
): Promise<T | null> {
  const cfg = getRedisEndpoint();
  if (!cfg) return null;

  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as { result?: T } | null;
    return json?.result ?? null;
  } catch {
    return null;
  }
}

export async function executeRedisPipeline(
  commands: (string | number)[][],
  timeoutMs = 1500
): Promise<unknown[] | null> {
  const cfg = getRedisEndpoint();
  if (!cfg) return null;

  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const rows = (await res.json().catch(() => null)) as { result?: unknown }[] | null;
    return Array.isArray(rows) ? rows.map((r) => r?.result) : null;
  } catch {
    return null;
  }
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  const local = localCache.get(key);
  if (local && Date.now() < local.expiresAt) {
    try {
      return JSON.parse(local.value) as T;
    } catch {
      localCache.delete(key);
    }
  } else if (local) {
    localCache.delete(key);
  }

  if (isRedisConfigured()) {
    const raw = await executeRedisCommand<string>(['GET', key]);
    if (typeof raw === 'string' && raw.length > 0) {
      try {
        const parsed = JSON.parse(raw) as T;
        localCache.set(key, { value: raw, expiresAt: Date.now() + 15_000 });
        pruneLocalCache();
        return parsed;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function setCachedJson<T>(
  key: string,
  value: T,
  ttlSeconds = 60
): Promise<void> {
  const serialized = JSON.stringify(value);
  const ttlMs = Math.max(1, ttlSeconds) * 1000;
  localCache.set(key, { value: serialized, expiresAt: Date.now() + ttlMs });
  pruneLocalCache();

  if (isRedisConfigured()) {
    await executeRedisCommand(['SET', key, serialized, 'EX', Math.max(1, Math.round(ttlSeconds))]);
  }
}

export async function deleteCacheKey(key: string): Promise<void> {
  localCache.delete(key);
  if (isRedisConfigured()) {
    await executeRedisCommand(['DEL', key]);
  }
}

export function clearLocalCache(): void {
  localCache.clear();
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaults: { pageSize?: number; maxPageSize?: number } = {}
): { page: number; pageSize: number } {
  const defaultSize = defaults.pageSize ?? 25;
  const maxSize = defaults.maxPageSize ?? 100;
  const rawPage = Number(searchParams.get('page') || 1);
  const rawSize = Number(searchParams.get('pageSize') || searchParams.get('limit') || defaultSize);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1
      ? Math.min(maxSize, Math.max(1, Math.floor(rawSize)))
      : defaultSize;
  return { page, pageSize };
}

export function paginateArray<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; pagination: PaginationMeta } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const sliced = items.slice(start, start + pageSize);
  return {
    items: sliced,
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
      hasMore: safePage < totalPages,
    },
  };
}
