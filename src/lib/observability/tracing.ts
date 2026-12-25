export interface TraceContext {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  traceparent: string;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function isOtelConfigured(): boolean {
  return Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim());
}

/**
 * Extracts W3C `traceparent` (`00-<traceId>-<parentSpanId>-<flags>`) or starts a fresh trace.
 */
export function createTraceContext(request?: Request): TraceContext {
  const incoming = request?.headers.get('traceparent')?.trim() || '';
  const match = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/i.exec(incoming);
  const traceId = match ? match[1].toLowerCase() : randomHex(16);
  const parentSpanId = match ? match[2].toLowerCase() : undefined;
  const spanId = randomHex(8);
  return {
    traceId,
    spanId,
    parentSpanId,
    traceparent: `00-${traceId}-${spanId}-01`,
  };
}

function toNanoString(ms: number): string {
  return `${Math.round(ms * 1_000_000)}`;
}

export async function exportOtelSpan(params: {
  name: string;
  trace: TraceContext;
  startMs: number;
  endMs: number;
  statusOk: boolean;
  attributes?: Record<string, string | number | boolean>;
}): Promise<void> {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim().replace(/\/+$/, '');
  if (!endpoint) return;

  const url = endpoint.endsWith('/v1/traces') ? endpoint : `${endpoint}/v1/traces`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const extraHeaders = process.env.OTEL_EXPORTER_OTLP_HEADERS?.trim();
  if (extraHeaders) {
    for (const pair of extraHeaders.split(',')) {
      const idx = pair.indexOf('=');
      if (idx > 0) {
        headers[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
      }
    }
  }

  const attrs = Object.entries(params.attributes ?? {}).map(([key, val]) => ({
    key,
    value:
      typeof val === 'number'
        ? { doubleValue: val }
        : typeof val === 'boolean'
          ? { boolValue: val }
          : { stringValue: val },
  }));

  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: [
            { key: 'service.name', value: { stringValue: 'amrita-sai-codequest' } },
          ],
        },
        scopeSpans: [
          {
            scope: { name: 'codequest.http', version: '1.0.0' },
            spans: [
              {
                traceId: params.trace.traceId,
                spanId: params.trace.spanId,
                ...(params.trace.parentSpanId
                  ? { parentSpanId: params.trace.parentSpanId }
                  : {}),
                name: params.name,
                kind: 2,
                startTimeUnixNano: toNanoString(params.startMs),
                endTimeUnixNano: toNanoString(params.endMs),
                attributes: attrs,
                status: { code: params.statusOk ? 1 : 2 },
              },
            ],
          },
        ],
      },
    ],
  };

  await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(1500),
  }).catch(() => {});
}
