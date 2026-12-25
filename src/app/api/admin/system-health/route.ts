import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/auth';
import { isRedisConfigured } from '@/lib/cache/redis-cache';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { getPlatformConfigStatus } from '@/lib/firebase/config';
import { getLatencySummary } from '@/lib/observability/metrics';
import { observeApiRoute } from '@/lib/observability/observe-route';
import { isOtelConfigured } from '@/lib/observability/tracing';
import { isQStashConfigured } from '@/lib/queue/job-queue';
import { getAllCircuitSnapshots } from '@/lib/resilience/circuit-breaker';

export async function GET(request: Request) {
  return observeApiRoute('/api/admin/system-health', request, async () => {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const config = getPlatformConfigStatus();
  const db = getAdminDb();
  const adminAuth = getAdminAuth();

  let firestoreOk = false;
  let firestoreLatencyMs = 0;
  if (db) {
    const t0 = Date.now();
    try {
      await db.collection('platform_settings').limit(1).get();
      firestoreOk = true;
      firestoreLatencyMs = Date.now() - t0;
    } catch {
      firestoreOk = false;
    }
  }

  let authOk = false;
  let authLatencyMs = 0;
  if (adminAuth) {
    const t0 = Date.now();
    try {
      await adminAuth.listUsers(1);
      authOk = true;
      authLatencyMs = Date.now() - t0;
    } catch {
      authOk = false;
    }
  }

  let runnerReachable: boolean | null = null;
  let runnerLatencyMs: number | null = null;
  if (config.remoteRunnerConfigured) {
    const t0 = Date.now();
    try {
      const endpoint = process.env.ONLINECOMPILER_API_URL?.trim() || 'https://api.onlinecompiler.io';
      const origin = new URL(endpoint).origin;
      const res = await fetch(origin, {
        signal: AbortSignal.timeout(2500),
      });
      runnerReachable = res.status < 500;
      runnerLatencyMs = Date.now() - t0;
    } catch {
      runnerReachable = false;
      runnerLatencyMs = Date.now() - t0;
    }
  }

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    runtime: {
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.round(process.uptime()),
    },
    config: {
      firebaseConfigured: config.firebaseConfigured,
      firebaseAdminConfigured: config.firebaseAdminConfigured,
      aiConfigured: config.aiConfigured,
      aiProvider: config.aiProvider,
      remoteRunnerConfigured: config.remoteRunnerConfigured,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || null,
      missingRequired: config.missingRequired,
      missingOptional: config.missingOptional,
    },
    checks: {
      firestore: { ok: firestoreOk, latencyMs: firestoreLatencyMs },
      firebaseAuth: { ok: authOk, latencyMs: authLatencyMs },
      remoteRunner: {
        configured: config.remoteRunnerConfigured,
        reachable: runnerReachable,
        latencyMs: runnerLatencyMs,
      },
      aiMentor: {
        configured: config.aiConfigured,
        provider: config.aiProvider,
        model: process.env.GEMINI_MODEL || process.env.AI_MODEL || 'gemini-2.5-flash',
      },
    },
    reliability: {
      redisConfigured: isRedisConfigured(),
      qstashConfigured: isQStashConfigured(),
      otelConfigured: isOtelConfigured(),
      circuits: getAllCircuitSnapshots(),
      latency: getLatencySummary(),
    },
  });
  });
}
