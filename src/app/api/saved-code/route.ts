import { NextResponse } from 'next/server';
import { paginateArray, parsePaginationParams } from '@/lib/cache/redis-cache';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();
  if (!user || !db) {
    return NextResponse.json({
      snippets: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1, hasMore: false },
    });
  }

  const { searchParams } = new URL(request.url);
  const { page, pageSize } = parsePaginationParams(searchParams, {
    pageSize: 20,
    maxPageSize: 50,
  });

  const snap = await db
    .collection('saved_code')
    .where('user_id', '==', user.uid)
    .orderBy('updated_at', 'desc')
    .limit(100)
    .get();

  const snippets = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const paged = paginateArray(snippets, page, pageSize);
  return NextResponse.json({ snippets: paged.items, pagination: paged.pagination });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: 'Please log in to save snippets.' }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    title?: string;
    language?: string;
    code?: string;
  };

  if (!body.language || typeof body.code !== 'string') {
    return NextResponse.json({ error: 'Language and code are required.' }, { status: 400 });
  }

  const title = (body.title || 'Playground Snippet').trim().slice(0, 80);
  const now = new Date().toISOString();

  if (body.id) {
    const ref = db.collection('saved_code').doc(body.id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.user_id !== user.uid) {
      return NextResponse.json({ error: 'Snippet not found.' }, { status: 404 });
    }
    await ref.update({
      title,
      language: body.language,
      code: body.code.slice(0, 30000),
      updated_at: now,
    });
    const updated = await ref.get();
    return NextResponse.json({ ok: true, snippet: { id: updated.id, ...updated.data() } });
  }

  const added = await db.collection('saved_code').add({
    user_id: user.uid,
    title,
    language: body.language,
    code: body.code.slice(0, 30000),
    created_at: now,
    updated_at: now,
  });
  const docSnap = await added.get();
  return NextResponse.json({ ok: true, snippet: { id: docSnap.id, ...docSnap.data() } });
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();
  if (!db) return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

  const ref = db.collection('saved_code').doc(id);
  const snap = await ref.get();
  if (snap.exists && snap.data()?.user_id === user.uid) {
    await ref.delete();
  }
  return NextResponse.json({ ok: true });
}
