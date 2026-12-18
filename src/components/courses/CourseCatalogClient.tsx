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
  Sparkles,
} from 'lucide-react';
import { COURSE_CATEGORIES } from '@/data/courses';
import { CourseArtwork } from '@/components/courses/CourseArtwork';
import type { CourseDefinition } from '@/types/database';

export function CourseCatalogClient({
  courses,
  completedSlugsByCourse = {},
}: {
  courses: CourseDefinition[];
  completedSlugsByCourse?: Record<string, string[]>;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All Tracks');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (category !== 'All Tracks' && c.category !== category) return false;
      if (difficultyFilter !== 'all' && c.difficulty !== difficultyFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.subtitle.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [courses, search, category, difficultyFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6">
        <h1 className="font-sans text-2xl font-bold text-text-primary sm:text-[32px] sm:leading-tight">
          Explore Courses
        </h1>
        <p className="mt-2 font-sans text-base font-normal text-text-secondary sm:text-[17px]">
          Learn every topic from scratch with structured theory, runnable programs, automated tests,
          and guided real-world projects—100% free.
        </p>

        <div className="mt-5 flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Python, C, Java, React, SQL, Machine Learning, RAG..."
              aria-label="Search courses"
              className="w-full rounded-xl border border-border-subtle bg-bg-primary py-2.5 pl-10 pr-4 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          >
            <option value="all">All Levels ({courses.length})</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {COURSE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                category === cat
                  ? 'border-brand-indigo bg-indigo-500/20 text-indigo-300'
                  : 'border-border-subtle bg-bg-primary text-text-secondary hover:text-text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-8 text-center text-sm text-text-muted">
          No courses match your search filter.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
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

            const theoryCount = course.theory_topics?.length ?? 0;
            const projectCount = course.included_projects?.length ?? 0;

            return (
              <div
                key={course.slug}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-bg-secondary p-4 transition hover:border-border-strong"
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
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300">
                      {course.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                      <Sparkles className="h-3 w-3" /> +{course.xp_reward} XP
                    </span>
                  </div>

                  <Link
                    href={`/courses/${course.slug}`}
                    className="mt-3 block font-sans text-[20px] font-semibold leading-snug text-text-primary hover:text-indigo-400"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1.5 text-sm text-text-secondary">{course.subtitle}</p>

                  {/* Theory + Programs + Projects breakdown */}
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-text-muted">
                    <span className="inline-flex items-center gap-1 rounded-md bg-bg-primary px-2 py-0.5">
                      <Layers className="h-3 w-3 text-cyan-400" /> {theoryCount} Theory
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-bg-primary px-2 py-0.5">
                      <BookOpen className="h-3 w-3 text-indigo-400" /> {totalLessons} Programs
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-bg-primary px-2 py-0.5">
                      <FolderGit2 className="h-3 w-3 text-amber-400" /> {projectCount} Projects
                    </span>
                  </div>
                </div>

                {/* Course Bar: Progress Bar + Start Course Option */}
                <div className="mt-5 space-y-3 border-t border-border-subtle pt-3.5">
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 capitalize text-text-muted">
                        <Clock className="h-3 w-3" /> {course.estimated_hours}h •{' '}
                        {course.difficulty}
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          progressPct === 100
                            ? 'text-emerald-400'
                            : progressPct > 0
                              ? 'text-indigo-300'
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
                        className={`h-full rounded-full transition-all duration-500 ${
                          progressPct === 100
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-brand-indigo to-brand-violet'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={startHref}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-3 py-2 font-sans text-[15px] font-semibold text-white shadow-sm transition hover:opacity-95"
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
                      className="inline-flex items-center justify-center rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary"
                    >
                      Theory & Syllabus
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
