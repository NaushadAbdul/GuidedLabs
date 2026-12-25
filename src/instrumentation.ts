import { logEvent } from '@/lib/observability/logger';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    logEvent({
      level: 'info',
      event: 'app.bootstrap',
      meta: {
        redisConfigured: Boolean(
          process.env.UPSTASH_REDIS_REST_URL?.trim() &&
            process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
        ),
        otelConfigured: Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()),
        qstashConfigured: Boolean(process.env.QSTASH_TOKEN?.trim()),
      },
    });
  }
}
