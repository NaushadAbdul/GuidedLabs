import { NextResponse } from 'next/server';
import { getLessonFromCourseLive } from '@/lib/courses/repository';
import { evaluateTestCases } from '@/lib/execution/evaluator';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import {
  awardXpIdempotent,
  syncStudentAchievementsAndCertificates,
  updateLearningStreak,
} from '@/lib/gamification/service';
import { withIdempotency } from '@/lib/resilience/idempotency';
import { verifySameOrigin } from '@/lib/security/request-guard';
import { lessonSubmissionSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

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

  return withIdempotency(request, `lesson-submit:${user.uid}`, async () => {

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = lessonSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid submission.' },
      { status: 400 }
    );
  }

  const { courseSlug, lessonSlug, exerciseId, language, sourceCode, stdout, stderr, durationMs } =
    parsed.data;

  const rawBody = body as {
    assertResults?: Record<string, boolean>;
    sqlRows?: { columns: string[]; values: unknown[][] }[];
  };

  const found = await getLessonFromCourseLive(courseSlug, lessonSlug);
  if (!found || found.lesson.exercise.id !== exerciseId) {
    return NextResponse.json({ error: 'Lesson or exercise not found.' }, { status: 404 });
  }

  const evaluated = evaluateTestCases({
    testCases: found.lesson.exercise.test_cases,
    sourceCode,
    stdout,
    stderr,
    assertResults: rawBody.assertResults,
    sqlRows: rawBody.sqlRows,
  });

  const passedCount = evaluated.results.filter((r) => r.passed).length;
  const now = new Date().toISOString();

  await db.collection('exercise_submissions').add({
    user_id: user.uid,
    course_slug: courseSlug,
    lesson_slug: lessonSlug,
    exercise_id: exerciseId,
    language,
    source_code: sourceCode,
    stdout,
    stderr,
    passed: evaluated.passedAll,
    tests_passed: passedCount,
    tests_total: evaluated.results.length,
    execution_ms: durationMs,
    created_at: now,
  });

  const lessonDocRef = db
    .collection('lesson_progress')
    .doc(user.uid)
    .collection('lessons')
    .doc(`${courseSlug}__${lessonSlug}`);

  const existingSnap = await lessonDocRef.get();
  const existing = existingSnap.exists ? existingSnap.data()! : null;
  const alreadyCompleted = existing?.status === 'completed';
  const nextStatus = alreadyCompleted || evaluated.passedAll ? 'completed' : 'in_progress';

  await lessonDocRef.set(
    {
      user_id: user.uid,
      course_slug: courseSlug,
      lesson_slug: lessonSlug,
      status: nextStatus,
      attempts_count: (existing?.attempts_count ?? 0) + 1,
      time_spent_seconds:
        (existing?.time_spent_seconds ?? 0) + Math.max(15, Math.round(durationMs / 1000)),
      completed_at:
        nextStatus === 'completed' && !alreadyCompleted ? now : existing?.completed_at ?? null,
      updated_at: now,
    },
    { merge: true }
  );

  let xpAwarded = 0;
  let unlockedAchievements: string[] = [];
  let issuedCertificateCode: string | null = null;

  if (evaluated.passedAll) {
    const lessonXp = found.lesson.xp_reward + found.lesson.exercise.xp_reward;
    const { awarded } = await awardXpIdempotent({
      userId: user.uid,
      amount: lessonXp,
      sourceType: 'lesson',
      sourceRef: `${courseSlug}:${lessonSlug}`,
      idempotencyKey: `lesson-complete:${user.uid}:${courseSlug}:${lessonSlug}`,
    });
    if (awarded) xpAwarded = lessonXp;

    await updateLearningStreak(user.uid);

    const profileSnap = await db.collection('profiles').doc(user.uid).get();
    const studentName = profileSnap.data()?.full_name || 'Amrita Sai Student';

    const sync = await syncStudentAchievementsAndCertificates({
      userId: user.uid,
      studentName,
      courseSlugJustCompleted: courseSlug,
    });
    unlockedAchievements = sync.unlockedSlugs;
    issuedCertificateCode = sync.issuedCertificateCode;

    // Update active roadmap item status if present
    const roadmapRef = db.collection('learning_roadmaps').doc(user.uid);
    const roadmapSnap = await roadmapRef.get();
    if (roadmapSnap.exists) {
      const allLessonsSnap = await db
        .collection('lesson_progress')
        .doc(user.uid)
        .collection('lessons')
        .where('course_slug', '==', courseSlug)
        .where('status', '==', 'completed')
        .get();
      const roadmapStatus =
        allLessonsSnap.size >= found.course.lessons.length ? 'completed' : 'in_progress';
      const items = (roadmapSnap.data()?.items ?? []).map((item: { course_slug: string }) =>
        item.course_slug === courseSlug ? { ...item, status: roadmapStatus } : item
      );
      await roadmapRef.update({ items, updated_at: now });
    }
  }

  return NextResponse.json({
    ok: true,
    passed: evaluated.passedAll,
    results: evaluated.results,
    xpAwarded,
    unlockedAchievements,
    issuedCertificateCode,
  });
  });
}
