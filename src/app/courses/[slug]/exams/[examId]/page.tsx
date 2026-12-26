import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Lock } from 'lucide-react';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { CourseExamRunner } from '@/app/courses/[slug]/exams/[examId]/CourseExamRunner';
import { getCourseBySlugLive } from '@/lib/courses/repository';
import {
  buildGrandTestQuestions,
  buildModuleExamQuestions,
  computeCourseExamProgress,
  GRAND_TEST_ID,
  PASSING_SCORE_PERCENT,
  toClientExamQuestions,
} from '@/lib/exams/engine';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default async function CourseExamPage({
  params,
}: {
  params: Promise<{ slug: string; examId: string }>;
}) {
  const { slug, examId } = await params;
  const course = await getCourseBySlugLive(slug);
  if (!course || course.status !== 'published') notFound();

  const isGrandTest = examId === GRAND_TEST_ID;
  const mod = isGrandTest ? null : course.modules.find((m) => m.slug === examId);
  if (!isGrandTest && !mod) notFound();

  const user = await getAuthenticatedUser();
  if (isFirebaseAdminConfigured()) {
    if (!user) {
      redirect(`/login?next=/courses/${slug}/exams/${examId}`);
    }
    if (!user.emailVerified) {
      redirect('/verify-email');
    }
  }

  const db = getAdminDb();
  const completedLessonSlugs = new Set<string>();
  const moduleExamRecords = new Map<string, { passed: boolean; bestScore: number }>();
  let grandTestRecord: { passed: boolean; bestScore: number } | null = null;

  if (user && db) {
    const [progSnap, modExamSnap, grandExamSnap] = await Promise.all([
      db
        .collection('lesson_progress')
        .doc(user.uid)
        .collection('lessons')
        .where('course_slug', '==', slug)
        .where('status', '==', 'completed')
        .get(),
      db
        .collection('module_exams')
        .doc(user.uid)
        .collection('exams')
        .where('course_slug', '==', slug)
        .get(),
      db.collection('course_exams').doc(user.uid).collection('exams').doc(slug).get(),
    ]);

    for (const d of progSnap.docs) {
      const lSlug = d.data()?.lesson_slug;
      if (typeof lSlug === 'string') completedLessonSlugs.add(lSlug);
    }
    for (const d of modExamSnap.docs) {
      const data = d.data();
      if (typeof data?.module_slug === 'string') {
        moduleExamRecords.set(data.module_slug, {
          passed: Boolean(data.passed),
          bestScore: Number(data.best_score ?? data.score_percent ?? 0),
        });
      }
    }
    if (grandExamSnap.exists) {
      const g = grandExamSnap.data()!;
      grandTestRecord = {
        passed: Boolean(g.passed),
        bestScore: Number(g.best_score ?? g.score_percent ?? 0),
      };
    }
  }

  const progress = computeCourseExamProgress({
    course,
    completedLessonSlugs,
    moduleExamRecords,
    grandTestRecord,
  });

  const unlocked = isGrandTest
    ? progress.grandTestUnlocked
    : Boolean(progress.modules.find((m) => m.moduleSlug === examId)?.examUnlocked);

  if (!unlocked) {
    return (
      <AcademyPageFrame>
        <div className="mx-auto max-w-lg rounded-2xl border border-border-subtle bg-bg-secondary p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-bg-elevated text-text-muted">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-text-primary">Exam Locked</h1>
          <p className="mt-2 text-sm text-text-secondary">
            {isGrandTest
              ? 'Complete all modules and pass every module exam first to unlock the Course Grand Test.'
              : 'Complete every lesson in this module first to unlock its Module Exam.'}
          </p>
          <Link
            href={`/courses/${slug}`}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#215382]"
          >
            Back to Course
          </Link>
        </div>
      </AcademyPageFrame>
    );
  }

  const rawQuestions = isGrandTest
    ? buildGrandTestQuestions(course)
    : buildModuleExamQuestions(course, examId);
  const questions = toClientExamQuestions(rawQuestions);

  const examTitle = isGrandTest ? `${course.title} — Grand Test` : `${mod!.title} — Exam`;
  const existingRecord = isGrandTest
    ? grandTestRecord
    : moduleExamRecords.get(examId) ?? null;

  return (
    <AcademyPageFrame>
      <CourseExamRunner
        courseSlug={course.slug}
        courseTitle={course.title}
        examId={examId}
        examTitle={examTitle}
        isGrandTest={isGrandTest}
        passingScore={PASSING_SCORE_PERCENT}
        questions={questions}
        bestScore={existingRecord?.bestScore ?? null}
        alreadyPassed={Boolean(existingRecord?.passed)}
      />
    </AcademyPageFrame>
  );
}
