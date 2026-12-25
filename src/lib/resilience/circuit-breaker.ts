/**
 * Lightweight Circuit Breaker state machine for upstream dependencies
 * (OnlineCompiler.io, Gemini AI API, external REST webhooks).
 *
 * Prevents cascading latency/timeouts by fast-failing when an upstream dependency
 * experiences sustained failures, then probing automatically after cooldown.
 */

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitSnapshot {
  name: string;
  state: CircuitState;
  failureCount: number;
  failureThreshold: number;
  cooldownMs: number;
  openedAt: number | null;
  lastError: string | null;
  lastSuccessAt: number | null;
}

interface CircuitEntry {
  name: string;
  state: CircuitState;
  failureCount: number;
  failureThreshold: number;
  cooldownMs: number;
  openedAt: number | null;
  lastError: string | null;
  lastSuccessAt: number | null;
}

export class CircuitOpenError extends Error {
  readonly service: string;
  readonly retryAfterSec: number;

  constructor(service: string, retryAfterSec: number) {
    super(
      `${service} service is temporarily paused due to upstream failures. Retry in ${retryAfterSec}s.`
    );
    this.name = 'CircuitOpenError';
    this.service = service;
    this.retryAfterSec = retryAfterSec;
  }
}

const circuits = new Map<string, CircuitEntry>();

function getOrCreateCircuit(
  name: string,
  options?: { failureThreshold?: number; cooldownMs?: number }
): CircuitEntry {
  let entry = circuits.get(name);
  if (!entry) {
    entry = {
      name,
      state: 'CLOSED',
      failureCount: 0,
      failureThreshold: options?.failureThreshold ?? 5,
      cooldownMs: options?.cooldownMs ?? 30_000,
      openedAt: null,
      lastError: null,
      lastSuccessAt: null,
    };
    circuits.set(name, entry);
  }
  return entry;
}

export function canExecuteCircuit(
  name: string,
  options?: { failureThreshold?: number; cooldownMs?: number }
): { allowed: boolean; retryAfterSec: number } {
  const entry = getOrCreateCircuit(name, options);
  if (entry.state === 'CLOSED') {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.state === 'OPEN' && entry.openedAt !== null) {
    const elapsed = Date.now() - entry.openedAt;
    if (elapsed >= entry.cooldownMs) {
      entry.state = 'HALF_OPEN';
      return { allowed: true, retryAfterSec: 0 };
    }
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.cooldownMs - elapsed) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordCircuitSuccess(name: string): void {
  const entry = getOrCreateCircuit(name);
  entry.state = 'CLOSED';
  entry.failureCount = 0;
  entry.openedAt = null;
  entry.lastError = null;
  entry.lastSuccessAt = Date.now();
}

export function recordCircuitFailure(name: string, reason?: string): void {
  const entry = getOrCreateCircuit(name);
  entry.failureCount += 1;
  if (reason) entry.lastError = reason.slice(0, 240);

  if (entry.state === 'HALF_OPEN' || entry.failureCount >= entry.failureThreshold) {
    entry.state = 'OPEN';
    entry.openedAt = Date.now();
  }
}

export async function withCircuitBreaker<T>(
  name: string,
  fn: () => Promise<T>,
  options?: {
    failureThreshold?: number;
    cooldownMs?: number;
    shouldCountFailure?: (err: unknown) => boolean;
  }
): Promise<T> {
  const check = canExecuteCircuit(name, options);
  if (!check.allowed) {
    throw new CircuitOpenError(name, check.retryAfterSec);
  }

  try {
    const result = await fn();
    recordCircuitSuccess(name);
    return result;
  } catch (err) {
    const countFailure = options?.shouldCountFailure ? options.shouldCountFailure(err) : true;
    if (countFailure) {
      recordCircuitFailure(name, err instanceof Error ? err.message : String(err));
    }
    throw err;
  }
}

export function getAllCircuitSnapshots(): CircuitSnapshot[] {
  return Array.from(circuits.values()).map((c) => ({ ...c }));
}

export function resetAllCircuits(): void {
  circuits.clear();
}
