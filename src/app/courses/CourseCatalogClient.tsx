'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FolderGit2,
  Layers,
  Play,
  Search,
} from 'lucide-react';
import { CourseArtwork } from '@/app/courses/CourseArtwork';
import { EmptyState } from '@/components/shared/ui/EmptyState';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { CourseDefinition } from '@/types/database';

export function CourseCatalogClient({
  courses,
  completedSlugsByCourse = {},
}: {
  courses: CourseDefinition[];
  completedSlugsByCourse?: Record<string, string[]>;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const debouncedSearch = useDebouncedValue(searchQuery, 200);

  const filteredCourses = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return courses.filter((c) => {
      if (langFilter !== 'all' && c.primary_language.toLowerCase() !== langFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.primary_language.toLowerCase().includes(q)
      );
    });
  }, [courses, debouncedSearch, langFilter]);

  return (
    <div className="space-y-6">
      <div className="template-hero-banner p-6 sm:p-7">
        <h1 className="font-display text-2xl font-bold text-text-heading sm:text-[32px] sm:leading-tight">
          Our Courses
        </h1>
        <p className="mt-1.5 text-sm font-normal text-text-secondary sm:text-base">
          Structured programming and technology courses with concept guides, interactive exercises,
          automated checks, and guided projects.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses or topics..."
              aria-label="Search courses or topics"
              className="w-full rounded-xl border border-border-subtle bg-white/90 py-2 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-[#1D6EC4] focus:outline-none"
            />
          </div>
          {(['all', 'python', 'c', 'cpp', 'java'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLangFilter(lang)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold uppercase transition ${
                langFilter === lang
                  ? 'bg-[#0D2558] text-white'
                  : 'border border-border-subtle bg-white/85 text-text-secondary hover:bg-white'
              }`}
            >
              {lang === 'cpp' ? 'C++' : lang}
            </button>
          ))}
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching courses"
          description={
            courses.length === 0
              ? 'No published courses are currently available.'
              : 'No courses match your current search or language filter.'
          }
          actionLabel={courses.length > 0 ? 'Show All Courses' : undefined}
          onAction={
            courses.length > 0
              ? () => {
                  setSearchQuery('');
                  setLangFilter('all');
                }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {filteredCourses.map((course) => {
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
                className="template-card flex flex-col justify-between p-5 transition duration-200 hover:-translate-y-0.5 hover:border-border-strong"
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
                      <Layers className="h-3 w-3 text-[#6AA6DA]" /> {moduleCount} Modules
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-bg-primary px-2 py-0.5">
                      <BookOpen className="h-3 w-3 text-[#2D6BA3]" /> {totalLessons} Lessons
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
                            ? 'text-[#2D6BA3]'
                            : progressPct > 0
                              ? 'text-[#2D6BA3]'
                              : 'text-text-muted'
                        }`}
                      >
                        {doneCount}/{totalLessons} ({progressPct}%)
                      </span>
                    </div>
                    <div
                      aria-label={`${course.title} progress ${progressPct}%`}
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-bg-elevated"
                    >
                      <div
                        className="template-progress-fill h-full rounded-full transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <SpecularButton
                      variant="blue"
                      size="custom"
                      href={startHref}
                      className="flex-1 px-4 py-2 text-sm font-semibold"
                    >
                      {doneCount >= totalLessons && totalLessons > 0 ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                      {ctaLabel}
                    </SpecularButton>
                    <Link
                      href={`/courses/${course.slug}`}
                      className="inline-flex items-center justify-center rounded-full border border-border-subtle bg-bg-subtle px-4 py-2 text-xs font-semibold text-text-heading transition hover:bg-bg-elevated"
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
