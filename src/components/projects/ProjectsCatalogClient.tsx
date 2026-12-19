'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, FolderGit2, Search } from 'lucide-react';
import type { ProjectDefinition } from '@/types/database';

export function ProjectsCatalogClient({
  projects,
  statusBySlug,
}: {
  projects: ProjectDefinition[];
  statusBySlug: Record<string, string>;
}) {
  const [search, setSearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  const languages = useMemo(() => {
    return ['all', ...Array.from(new Set(projects.map((p) => p.language))).sort()];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (languageFilter !== 'all' && p.language !== languageFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.summary.toLowerCase().includes(q) &&
        !p.skills_required.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [projects, search, languageFilter, difficultyFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6AA6DA]">
          <FolderGit2 className="h-4 w-4" /> Project Studio
        </div>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-text-heading sm:text-[32px] sm:leading-tight">
          Practical Programming Projects
        </h1>
        <p className="mt-1.5 max-w-3xl text-base font-normal text-text-secondary">
          15 step-by-step guided projects: 5 in Python, 5 in C, and 5 in Java. Learn the complete
          logic, build inside the terminal, save your source file, and push directly to GitHub.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects or skills..."
              aria-label="Search projects"
              className="w-full rounded-lg border border-border-subtle bg-bg-primary py-2.5 pl-10 pr-4 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter projects by language"
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang === 'all' ? 'All Technologies' : `Language: ${lang.toUpperCase()}`}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter projects by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          >
            <option value="all">All Difficulty Levels ({projects.length})</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-8 text-center text-sm text-text-muted">
          No projects match your current filters.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((proj) => {
            const status = statusBySlug[proj.slug] ?? 'not_started';
            return (
              <Link
                key={proj.slug}
                href={`/projects/${proj.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-secondary p-5 transition hover:border-border-strong"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-bg-elevated px-2.5 py-0.5 font-mono text-[11px] font-semibold text-text-heading">
                      {proj.language.toUpperCase()}
                    </span>
                    <span
                      className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        status === 'completed'
                          ? 'bg-[#DBE3E9] text-[#2D6BA3]'
                          : status === 'in_progress'
                            ? 'bg-[#EAF1FB] text-[#245FA6]'
                            : 'bg-bg-primary text-text-muted'
                      }`}
                    >
                      {status.replace('_', ' ')}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-[19px] font-semibold leading-snug text-text-primary group-hover:text-text-heading">
                    {proj.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-text-secondary">{proj.summary}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {proj.skills_required.map((sk) => (
                      <span
                        key={sk}
                        className="rounded border border-border-subtle bg-bg-primary px-2 py-0.5 text-[11px] text-text-secondary"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Clock className="h-3.5 w-3.5" /> {proj.estimated_hours}h • {proj.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#2D6BA3] dark:text-emerald-300">
                    {status === 'completed' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                      </>
                    ) : (
                      <>View Project →</>
                    )}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
