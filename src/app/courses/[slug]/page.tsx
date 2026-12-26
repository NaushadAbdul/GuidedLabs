import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderGit2,
  Layers,
  Lock,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { CourseArtwork } from '@/app/courses/CourseArtwork';
import { getCourseBySlugLive } from '@/lib/courses/repository';
import { getProjectBySlug } from '@/data/projects';
import {
  computeCourseExamProgress,
  GRAND_TEST_ID,
  PASSING_SCORE_PERCENT,
} from '@/lib/exams/engine';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getCourseBySlugLive(slug);
  if (!course) notFound();

  const completedSlugs = new Set<string>();
  const moduleExamRecords = new Map<string, { passed: boolean; bestScore: number }>();
  let grandTestRecord: { passed: boolean; bestScore: number } | null = null;
  let certificateCode: string | null = null;

  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (user && db) {
    const [progSnap, certSnap, modExamSnap, grandExamSnap] = await Promise.all([
      db
        .collection('lesson_progress')
        .doc(user.uid)
        .collection('lessons')
        .where('course_slug', '==', course.slug)
        .where('status', '==', 'completed')
        .get(),
      db
        .collection('certificates')
        .where('user_id', '==', user.uid)
        .where('course_slug', '==', course.slug)
        .limit(1)
        .get(),
      db
        .collection('module_exams')
        .doc(user.uid)
        .collection('exams')
        .where('course_slug', '==', course.slug)
        .get(),
      db.collection('course_exams').doc(user.uid).collection('exams').doc(course.slug).get(),
      db
        .collection('saved_code')
        .doc(`explored_course_${user.uid}`)
        .set(
          { course_slug: course.slug, updated_at: new Date().toISOString() },
          { merge: true }
        )
        .catch(() => {}),
    ]);

    for (const d of progSnap.docs) completedSlugs.add(d.data().lesson_slug);
    if (!certSnap.empty) {
      certificateCode = certSnap.docs[0].data().certificate_code;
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

  const examProgress = computeCourseExamProgress({
    course,
    completedLessonSlugs: completedSlugs,
    moduleExamRecords,
    grandTestRecord,
  });
  const moduleStateMap = new Map(examProgress.modules.map((m) => [m.moduleSlug, m]));

  const sortedLessons = [...course.lessons].sort((a, b) => a.sort_order - b.sort_order);
  const totalLessons = sortedLessons.length;
  const doneCount = sortedLessons.filter((l) => completedSlugs.has(l.slug)).length;
  const progressPct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;
  const nextLesson =
    sortedLessons.find(
      (l) => !completedSlugs.has(l.slug) && moduleStateMap.get(l.module_slug)?.lessonsUnlocked
    ) ?? sortedLessons[0];
  const includedProjects = (course.included_projects ?? [])
    .map((ps) => getProjectBySlug(ps))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <AcademyPageFrame>
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore Courses
        </Link>

        {/* Course Header & Progress Bar */}
        <section className="space-y-4 rounded-2xl border border-border-subtle bg-bg-secondary p-6 sm:p-8">
          <CourseArtwork
            category={course.category}
            title={course.title}
            language={course.primary_language}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#DBE3E9] px-2.5 py-1 text-xs font-semibold text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300">
              {course.category}
            </span>
            <span className="rounded-md bg-bg-elevated px-2.5 py-1 font-mono text-xs capitalize text-text-muted">
              {course.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-text-muted">
              <Clock className="h-3.5 w-3.5" /> {course.estimated_hours} hrs
            </span>
            <span className="font-mono text-xs font-semibold text-[#2D6BA3] dark:text-emerald-400">+{course.xp_reward} XP</span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold text-[#2D6BA3] dark:text-text-primary sm:text-[32px] sm:leading-tight">
            {course.title}
          </h1>
          <p className="mt-2 max-w-3xl font-sans text-base font-normal leading-relaxed text-text-secondary sm:text-[17px]">
            {course.description}
          </p>

          {/* Persistent Course Progress & Start Bar */}
          <div className="mt-5 rounded-xl border border-border-subtle bg-bg-primary p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Course Progress
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-text-primary">
                  {doneCount} / {totalLessons} interactive programs completed ({progressPct}%)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {nextLesson && (
                  <Link
                    href={`/courses/${course.slug}/lessons/${nextLesson.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#215382]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {doneCount === 0
                      ? 'Start Course'
                      : doneCount >= totalLessons
                        ? 'Review Course'
                        : 'Continue Course'}
                  </Link>
                )}
                {certificateCode && (
                  <a
                    href={`/api/certificates/${certificateCode}/pdf`}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2D6BA3]/35 bg-[#DBE3E9] px-4 py-2.5 text-xs font-semibold text-[#2D6BA3] hover:bg-[#CFDCE5] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    <Award className="h-4 w-4" /> Download Certificate PDF
                  </a>
                )}
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  progressPct === 100
                    ? 'bg-[#2D6BA3]'
                    : 'bg-[#2D6BA3]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Objectives & Criteria */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
            <h2 className="font-display text-base font-semibold text-text-primary">Learning Objectives</h2>
            <ul className="mt-3 space-y-2 text-sm text-text-secondary">
              {course.learning_objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6BA3] dark:text-emerald-400" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5 space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-text-primary">
                <ShieldCheck className="h-4 w-4 text-[#2D6BA3] dark:text-[#4ADE80]" /> Completion Criteria
              </h2>
              <p className="mt-1.5 text-sm text-text-secondary">{course.completion_criteria}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Prerequisites
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                {course.prerequisites.length > 0
                  ? course.prerequisites.join(', ')
                  : 'None — learn completely from scratch'}
              </p>
            </div>
          </div>
        </section>

        {/* Complete Theory Guide (Learn from Scratch) */}
        {course.theory_topics && course.theory_topics.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#2D6BA3] dark:text-[#4ADE80]" />
              <h2 className="font-display text-xl font-bold text-[#2D6BA3] dark:text-text-primary sm:text-2xl">
                1. Complete Theory &amp; Foundations (Learn from Scratch)
              </h2>
            </div>

            <div className="space-y-4">
              {course.theory_topics.map((topic) => (
                <article
                  key={topic.title}
                  className="rounded-xl border border-border-subtle bg-bg-secondary p-5"
                >
                  <h3 className="font-display text-base font-bold text-text-primary">
                    {topic.title}
                  </h3>
                  <p className="mt-1 text-sm text-text-secondary">{topic.summary}</p>
                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-text-secondary">
                    {topic.key_points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2D6BA3] dark:bg-[#4ADE80]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  {topic.code_snippet && (
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-white/10 bg-[#131C18] p-3.5 font-mono text-xs leading-5 text-[#E2E8F0]">
                      <code>{topic.code_snippet}</code>
                    </pre>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Interactive Programs & Lessons */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#2D6BA3] dark:text-[#4ADE80]" />
            <h2 className="font-display text-xl font-bold text-[#2D6BA3] dark:text-text-primary sm:text-2xl">
              2. Interactive Programs &amp; Coding Exercises
            </h2>
          </div>

          {course.modules.map((mod, modIdx) => {
            const modLessons = sortedLessons.filter((l) => l.module_slug === mod.slug);
            const modState = moduleStateMap.get(mod.slug);
            const lessonsUnlocked = modState?.lessonsUnlocked ?? modIdx === 0;
            const examUnlocked = Boolean(modState?.examUnlocked);
            const examPassed = Boolean(modState?.examPassed);
            const examBestScore = modState?.examBestScore ?? null;
            const examQuestionCount = modState?.examQuestionCount ?? 0;

            return (
              <div
                key={mod.slug}
                className={`rounded-xl border bg-bg-secondary p-5 ${
                  lessonsUnlocked ? 'border-border-subtle' : 'border-border-subtle opacity-80'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-text-primary">
                      {mod.title}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">{mod.description}</p>
                  </div>
                  {!lessonsUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-bg-elevated px-2.5 py-1 text-[11px] font-semibold text-text-muted">
                      <Lock className="h-3 w-3" /> Pass previous module exam
                    </span>
                  ) : examPassed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DBE3E9] px-2.5 py-1 text-[11px] font-semibold text-[#2D6BA3] dark:bg-emerald-500/20 dark:text-[#4ADE80]">
                      <CheckCircle2 className="h-3 w-3" /> Module Exam Passed ({examBestScore}%)
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-text-muted">
                      {modState?.completedLessons ?? 0}/{modState?.totalLessons ?? modLessons.length} done
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-2.5">
                  {modLessons.map((lesson) => {
                    const done = completedSlugs.has(lesson.slug);
                    if (!lessonsUnlocked) {
                      return (
                        <div
                          key={lesson.slug}
                          className="flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-bg-primary/60 p-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-text-muted">
                              <Lock className="h-3.5 w-3.5" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-text-muted">
                                {lesson.title}
                              </p>
                              <p className="mt-0.5 text-xs text-text-muted">
                                Locked — pass {modState?.previousModuleTitle ?? 'previous module'} exam ({PASSING_SCORE_PERCENT}%) to unlock.
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xs text-text-muted">Locked</span>
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={lesson.slug}
                        href={`/courses/${course.slug}/lessons/${lesson.slug}`}
                        className="flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-bg-primary p-4 transition hover:border-[#2D6BA3]/40"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              done
                                ? 'bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/20 dark:text-emerald-400'
                                : 'bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <BookOpen className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-text-primary">
                              {lesson.title}
                            </p>
                            <p className="mt-0.5 text-xs text-text-muted">
                              {lesson.concept_summary}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono text-xs text-text-muted">
                          <span>{lesson.estimated_minutes}m</span>
                          <p className="font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">
                            +{lesson.xp_reward + lesson.exercise.xp_reward} XP
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* Required Module Exam Card */}
                {examQuestionCount > 0 && (
                  <div
                    className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 ${
                      examPassed
                        ? 'border-[#2D6BA3]/40 bg-[#DBE3E9]/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                        : examUnlocked
                          ? 'border-[#C5CA84]/45 bg-[#FEF7E6] dark:border-amber-500/35 dark:bg-amber-500/10'
                          : 'border-border-subtle bg-bg-primary/60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {examPassed ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2D6BA3] dark:text-[#4ADE80]" />
                      ) : examUnlocked ? (
                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6700] dark:text-amber-300" />
                      ) : (
                        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-text-muted" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-text-primary">
                          Module {modIdx + 1} Exam ({examQuestionCount} questions • Pass: {PASSING_SCORE_PERCENT}%)
                        </p>
                        <p className="text-xs text-text-secondary">
                          {examPassed
                            ? `Passed with best score ${examBestScore}%. Locked fullscreen exam mode.`
                            : examUnlocked
                              ? 'All module lessons complete! Take this locked exam to unlock the next stage.'
                              : 'Complete all lessons in this module to unlock its locked exam.'}
                        </p>
                      </div>
                    </div>

                    {examUnlocked ? (
                      <Link
                        href={`/courses/${course.slug}/exams/${mod.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#215382]"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {examPassed ? 'Retake Exam' : 'Write Module Exam'}
                      </Link>
                    ) : (
                      <span className="rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-medium text-text-muted">
                        Locked
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Course Grand Test Card */}
          {examProgress.grandTestQuestionCount > 0 && (
            <div
              className={`rounded-2xl border-2 p-6 ${
                examProgress.grandTestPassed
                  ? 'border-[#2D6BA3] bg-[#DBE3E9] dark:border-emerald-500/50 dark:bg-emerald-500/10'
                  : examProgress.grandTestUnlocked
                    ? 'border-[#2D6BA3] bg-bg-secondary shadow-card'
                    : 'border-dashed border-border-strong bg-bg-secondary/75'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                      examProgress.grandTestPassed
                        ? 'bg-[#2D6BA3] text-white'
                        : examProgress.grandTestUnlocked
                          ? 'bg-[#2D6BA3] text-white'
                          : 'bg-bg-elevated text-text-muted'
                    }`}
                  >
                    {examProgress.grandTestUnlocked ? (
                      <Award className="h-6 w-6" />
                    ) : (
                      <Lock className="h-6 w-6" />
                    )}
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                      Final Assessment • Locked Exam Mode
                    </span>
                    <h3 className="font-display text-xl font-bold text-text-primary">
                      Course Grand Test ({examProgress.grandTestQuestionCount} questions • Pass: {PASSING_SCORE_PERCENT}%)
                    </h3>
                    <p className="mt-1 text-sm text-text-secondary">
                      {examProgress.grandTestPassed
                        ? `Congratulations! You passed the Grand Test with a best score of ${examProgress.grandTestBestScore}%.`
                        : examProgress.grandTestUnlocked
                          ? 'All module exams passed! Write the locked full-course Grand Test covering every module.'
                          : 'Complete every module and pass all module exams to unlock the Grand Test.'}
                    </p>
                  </div>
                </div>

                {examProgress.grandTestUnlocked ? (
                  <Link
                    href={`/courses/${course.slug}/exams/${GRAND_TEST_ID}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#215382]"
                  >
                    <Lock className="h-4 w-4" />
                    {examProgress.grandTestPassed ? 'Retake Grand Test' : 'Write Grand Test'}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-muted">
                    <Lock className="h-3.5 w-3.5" /> Complete All Modules First
                  </span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Projects Included in This Course */}
        {includedProjects.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-5 w-5 text-[#9A6700] dark:text-amber-400" />
              <h2 className="font-display text-xl font-bold text-[#2D6BA3] dark:text-text-primary">
                3. Guided Projects Included in This Course
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {includedProjects.map((proj) => (
                <Link
                  key={proj.slug}
                  href={`/projects/${proj.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-secondary p-5 transition hover:border-[#2D6BA3]/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-[#C5CA84]/30 bg-[#FEF7E6] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#9A6700] dark:bg-amber-500/15 dark:text-amber-300">
                        {proj.difficulty} Project
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">+{proj.xp_reward} XP</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-bold text-text-primary group-hover:text-[#2D6BA3] dark:group-hover:text-[#4ADE80]">
                      {proj.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {proj.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-text-muted">
                    <span>{proj.milestones.length} guided milestones</span>
                    <span className="font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">Open Project →</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AcademyPageFrame>
  );
}
