import { traceCLikeProgram, type CLikeTraceOptions, type CLikeTraceResult } from './clikeTracer';

export type CTraceResult = CLikeTraceResult;

/**
 * Deterministic educational tracer for C programs (backed by the unified
 * token-based C / C++ / Java step-by-step execution tracer).
 */
export function traceCProgram(code: string, options?: CLikeTraceOptions): CTraceResult {
  return traceCLikeProgram('c', code, options);
}
