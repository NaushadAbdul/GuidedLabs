import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { withIdempotency } from '@/lib/resilience/idempotency';
import { verifySameOrigin } from '@/lib/security/request-guard';

export interface PracticeEntry {
  status: 'not_started' | 'attempted' | 'solved';
  starred: boolean;
  updatedAt: string;
  code?: string;
}

const updateSchema = z.object({
  problemId: z.string().min(1).max(80),
  status: z.enum(['not_started', 'attempted', 'solved']).optional(),
  starred: z.boolean().optional(),
  code: z.string().max(25000).optional(),
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ entries: {}, authenticated: false });
  }

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ entries: {}, authenticated: true });
  }

  try {
    const snap = await db.collection('saved_code').doc(`practice_${user.uid}`).get();
    const raw = snap.exists ? snap.data()?.entries : null;
    const entries = raw && typeof raw === 'object' ? (raw as Record<string, PracticeEntry>) : {};
    return NextResponse.json({ entries, authenticated: true });
  } catch {
    return NextResponse.json({ entries: {}, authenticated: true });
  }
}

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();

  if (!user) {
    return NextResponse.json({ error: 'Sign in to save practice progress.' }, { status: 401 });
  }
  if (!db) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  return withIdempotency(request, `practice:${user.uid}`, async () => {

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid practice update.' },
      { status: 400 }
    );
  }

  const { problemId, status, starred, code } = parsed.data;
  const docRef = db.collection('saved_code').doc(`practice_${user.uid}`);

  try {
    const snap = await docRef.get().catch(() => null);
    const existingEntries =
      snap && snap.exists && typeof snap.data()?.entries === 'object' && snap.data()?.entries
        ? ({ ...(snap.data()?.entries as Record<string, PracticeEntry>) })
        : {};

    const prev = existingEntries[problemId] ?? {
      status: 'not_started' as const,
      starred: false,
      updatedAt: new Date().toISOString(),
    };

    const nextEntry: PracticeEntry = {
      status: status ?? prev.status,
      starred: starred ?? prev.starred,
      updatedAt: new Date().toISOString(),
      ...(code !== undefined ? { code } : prev.code !== undefined ? { code: prev.code } : {}),
    };

    existingEntries[problemId] = nextEntry;

    await docRef.set(
      {
        user_id: user.uid,
        kind: 'practice_progress',
        entries: existingEntries,
        updated_at: nextEntry.updatedAt,
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, problemId, entry: nextEntry });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save progress.' },
      { status: 500 }
    );
  }
  });
}
