import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCourseBySlugLive } from '@/lib/courses/repository';
import {
  buildGrandTestQuestions,
  buildModuleExamQuestions,
  computeCourseExamProgress,
  gradeCourseExam,
  GRAND_TEST_ID,
} from '@/lib/exams/engine';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { awardXpIdempotent, updateLearningStreak } from '@/lib/gamification/service';
import { withIdempotency } from '@/lib/resilience/idempotency';
import { verifySameOrigin } from '@/lib/security/request-guard';

const examSubmitSchema = z.object({
  courseSlug: z.string().min(1).max(120),
  examId: z.string().min(1).max(120),
  answers: z.record(z.string(), z.string()),
  violations: z.number().int().min(0).max(50).optional().default(0),
});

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

  return withIdempotency(request, `exam-submit:${user.uid}`, async () => {

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = examSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid exam submission.' },
      { status: 400 }
    );
  }

  const { courseSlug, examId, answers, violations } = parsed.data;
  const course = await getCourseBySlugLive(courseSlug);
  if (!course || course.status !== 'published') {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  const isGrandTest = examId === GRAND_TEST_ID;
  const mod = isGrandTest ? null : course.modules.find((m) => m.slug === examId);
  if (!isGrandTest && !mod) {
    return NextResponse.json({ error: 'Module exam not found.' }, { status: 404 });
  }

  // Load current completion & exam state to enforce sequential unlocks server-side
  const [progSnap, modExamSnap, grandExamSnap] = await Promise.all([
    db
      .collection('lesson_progress')
      .doc(user.uid)
      .collection('lessons')
      .where('course_slug', '==', courseSlug)
      .where('status', '==', 'completed')
      .get(),
    db
      .collection('module_exams')
      .doc(user.uid)
      .collection('exams')
      .where('course_slug', '==', courseSlug)
      .get(),
    db.collection('course_exams').doc(user.uid).collection('exams').doc(courseSlug).get(),
  ]);

  const completedLessonSlugs = new Set<string>();
  for (const d of progSnap.docs) {
    const slug = d.data()?.lesson_slug;
    if (typeof slug === 'string') completedLessonSlugs.add(slug);
  }

  const moduleExamRecords = new Map<string, { passed: boolean; bestScore: number }>();
  for (const d of modExamSnap.docs) {
    const data = d.data();
    if (typeof data?.module_slug === 'string') {
      moduleExamRecords.set(data.module_slug, {
        passed: Boolean(data.passed),
        bestScore: Number(data.best_score ?? data.score_percent ?? 0),
      });
    }
  }

  const grandData = grandExamSnap.exists ? grandExamSnap.data() : null;
  const grandTestRecord = grandData
    ? {
        passed: Boolean(grandData.passed),
        bestScore: Number(grandData.best_score ?? grandData.score_percent ?? 0),
      }
    : null;

  const progress = computeCourseExamProgress({
    course,
    completedLessonSlugs,
    moduleExamRecords,
    grandTestRecord,
  });

  if (isGrandTest) {
    if (!progress.grandTestUnlocked) {
      return NextResponse.json(
        { error: 'Complete all modules and pass every module exam to unlock the Grand Test.' },
        { status: 403 }
      );
    }
  } else {
    const modState = progress.modules.find((m) => m.moduleSlug === examId);
    if (!modState?.examUnlocked) {
      return NextResponse.json(
        { error: 'Complete all lessons in this module first to unlock its exam.' },
        { status: 403 }
      );
    }
  }

  const questions = isGrandTest
    ? buildGrandTestQuestions(course)
    : buildModuleExamQuestions(course, examId);

  if (questions.length === 0) {
    return NextResponse.json({ error: 'No exam questions available for this exam.' }, { status: 400 });
  }

  const graded = gradeCourseExam(questions, answers);
  const now = new Date().toISOString();

  if (isGrandTest) {
    const prevBest = grandTestRecord?.bestScore ?? 0;
    const prevPassed = Boolean(grandTestRecord?.passed);
    await db
      .collection('course_exams')
      .doc(user.uid)
      .collection('exams')
      .doc(courseSlug)
      .set(
        {
          user_id: user.uid,
          course_slug: courseSlug,
          score_percent: graded.scorePercent,
          best_score: Math.max(prevBest, graded.scorePercent),
          passed: prevPassed || graded.passed,
          correct_count: graded.correctCount,
          total_count: graded.totalCount,
          violations,
          attempts: Number(grandData?.attempts ?? 0) + 1,
          updated_at: now,
        },
        { merge: true }
      );

    if (graded.passed) {
      await awardXpIdempotent({
        userId: user.uid,
        amount: 150,
        sourceType: 'course_exam',
        sourceRef: courseSlug,
        idempotencyKey: `grand-exam-pass:${user.uid}:${courseSlug}`,
      });
    }
  } else {
    const docId = `${courseSlug}__${examId}`;
    const existingSnap = await db
      .collection('module_exams')
      .doc(user.uid)
      .collection('exams')
      .doc(docId)
      .get();
    const existing = existingSnap.exists ? existingSnap.data() : null;
    const prevBest = Number(existing?.best_score ?? 0);
    const prevPassed = Boolean(existing?.passed);

    await db
      .collection('module_exams')
      .doc(user.uid)
      .collection('exams')
      .doc(docId)
      .set(
        {
          user_id: user.uid,
          course_slug: courseSlug,
          module_slug: examId,
          score_percent: graded.scorePercent,
          best_score: Math.max(prevBest, graded.scorePercent),
          passed: prevPassed || graded.passed,
          correct_count: graded.correctCount,
          total_count: graded.totalCount,
          violations,
          attempts: Number(existing?.attempts ?? 0) + 1,
          updated_at: now,
        },
        { merge: true }
      );

    if (graded.passed) {
      await awardXpIdempotent({
        userId: user.uid,
        amount: 40,
        sourceType: 'module_exam',
        sourceRef: docId,
        idempotencyKey: `module-exam-pass:${user.uid}:${docId}`,
      });
    }
  }

  await updateLearningStreak(user.uid);

  return NextResponse.json({
    ok: true,
    ...graded,
  });
  });
}
