'use client';

import React from 'react';
import { ArrowRight, CheckCircle2, Clock, FolderGit2 } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import type { ProjectDefinition } from '@/types/database';

const TRACKS: {
  language: 'python' | 'c' | 'java';
  title: string;
  subtitle: string;
  accentBg: string;
  badgeText: string;
  borderTint: string;
}[] = [
  {
    language: 'python',
    title: 'Python Projects (5)',
    subtitle: 'Build automation tools, calculators, games, OOP managers, and banking simulations.',
    accentBg: 'bg-[#FAF6DC]',
    badgeText: 'text-[#5A5218]',
    borderTint: 'border-[#ECE6BA]',
  },
  {
    language: 'c',
    title: 'C Programming Projects (5)',
    subtitle: 'Master switch-case menus, arrays, structs, pointers, and modular C programs.',
    accentBg: 'bg-[#E8F2FC]',
    badgeText: 'text-[#215B96]',
    borderTint: 'border-[#D0E4F7]',
  },
  {
    language: 'java',
    title: 'Java Projects (5)',
    subtitle: 'Practice OOP classes, encapsulation, ArrayList CRUD, inheritance, and polymorphism.',
    accentBg: 'bg-[#EEF5E6]',
    badgeText: 'text-[#3B6422]',
    borderTint: 'border-[#D6E6C6]',
  },
];

export function ProjectsCatalogClient({
  projects,
  statusBySlug,
}: {
  projects: ProjectDefinition[];
  statusBySlug: Record<string, string>;
}) {
  return (
    <div className="space-y-8">
      <div className="template-hero-banner p-6 sm:p-7">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
          <FolderGit2 className="h-4 w-4" /> Project Studio
        </div>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-text-heading sm:text-[32px] sm:leading-tight">
          Practical Programming Projects
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm font-normal text-text-secondary sm:text-base">
          Choose a language track below to launch the full-screen project terminal with step-by-step
          instructions, code saving, and direct GitHub push.
        </p>
      </div>

      {TRACKS.map((track) => {
        const items = projects.filter((p) => p.language === track.language);
        if (items.length === 0) return null;

        return (
          <section key={track.language} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-text-heading">{track.title}</h2>
                <p className="mt-0.5 text-sm text-text-secondary">{track.subtitle}</p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase ${track.accentBg} ${track.badgeText} ${track.borderTint}`}
              >
                {track.language}
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((proj) => {
                const status = statusBySlug[proj.slug] || 'not_started';
                return (
                  <div
                    key={proj.slug}
                    className="template-card flex flex-col justify-between p-5 transition duration-200 hover:-translate-y-0.5 hover:border-border-strong"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${track.accentBg} ${track.badgeText} ${track.borderTint}`}
                        >
                          {proj.language}
                        </span>
                        <span className="rounded-md bg-bg-subtle px-2 py-0.5 text-[11px] font-medium capitalize text-text-secondary">
                          {proj.difficulty}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-text-heading">
                        {proj.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                        {proj.summary}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {proj.skills_required.slice(0, 3).map((sk) => (
                          <span
                            key={sk}
                            className="rounded-md border border-border-subtle bg-bg-subtle px-2 py-0.5 text-[11px] font-medium text-text-secondary"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-border-subtle pt-3.5">
                      <div className="flex items-center justify-between text-xs text-text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {proj.estimated_hours}h
                        </span>
                        {status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-[#3583C6]">
                            +{proj.xp_reward} XP
                          </span>
                        )}
                      </div>

                      <SpecularButton
                        variant="blue"
                        size="custom"
                        href={`/projects/${proj.slug}`}
                        className="w-full px-4 py-2 text-sm font-semibold"
                      >
                        Open Project Studio
                        <ArrowRight className="h-3.5 w-3.5" />
                      </SpecularButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
