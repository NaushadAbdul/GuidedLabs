import { NextResponse } from 'next/server';
import { logEvent } from '@/lib/observability/logger';
import { recordApiLatency } from '@/lib/observability/metrics';
import { createTraceContext, exportOtelSpan } from '@/lib/observability/tracing';

/**
 * Wraps an API route handler with W3C OpenTelemetry trace context propagation,
 * request ID assignment, p50/p95/p99 latency recording, and structured JSON logging.
 */
export async function observeApiRoute(
  routeName: string,
  request: Request,
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  const startMs = Date.now();
  const trace = createTraceContext(request);
  const requestId =
    request.headers.get('x-request-id')?.trim() ||
    `req_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

  let status = 500;
  try {
    const response = await handler();
    status = response.status;
    const durationMs = Date.now() - startMs;
    recordApiLatency(routeName, durationMs, status);

    response.headers.set('X-Request-Id', requestId);
    response.headers.set('X-Response-Time-Ms', String(durationMs));
    response.headers.set('traceparent', trace.traceparent);

    logEvent({
      level: status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info',
      event: 'http.request',
      route: routeName,
      method: request.method,
      requestId,
      traceId: trace.traceId,
      status,
      durationMs,
    });

    void exportOtelSpan({
      name: `${request.method} ${routeName}`,
      trace,
      startMs,
      endMs: Date.now(),
      statusOk: status < 500,
      attributes: {
        'http.method': request.method,
        'http.route': routeName,
        'http.status_code': status,
      },
    });

    return response;
  } catch (err) {
    const durationMs = Date.now() - startMs;
    recordApiLatency(routeName, durationMs, 500);
    logEvent({
      level: 'error',
      event: 'http.unhandled_error',
      route: routeName,
      method: request.method,
      requestId,
      traceId: trace.traceId,
      status: 500,
      durationMs,
      meta: { error: err instanceof Error ? err.message : String(err) },
    });
    void exportOtelSpan({
      name: `${request.method} ${routeName}`,
      trace,
      startMs,
      endMs: Date.now(),
      statusOk: false,
      attributes: {
        'http.method': request.method,
        'http.route': routeName,
        'http.status_code': 500,
      },
    });
    return NextResponse.json(
      { error: 'Internal server error.', requestId },
      {
        status: 500,
        headers: {
          'X-Request-Id': requestId,
          'X-Response-Time-Ms': String(durationMs),
          traceparent: trace.traceparent,
        },
      }
    );
  }
}
