import { NextResponse } from 'next/server';
import { isRedisConfigured } from '@/lib/cache/redis-cache';
import { getPlatformConfigStatus } from '@/lib/firebase/config';
import { getLatencySummary } from '@/lib/observability/metrics';
import { observeApiRoute } from '@/lib/observability/observe-route';
import { isOtelConfigured } from '@/lib/observability/tracing';
import { isQStashConfigured } from '@/lib/queue/job-queue';
import { getAllCircuitSnapshots } from '@/lib/resilience/circuit-breaker';

export async function GET(request: Request) {
  return observeApiRoute('/api/health', request, async () => {
    const status = getPlatformConfigStatus();
    return NextResponse.json(
      {
        ok: true,
        ...status,
        infrastructure: {
          redisConfigured: isRedisConfigured(),
          qstashConfigured: isQStashConfigured(),
          otelConfigured: isOtelConfigured(),
          circuits: getAllCircuitSnapshots(),
          latency: getLatencySummary(),
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  });
}
