import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Lock } from 'lucide-react';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { LessonWorkspace } from '@/app/courses/[slug]/lessons/[lessonSlug]/LessonWorkspace';
import { getLessonFromCourseLive } from '@/lib/courses/repository';
import { computeCourseExamProgress, PASSING_SCORE_PERCENT } from '@/lib/exams/engine';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured, isRemoteRunnerConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}) {
  const { slug, lessonSlug } = await params;
  const found = await getLessonFromCourseLive(slug, lessonSlug);
  if (!found) notFound();

  let initiallyCompleted = false;
  let initialBookmarked = false;
  let initialQuizScore: number | null = null;
  let completedLessonSlugs: string[] = [];
  let experienceLevel = 'beginner';

  const user = await getAuthenticatedUser();
  if (isFirebaseAdminConfigured()) {
    if (!user) {
      redirect(`/login?next=/courses/${slug}/lessons/${lessonSlug}`);
    }
    if (!user.emailVerified) {
      redirect('/verify-email');
    }
  }

  const db = getAdminDb();
  if (user && db) {
    const [courseProgressSnap, profileSnap, modExamSnap] = await Promise.all([
      db
        .collection('lesson_progress')
        .doc(user.uid)
        .collection('lessons')
        .where('course_slug', '==', slug)
        .get(),
      db.collection('profiles').doc(user.uid).get(),
      db
        .collection('module_exams')
        .doc(user.uid)
        .collection('exams')
        .where('course_slug', '==', slug)
        .get(),
      db
        .collection('saved_code')
        .doc(`explored_course_${user.uid}`)
        .set(
          {
            course_slug: slug,
            lesson_slug: lessonSlug,
            updated_at: new Date().toISOString(),
          },
          { merge: true }
        )
        .catch(() => {}),
    ]);

    const completedSet: string[] = [];
    for (const docSnap of courseProgressSnap.docs) {
      const data = docSnap.data();
      if (data?.status === 'completed' && typeof data.lesson_slug === 'string') {
        completedSet.push(data.lesson_slug);
      }
      if (data?.lesson_slug === lessonSlug) {
        initiallyCompleted = data?.status === 'completed';
        initialBookmarked = Boolean(data?.bookmarked);
        initialQuizScore = typeof data?.quiz_score === 'number' ? data.quiz_score : null;
      }
    }

    const moduleExamRecords = new Map<string, { passed: boolean; bestScore: number }>();
    for (const docSnap of modExamSnap.docs) {
      const data = docSnap.data();
      if (typeof data?.module_slug === 'string') {
        moduleExamRecords.set(data.module_slug, {
          passed: Boolean(data.passed),
          bestScore: Number(data.best_score ?? data.score_percent ?? 0),
        });
      }
    }

    const examProgress = computeCourseExamProgress({
      course: found.course,
      completedLessonSlugs: new Set(completedSet),
      moduleExamRecords,
      grandTestRecord: null,
    });
    const modIdx = found.course.modules.findIndex((m) => m.slug === found.lesson.module_slug);
    const modState = examProgress.modules[modIdx];
    if (modState && !modState.lessonsUnlocked) {
      const prevMod = found.course.modules[modIdx - 1];
      return (
        <AcademyPageFrame>
          <div className="mx-auto max-w-lg rounded-2xl border border-border-subtle bg-bg-secondary p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-bg-elevated text-text-muted">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-text-primary">
              Module Locked
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Complete and pass the <strong>{prevMod?.title ?? 'previous module'}</strong> exam (at
              least {PASSING_SCORE_PERCENT}%) to unlock this lesson.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {prevMod && (
                <Link
                  href={`/courses/${slug}/exams/${prevMod.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#215382]"
                >
                  <Lock className="h-3.5 w-3.5" /> Write Previous Module Exam
                </Link>
              )}
              <Link
                href={`/courses/${slug}`}
                className="inline-flex items-center rounded-lg border border-border-subtle bg-bg-primary px-4 py-2.5 text-xs font-semibold text-text-primary"
              >
                Back to Course
              </Link>
            </div>
          </div>
        </AcademyPageFrame>
      );
    }

    completedLessonSlugs = completedSet;
    experienceLevel = profileSnap.data()?.experience_level ?? 'beginner';
  }

  return (
    <LessonWorkspace
      course={found.course}
      lesson={found.lesson}
      nextLesson={found.nextLesson}
      initiallyCompleted={initiallyCompleted}
      initialBookmarked={initialBookmarked}
      initialQuizScore={initialQuizScore}
      completedLessonSlugs={completedLessonSlugs}
      remoteRunnerConfigured={isRemoteRunnerConfigured()}
      experienceLevel={experienceLevel}
    />
  );
}
