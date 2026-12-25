export type LogLevel = 'info' | 'warn' | 'error';

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  route?: string;
  method?: string;
  requestId?: string;
  traceId?: string;
  uid?: string;
  status?: number;
  durationMs?: number;
  meta?: Record<string, unknown>;
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|authorization|cookie|private_key|api_?key|service_role/i;

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > 500 ? `${value.slice(0, 500)}...[truncated]` : value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function logEvent(entry: Omit<StructuredLogEntry, 'timestamp'>): void {
  const payload: StructuredLogEntry = {
    timestamp: new Date().toISOString(),
    ...entry,
    ...(entry.meta ? { meta: redactValue(entry.meta) as Record<string, unknown> } : {}),
  };

  if (process.env.NODE_ENV === 'test') return;

  const line = JSON.stringify(payload);
  if (payload.level === 'error') {
    console.error(line);
  } else if (payload.level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}
