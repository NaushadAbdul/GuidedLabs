import { NextResponse } from 'next/server';
import { getLessonFromCourseLive } from '@/lib/courses/repository';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { lessonMetaSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();

  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user || !user.emailVerified) {
    return NextResponse.json(
      { error: 'Authentication and email verification required.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = lessonMetaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid lesson metadata payload.' },
      { status: 400 }
    );
  }

  const { courseSlug, lessonSlug, bookmarked, quizScore, quizTotal } = parsed.data;
  const found = await getLessonFromCourseLive(courseSlug, lessonSlug);
  if (!found) {
    return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
  }

  const lessonDocRef = db
    .collection('lesson_progress')
    .doc(user.uid)
    .collection('lessons')
    .doc(`${courseSlug}__${lessonSlug}`);

  const existingSnap = await lessonDocRef.get();
  const existing = existingSnap.exists ? existingSnap.data()! : null;
  const now = new Date().toISOString();

  const updates: Record<string, unknown> = {
    user_id: user.uid,
    course_slug: courseSlug,
    lesson_slug: lessonSlug,
    status: existing?.status ?? 'in_progress',
    updated_at: now,
  };

  if (typeof bookmarked === 'boolean') {
    updates.bookmarked = bookmarked;
  }

  if (typeof quizScore === 'number' && typeof quizTotal === 'number') {
    const safeScore = Math.min(quizScore, quizTotal);
    const prevBest = typeof existing?.quiz_score === 'number' ? existing.quiz_score : 0;
    updates.quiz_score = Math.max(prevBest, safeScore);
    updates.quiz_last_score = safeScore;
    updates.quiz_total = quizTotal;
    updates.quiz_completed_at = now;
  }

  await lessonDocRef.set(updates, { merge: true });

  return NextResponse.json({
    ok: true,
    bookmarked: typeof updates.bookmarked === 'boolean' ? updates.bookmarked : Boolean(existing?.bookmarked),
    quizScore: typeof updates.quiz_score === 'number' ? updates.quiz_score : existing?.quiz_score ?? null,
    quizTotal: typeof updates.quiz_total === 'number' ? updates.quiz_total : existing?.quiz_total ?? null,
  });
}
