interface LatencySample {
  durationMs: number;
  isError: boolean;
  recordedAt: number;
}

export interface RouteLatencyStats {
  route: string;
  count: number;
  errorCount: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
}

export interface LatencySummary {
  totalRequests: number;
  overallP50Ms: number;
  overallP95Ms: number;
  overallP99Ms: number;
  routes: RouteLatencyStats[];
}

const MAX_SAMPLES_PER_ROUTE = 400;
const routeSamples = new Map<string, LatencySample[]>();

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx]);
}

export function recordApiLatency(route: string, durationMs: number, status: number): void {
  const cleanMs = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 0;
  let arr = routeSamples.get(route);
  if (!arr) {
    arr = [];
    routeSamples.set(route, arr);
  }
  arr.push({
    durationMs: cleanMs,
    isError: status >= 500,
    recordedAt: Date.now(),
  });
  if (arr.length > MAX_SAMPLES_PER_ROUTE) {
    arr.shift();
  }
}

export function getLatencySummary(): LatencySummary {
  const allDurations: number[] = [];
  const routes: RouteLatencyStats[] = [];

  for (const [route, samples] of routeSamples.entries()) {
    if (samples.length === 0) continue;
    const sorted = samples.map((s) => s.durationMs).sort((a, b) => a - b);
    allDurations.push(...sorted);
    routes.push({
      route,
      count: samples.length,
      errorCount: samples.filter((s) => s.isError).length,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      p99Ms: percentile(sorted, 99),
      maxMs: Math.round(sorted[sorted.length - 1] ?? 0),
    });
  }

  allDurations.sort((a, b) => a - b);
  routes.sort((a, b) => b.p95Ms - a.p95Ms);

  return {
    totalRequests: allDurations.length,
    overallP50Ms: percentile(allDurations, 50),
    overallP95Ms: percentile(allDurations, 95),
    overallP99Ms: percentile(allDurations, 99),
    routes,
  };
}

export function resetLatencyMetrics(): void {
  routeSamples.clear();
}
