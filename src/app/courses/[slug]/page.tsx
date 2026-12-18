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
  Play,
  ShieldCheck,
} from 'lucide-react';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { CourseArtwork } from '@/components/courses/CourseArtwork';
import { getCourseBySlug } from '@/data/courses';
import { getProjectBySlug } from '@/data/projects';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  if (!course) notFound();

  const completedSlugs = new Set<string>();
  let certificateCode: string | null = null;

  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (user && db) {
    const [progSnap, certSnap] = await Promise.all([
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
    ]);

    for (const d of progSnap.docs) completedSlugs.add(d.data().lesson_slug);
    if (!certSnap.empty) {
      certificateCode = certSnap.docs[0].data().certificate_code;
    }
  }

  const sortedLessons = [...course.lessons].sort((a, b) => a.sort_order - b.sort_order);
  const totalLessons = sortedLessons.length;
  const doneCount = sortedLessons.filter((l) => completedSlugs.has(l.slug)).length;
  const progressPct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;
  const nextLesson = sortedLessons.find((l) => !completedSlugs.has(l.slug)) ?? sortedLessons[0];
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
            <span className="rounded-md bg-[#EAF2EC] px-2.5 py-1 text-xs font-semibold text-[#123B2A] dark:bg-emerald-500/15 dark:text-emerald-300">
              {course.category}
            </span>
            <span className="rounded-md bg-bg-elevated px-2.5 py-1 font-mono text-xs capitalize text-text-muted">
              {course.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-text-muted">
              <Clock className="h-3.5 w-3.5" /> {course.estimated_hours} hrs
            </span>
            <span className="font-mono text-xs font-semibold text-[#287D46] dark:text-emerald-400">+{course.xp_reward} XP</span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold text-[#123B2A] dark:text-text-primary sm:text-[32px] sm:leading-tight">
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
                    className="inline-flex items-center gap-2 rounded-lg bg-[#123B2A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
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
                    className="inline-flex items-center gap-2 rounded-lg border border-[#287D46]/35 bg-[#EAF2EC] px-4 py-2.5 text-xs font-semibold text-[#123B2A] hover:bg-[#DCE9E0] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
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
                    ? 'bg-[#287D46]'
                    : 'bg-[#123B2A]'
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
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#287D46] dark:text-emerald-400" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5 space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-text-primary">
                <ShieldCheck className="h-4 w-4 text-[#123B2A] dark:text-[#4ADE80]" /> Completion Criteria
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
              <Layers className="h-5 w-5 text-[#123B2A] dark:text-[#4ADE80]" />
              <h2 className="font-display text-xl font-bold text-[#123B2A] dark:text-text-primary sm:text-2xl">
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
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#123B2A] dark:bg-[#4ADE80]" />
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
            <BookOpen className="h-5 w-5 text-[#123B2A] dark:text-[#4ADE80]" />
            <h2 className="font-display text-xl font-bold text-[#123B2A] dark:text-text-primary sm:text-2xl">
              2. Interactive Programs &amp; Coding Exercises
            </h2>
          </div>

          {course.modules.map((mod) => {
            const modLessons = sortedLessons.filter((l) => l.module_slug === mod.slug);
            return (
              <div
                key={mod.slug}
                className="rounded-xl border border-border-subtle bg-bg-secondary p-5"
              >
                <h3 className="font-display text-lg font-semibold text-text-primary">{mod.title}</h3>
                <p className="mt-1 text-xs text-text-muted">{mod.description}</p>

                <div className="mt-4 space-y-2.5">
                  {modLessons.map((lesson) => {
                    const done = completedSlugs.has(lesson.slug);
                    return (
                      <Link
                        key={lesson.slug}
                        href={`/courses/${course.slug}/lessons/${lesson.slug}`}
                        className="flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-bg-primary p-4 transition hover:border-[#123B2A]/40"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              done
                                ? 'bg-[#EAF2EC] text-[#287D46] dark:bg-emerald-500/20 dark:text-emerald-400'
                                : 'bg-[#EAF2EC] text-[#123B2A] dark:bg-emerald-500/15 dark:text-emerald-300'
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
                          <p className="font-semibold text-[#123B2A] dark:text-[#4ADE80]">
                            +{lesson.xp_reward + lesson.exercise.xp_reward} XP
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        {/* Projects Included in This Course */}
        {includedProjects.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <FolderGit2 className="h-5 w-5 text-[#9A6700] dark:text-amber-400" />
              <h2 className="font-display text-xl font-bold text-[#123B2A] dark:text-text-primary">
                3. Guided Projects Included in This Course
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {includedProjects.map((proj) => (
                <Link
                  key={proj.slug}
                  href={`/projects/${proj.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-secondary p-5 transition hover:border-[#123B2A]/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-[#B68A45]/30 bg-[#FEF7E6] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#9A6700] dark:bg-amber-500/15 dark:text-amber-300">
                        {proj.difficulty} Project
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#123B2A] dark:text-[#4ADE80]">+{proj.xp_reward} XP</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-bold text-text-primary group-hover:text-[#123B2A] dark:group-hover:text-[#4ADE80]">
                      {proj.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {proj.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-text-muted">
                    <span>{proj.milestones.length} guided milestones</span>
                    <span className="font-semibold text-[#123B2A] dark:text-[#4ADE80]">Open Project →</span>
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
