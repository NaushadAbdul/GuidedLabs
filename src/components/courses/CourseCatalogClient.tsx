'use client';

import React from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FolderGit2,
  Layers,
  Play,
} from 'lucide-react';
import { CourseArtwork } from '@/components/courses/CourseArtwork';
import type { CourseDefinition } from '@/types/database';

export function CourseCatalogClient({
  courses,
  completedSlugsByCourse = {},
}: {
  courses: CourseDefinition[];
  completedSlugsByCourse?: Record<string, string[]>;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card">
        <h1 className="font-display text-2xl font-bold text-text-heading sm:text-[32px] sm:leading-tight">
          Course Catalog
        </h1>
        <p className="mt-1.5 text-base font-normal text-text-secondary">
          Structured programming and technology courses with concept guides, interactive exercises,
          automated checks, and guided projects.
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-8 text-center text-sm text-text-muted">
          No courses are currently available.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {courses.map((course) => {
            const sortedLessons = [...course.lessons].sort((a, b) => a.sort_order - b.sort_order);
            const completedSlugs = new Set(completedSlugsByCourse[course.slug] ?? []);
            const totalLessons = sortedLessons.length;
            const doneCount = sortedLessons.filter((l) => completedSlugs.has(l.slug)).length;
            const progressPct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;

            const nextLesson =
              sortedLessons.find((l) => !completedSlugs.has(l.slug)) ?? sortedLessons[0];
            const startHref = nextLesson
              ? `/courses/${course.slug}/lessons/${nextLesson.slug}`
              : `/courses/${course.slug}`;

            const ctaLabel =
              doneCount === 0
                ? 'Start Course'
                : doneCount >= totalLessons
                  ? 'Review Course'
                  : 'Continue Course';

            const moduleCount = course.modules.length;
            const theoryTopics = course.theory_topics ?? [];
            const projectCount = course.included_projects?.length ?? 0;

            return (
              <div
                key={course.slug}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-secondary p-4 transition hover:border-border-strong"
              >
                <div>
                  <Link href={`/courses/${course.slug}`} className="block">
                    <CourseArtwork
                      category={course.category}
                      title={course.title}
                      language={course.primary_language}
                      compact
                    />
                  </Link>

                  <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-bg-elevated px-2.5 py-0.5 font-medium text-text-heading">
                      {course.category}
                    </span>
                    <span className="rounded-md border border-border-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-text-muted">
                      {course.primary_language.toUpperCase()}
                    </span>
                  </div>

                  <Link
                    href={`/courses/${course.slug}`}
                    className="mt-3 block font-display text-[19px] font-semibold leading-snug text-text-primary hover:text-text-heading"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1.5 text-sm text-text-secondary">{course.subtitle}</p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-text-muted">
                    <span className="inline-flex items-center gap-1 rounded bg-bg-primary px-2 py-0.5">
                      <Layers className="h-3 w-3 text-[#285640]" /> {moduleCount} Modules
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-bg-primary px-2 py-0.5">
                      <BookOpen className="h-3 w-3 text-[#123B2A]" /> {totalLessons} Lessons
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-bg-primary px-2 py-0.5">
                      <FolderGit2 className="h-3 w-3 text-[#9A6700]" /> {projectCount} Projects
                    </span>
                  </div>

                  {theoryTopics.length > 0 && (
                    <div className="mt-3.5 rounded-lg border border-border-subtle bg-bg-primary p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-text-heading">
                        Syllabus Topics ({theoryTopics.length})
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-text-secondary">
                        {theoryTopics.map((topic) => (
                          <li key={topic.title} className="truncate">
                            {topic.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Progress Bar & Course Actions */}
                <div className="mt-5 space-y-3 border-t border-border-subtle pt-3.5">
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 capitalize text-text-muted">
                        <Clock className="h-3 w-3" /> {course.estimated_hours}h • {course.difficulty}
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          progressPct === 100
                            ? 'text-[#287D46]'
                            : progressPct > 0
                              ? 'text-[#123B2A]'
                              : 'text-text-muted'
                        }`}
                      >
                        {doneCount}/{totalLessons} ({progressPct}%)
                      </span>
                    </div>
                    <div
                      aria-label={`${course.title} progress ${progressPct}%`}
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-bg-subtle"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          progressPct === 100 ? 'bg-[#287D46]' : 'bg-[#123B2A]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={startHref}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#123B2A] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
                    >
                      {doneCount >= totalLessons && totalLessons > 0 ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                      {ctaLabel}
                    </Link>
                    <Link
                      href={`/courses/${course.slug}`}
                      className="inline-flex items-center justify-center rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-medium text-text-primary hover:bg-bg-elevated"
                    >
                      Syllabus
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
