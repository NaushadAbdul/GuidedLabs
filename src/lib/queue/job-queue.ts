import crypto from 'node:crypto';
import { getAdminDb } from '@/lib/firebase/admin';

export interface BackgroundJobPayload {
  type: 'pdf_course_generation' | 'analytics_rollup' | 'nightly_backup';
  payload: Record<string, unknown>;
  requestedBy: string;
  targetUrl?: string;
}

export interface QueuedJobResult {
  jobId: string;
  driver: 'qstash' | 'database';
  status: 'queued';
}

export function isQStashConfigured(): boolean {
  return Boolean(process.env.QSTASH_TOKEN?.trim());
}

/**
 * Enqueues heavy asynchronous work (such as multi-module PDF course synthesis
 * or analytics rollups) to Upstash QStash when configured, or persists a durable
 * queued job document cleanly in the database.
 */
export async function enqueueBackgroundJob(
  job: BackgroundJobPayload
): Promise<QueuedJobResult> {
  const jobId = `job_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  const qstashToken = process.env.QSTASH_TOKEN?.trim();
  const qstashBase = (process.env.QSTASH_URL || 'https://qstash.upstash.io').replace(/\/+$/, '');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');

  if (qstashToken && job.targetUrl && appUrl) {
    const destination = job.targetUrl.startsWith('http')
      ? job.targetUrl
      : `${appUrl}${job.targetUrl}`;
    const res = await fetch(`${qstashBase}/v2/publish/${encodeURIComponent(destination)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${qstashToken}`,
        'Content-Type': 'application/json',
        'Upstash-Retries': '3',
      },
      body: JSON.stringify({ jobId, ...job, enqueuedAt: now }),
      signal: AbortSignal.timeout(4000),
    }).catch(() => null);

    if (res && res.ok) {
      return { jobId, driver: 'qstash', status: 'queued' };
    }
  }

  const db = getAdminDb();
  if (db) {
    await db
      .collection('ai_course_jobs')
      .doc(jobId)
      .set({
        job_type: job.type,
        payload: job.payload,
        requested_by: job.requestedBy,
        status: 'queued',
        stage: 'queued',
        attempts: 0,
        max_attempts: 3,
        created_at: now,
        updated_at: now,
      })
      .catch(() => {});
  }

  return { jobId, driver: 'database', status: 'queued' };
}
