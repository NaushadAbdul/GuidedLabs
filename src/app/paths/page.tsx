import Link from 'next/link';
import { ArrowRight, CheckCircle2, Compass, Lock, PlayCircle, Route } from 'lucide-react';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { ALL_COURSES } from '@/data/courses';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';

export const dynamic = 'force-dynamic';

export default async function LearningPathsPage() {
  const data = await loadStudentDashboardData();
  const items = data?.roadmapItems ?? [];
  const courseMap = new Map(ALL_COURSES.map((c) => [c.slug, c]));

  return (
    <AcademyPageFrame>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#123B2A] dark:text-[#4ADE80]">
              <Route className="h-3.5 w-3.5" /> Personalized Learning Roadmap
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#123B2A] dark:text-text-primary sm:text-[32px] sm:leading-tight">
              Your Step-by-Step Coding Path
            </h1>
            <p className="mt-1.5 font-sans text-base font-normal text-text-secondary sm:text-[17px]">
              Dynamically built from your diagnostic scores, prerequisites, and career interest.
            </p>
          </div>
          <Link
            href="/assessment"
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-[#EAF2EC] px-4 py-2 text-xs font-semibold text-[#123B2A] hover:bg-[#DCE9E0] dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <Compass className="h-4 w-4" />
            {data?.hasCompletedAssessment ? 'Re-evaluate & Update Path' : 'Take Assessment'}
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-8 text-center">
            <h2 className="font-display text-lg font-semibold text-text-primary">No Roadmap Generated Yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
              Take the Initial Skill Assessment so we can evaluate your current skills across 10
              topics and unlock your tailored roadmap.
            </p>
            <Link
              href="/assessment"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#123B2A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21]"
            >
              Start Skill Assessment <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="relative space-y-4 pl-5 before:absolute before:bottom-6 before:left-2.5 before:top-6 before:w-0.5 before:bg-border-subtle">
            {items.map((node, index) => {
              const course = courseMap.get(node.course_slug);
              const isPublished = course?.status === 'published';
              const isLocked = node.status === 'locked';
              const isDone = node.status === 'completed';

              return (
                <div
                  key={node.course_slug}
                  className={`relative rounded-xl border p-5 transition ${
                    isDone
                      ? 'border-[#287D46]/40 bg-bg-secondary'
                      : isLocked
                        ? 'border-border-subtle bg-bg-secondary/75 opacity-85'
                        : 'border-border-strong bg-bg-secondary shadow-card'
                  }`}
                >
                  <span
                    className={`absolute -left-[22px] top-6 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${
                      isDone
                        ? 'border-[#287D46] bg-[#287D46] text-white'
                        : isLocked
                          ? 'border-border-subtle bg-bg-elevated text-text-muted'
                          : 'border-[#123B2A] bg-[#123B2A] text-white'
                    }`}
                  >
                    {index + 1}
                  </span>

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-bg-elevated px-2 py-0.5 font-mono text-[11px] capitalize text-text-muted">
                          {node.level}
                        </span>
                        <span
                          className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            isDone
                              ? 'bg-[#EAF2EC] text-[#123B2A] dark:bg-emerald-500/15 dark:text-emerald-300'
                              : node.status === 'in_progress'
                                ? 'bg-[#EAF1FB] text-[#245FA6] dark:bg-blue-500/15 dark:text-blue-300'
                                : node.status === 'available'
                                  ? 'bg-[#EAF2EC] text-[#285640] dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : 'bg-bg-subtle text-text-muted'
                          }`}
                        >
                          {node.status.replace('_', ' ')}
                        </span>
                        {!isPublished && (
                          <span className="rounded-md bg-[#FEF7E6] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6700] dark:bg-amber-500/15 dark:text-amber-300">
                            Curriculum In Authoring
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 font-display text-lg font-bold text-text-primary">{node.title}</h2>
                      <p className="mt-1 text-sm text-text-secondary">
                        {node.recommendation_reason}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {isPublished && !isLocked ? (
                        <Link
                          href={`/courses/${node.course_slug}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#123B2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D2E21]"
                        >
                          {isDone ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Revisit Course
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" /> Open Course
                            </>
                          )}
                        </Link>
                      ) : (
                        <Link
                          href={`/courses/${node.course_slug}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-medium text-text-muted hover:text-text-primary"
                        >
                          <Lock className="h-3.5 w-3.5" /> View Syllabus
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AcademyPageFrame>
  );
}
