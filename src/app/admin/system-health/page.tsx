'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, Loader2, RefreshCw, XCircle } from 'lucide-react';

interface SystemHealthPayload {
  timestamp: string;
  runtime: {
    nodeVersion: string;
    platform: string;
    uptimeSeconds: number;
  };
  config: {
    firebaseConfigured: boolean;
    firebaseAdminConfigured: boolean;
    aiConfigured: boolean;
    aiProvider: string;
    remoteRunnerConfigured: boolean;
    projectId: string | null;
    missingRequired: string[];
    missingOptional: string[];
  };
  checks: {
    firestore: { ok: boolean; latencyMs: number };
    firebaseAuth: { ok: boolean; latencyMs: number };
    remoteRunner: { configured: boolean; reachable: boolean | null; latencyMs: number | null };
    aiMentor: { configured: boolean; provider: string; model: string };
  };
  reliability?: {
    redisConfigured: boolean;
    qstashConfigured: boolean;
    otelConfigured: boolean;
    circuits: { name: string; state: string; failureCount: number }[];
    latency: {
      totalRequests: number;
      overallP50Ms: number;
      overallP95Ms: number;
      overallP99Ms: number;
      routes: { route: string; count: number; errorCount: number; p95Ms: number; maxMs: number }[];
    };
  };
}

export default function AdminSystemHealthPage() {
  const [data, setData] = useState<SystemHealthPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const runProbe = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/system-health', { cache: 'no-store' });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runProbe();
  }, [runProbe]);

  if (loading && !data) {
    return (
      <div className="template-card p-10 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#3583C6]" />
      </div>
    );
  }

  if (!data) return null;

  const services = [
    {
      name: 'Cloud Firestore Database',
      ok: data.checks.firestore.ok,
      detail: data.checks.firestore.ok ? `Connected (${data.checks.firestore.latencyMs} ms)` : 'Failed',
    },
    {
      name: 'Firebase Auth Admin SDK',
      ok: data.checks.firebaseAuth.ok,
      detail: data.checks.firebaseAuth.ok ? `Verified (${data.checks.firebaseAuth.latencyMs} ms)` : 'Failed',
    },
    {
      name: 'Firebase Web Client SDK',
      ok: data.config.firebaseConfigured,
      detail: data.config.projectId ? `Project: ${data.config.projectId}` : 'Unconfigured',
    },
    {
      name: `AI Mentor (${data.checks.aiMentor.provider})`,
      ok: data.checks.aiMentor.configured,
      detail: data.checks.aiMentor.configured
        ? `Model: ${data.checks.aiMentor.model}`
        : 'Offline fallback active (API key unset)',
    },
    {
      name: 'Remote C/C++/Java Compiler (OnlineCompiler.io)',
      ok: Boolean(data.checks.remoteRunner.configured && data.checks.remoteRunner.reachable),
      detail: !data.checks.remoteRunner.configured
        ? 'ONLINECOMPILER_API_KEY unset (required for C, C++, Java)'
        : data.checks.remoteRunner.reachable
          ? `Online (${data.checks.remoteRunner.latencyMs} ms)`
          : 'Configured but unreachable',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="template-hero-banner flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
            <Activity className="h-4 w-4" /> Infrastructure Diagnostics
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            System Health
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Live probes for Firebase Auth, Supabase latency, AI Mentor, and OnlineCompiler.io.
          </p>
        </div>

        <button
          type="button"
          onClick={runProbe}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DAEB] bg-white/85 px-4 py-2 text-xs font-semibold text-text-heading hover:bg-white dark:border-border-subtle dark:bg-bg-secondary"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Re-run Probes
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {services.map((s) => (
          <div key={s.name} className="template-card flex items-center justify-between p-5">
            <div>
              <p className="font-display text-base font-bold text-text-heading">{s.name}</p>
              <p className="mt-0.5 text-xs text-text-secondary">{s.detail}</p>
            </div>
            {s.ok ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#4C7A2B]" />
            ) : (
              <XCircle className="h-6 w-6 shrink-0 text-[#9A6700]" />
            )}
          </div>
        ))}
      </div>

      <div className="template-card p-6 text-xs">
        <h2 className="font-display text-base font-bold text-text-heading">Server Runtime</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
            <p className="text-text-muted">Node.js</p>
            <p className="mt-0.5 font-mono font-semibold text-text-heading">{data.runtime.nodeVersion}</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
            <p className="text-text-muted">Platform</p>
            <p className="mt-0.5 font-mono font-semibold text-text-heading">{data.runtime.platform}</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
            <p className="text-text-muted">Server Uptime</p>
            <p className="mt-0.5 font-mono font-semibold text-text-heading">{data.runtime.uptimeSeconds}s</p>
          </div>
        </div>
      </div>

      {data.reliability && (
        <div className="template-card space-y-4 p-6 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-text-heading">
              Observability, Scalability &amp; p95 API Latency
            </h2>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-border-subtle bg-bg-primary px-2.5 py-0.5 font-mono text-[11px]">
                Redis: {data.reliability.redisConfigured ? 'Connected' : 'In-Memory Fallback'}
              </span>
              <span className="rounded-full border border-border-subtle bg-bg-primary px-2.5 py-0.5 font-mono text-[11px]">
                QStash: {data.reliability.qstashConfigured ? 'Active' : 'DB Queue'}
              </span>
              <span className="rounded-full border border-border-subtle bg-bg-primary px-2.5 py-0.5 font-mono text-[11px]">
                OTel: {data.reliability.otelConfigured ? 'Exporting' : 'Trace Headers'}
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
              <p className="text-text-muted">Sampled Requests</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-text-heading">
                {data.reliability.latency.totalRequests}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
              <p className="text-text-muted">p50 Latency</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-text-heading">
                {data.reliability.latency.overallP50Ms} ms
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
              <p className="text-text-muted">p95 Latency</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-[#1D6EC4]">
                {data.reliability.latency.overallP95Ms} ms
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
              <p className="text-text-muted">p99 Latency</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-text-heading">
                {data.reliability.latency.overallP99Ms} ms
              </p>
            </div>
          </div>

          {data.reliability.circuits.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {data.reliability.circuits.map((c) => (
                <span
                  key={c.name}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                    c.state === 'CLOSED'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {c.name}: {c.state} (failures: {c.failureCount})
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
