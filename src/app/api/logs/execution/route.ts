import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

const execLogSchema = z.object({
  language: z.string().min(1).max(30),
  runner: z.string().min(1).max(50),
  durationMs: z.number().int().min(0).max(120000),
  status: z.enum(['success', 'runtime_error', 'timeout']),
});

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();
  if (!user || !db) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  const body = await request.json().catch(() => null);
  const parsed = execLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid execution log payload.' }, { status: 400 });
  }

  await db
    .collection('code_execution_logs')
    .add({
      user_id: user.uid,
      language: parsed.data.language,
      runner: parsed.data.runner,
      duration_ms: parsed.data.durationMs,
      status: parsed.data.status,
      created_at: new Date().toISOString(),
    })
    .catch(() => {});

  return NextResponse.json({ ok: true });
}
