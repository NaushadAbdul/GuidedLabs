'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  Play,
  Search,
  Shuffle,
  Star,
  X,
} from 'lucide-react';
import type {
  PracticeCourseSheet,
  PracticeDifficulty,
  PracticeProblem,
  PracticeStatus,
} from '@/data/practice-types';
import { SpecularButton } from '@/components/ui/SpecularButton';
import { getClientAuthHeaders } from '@/lib/firebase/client-headers';

export interface PracticeEntryMap {
  [problemId: string]: {
    status: PracticeStatus;
    starred: boolean;
    updatedAt: string;
  };
}

const DIFFICULTY_STYLES: Record<PracticeDifficulty, string> = {
  easy: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  medium: 'text-amber-700 bg-amber-50 border-amber-200',
  hard: 'text-rose-700 bg-rose-50 border-rose-200',
};

const DIFFICULTY_LABEL: Record<PracticeDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export interface PracticeSheetViewProps {
  sheets: PracticeCourseSheet[];
  title: string;
  subtitle: string;
  problemHrefPrefix: string;
  signInNextPath: string;
  initialEntries: PracticeEntryMap;
  isAuthenticated: boolean;
}

export function PracticeSheetView({
  sheets,
  title,
  subtitle,
  problemHrefPrefix,
  signInNextPath,
  initialEntries,
  isAuthenticated,
}: PracticeSheetViewProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<PracticeEntryMap>(initialEntries);
  const [selectedCourse, setSelectedCourse] = useState<string>(
    sheets[0]?.courseSlug ?? 'python-programming'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<
    'all' | 'easy' | 'medium' | 'hard' | 'solved' | 'unsolved' | 'starred'
  >('all');
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(() => {
    const firstTopicId = sheets[0]?.topics[0]?.id;
    return firstTopicId ? new Set([firstTopicId]) : new Set();
  });
  const [solutionProblem, setSolutionProblem] = useState<PracticeProblem | null>(null);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.courseSlug === selectedCourse) ?? sheets[0],
    [sheets, selectedCourse]
  );

  const sheetProblems = useMemo(
    () => activeSheet.topics.flatMap((t) => t.problems),
    [activeSheet]
  );

  const stats = useMemo(() => {
    const total = sheetProblems.length;
    let solved = 0;
    let easyTotal = 0;
    let easySolved = 0;
    let medTotal = 0;
    let medSolved = 0;
    let hardTotal = 0;
    let hardSolved = 0;

    for (const p of sheetProblems) {
      const st = entries[p.id]?.status ?? 'not_started';
      if (st === 'solved') solved++;
      if (p.difficulty === 'easy') {
        easyTotal++;
        if (st === 'solved') easySolved++;
      } else if (p.difficulty === 'medium') {
        medTotal++;
        if (st === 'solved') medSolved++;
      } else {
        hardTotal++;
        if (st === 'solved') hardSolved++;
      }
    }

    const percent = total > 0 ? Math.round((solved / total) * 100) : 0;
    const nextUnsolved =
      sheetProblems.find((p) => (entries[p.id]?.status ?? 'not_started') !== 'solved') ??
      sheetProblems[0];

    const recentlyAttempted = sheetProblems
      .filter((p) => entries[p.id] && (entries[p.id].status !== 'not_started' || entries[p.id].starred))
      .sort((a, b) => (entries[b.id]?.updatedAt ?? '').localeCompare(entries[a.id]?.updatedAt ?? ''))
      .slice(0, 4);

    return {
      total,
      solved,
      unsolved: total - solved,
      percent,
      easyTotal,
      easySolved,
      medTotal,
      medSolved,
      hardTotal,
      hardSolved,
      nextUnsolved,
      recentlyAttempted,
    };
  }, [sheetProblems, entries]);

  const persistEntry = async (
    problemId: string,
    patch: { status?: PracticeStatus; starred?: boolean }
  ) => {
    const prev = entries[problemId] ?? {
      status: 'not_started' as const,
      starred: false,
      updatedAt: new Date().toISOString(),
    };
    const next = {
      status: patch.status ?? prev.status,
      starred: patch.starred ?? prev.starred,
      updatedAt: new Date().toISOString(),
    };
    setEntries((cur) => ({ ...cur, [problemId]: next }));

    if (!isAuthenticated) return;
    const authHeaders = await getClientAuthHeaders();
    fetch('/api/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ problemId, ...patch }),
    }).catch(() => {});
  };

  const handleSelectCourse = (slug: string) => {
    setSelectedCourse(slug);
    const nextSheet = sheets.find((s) => s.courseSlug === slug);
    if (nextSheet?.topics[0]) {
      setExpandedTopics(new Set([nextSheet.topics[0].id]));
    }
  };

  const toggleTopic = (topicId: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedTopics(new Set(activeSheet.topics.map((t) => t.id)));
  };

  const handleCollapseAll = () => {
    setExpandedTopics(new Set());
  };

  const handleRandomUnsolved = () => {
    const unsolved = sheetProblems.filter(
      (p) => (entries[p.id]?.status ?? 'not_started') !== 'solved'
    );
    const pool = unsolved.length > 0 ? unsolved : sheetProblems;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) router.push(`${problemHrefPrefix}/${pick.id}`);
  };

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSheet.topics.map((topic) => {
      const matching = topic.problems.filter((p) => {
        const entry = entries[p.id];
        const status = entry?.status ?? 'not_started';
        const starred = Boolean(entry?.starred);

        if (q && !p.title.toLowerCase().includes(q) && !topic.title.toLowerCase().includes(q)) {
          return false;
        }
        if (filterMode === 'easy') return p.difficulty === 'easy';
        if (filterMode === 'medium') return p.difficulty === 'medium';
        if (filterMode === 'hard') return p.difficulty === 'hard';
        if (filterMode === 'solved') return status === 'solved';
        if (filterMode === 'unsolved') return status !== 'solved';
        if (filterMode === 'starred') return starred;
        return true;
      });
      return { ...topic, matching };
    });
  }, [activeSheet, searchQuery, filterMode, entries]);

  return (
    <div className="space-y-6">
      {/* Course Sheet Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D2558] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#425475]">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {sheets.map((sheet) => {
            const active = sheet.courseSlug === activeSheet.courseSlug;
            return active ? (
              <SpecularButton
                key={sheet.courseSlug}
                variant="blue"
                size="custom"
                onClick={() => handleSelectCourse(sheet.courseSlug)}
                className="px-4 py-2 text-xs font-semibold sm:text-sm"
              >
                {sheet.courseTitle}
              </SpecularButton>
            ) : (
              <button
                key={sheet.courseSlug}
                type="button"
                onClick={() => handleSelectCourse(sheet.courseSlug)}
                className="rounded-full border border-[#D4E0F5] bg-white/85 px-4 py-2 text-xs font-semibold text-[#0D2558] transition hover:bg-white sm:text-sm"
              >
                {sheet.courseTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dashboard Overview Card */}
      <section className="template-card p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0D2558]">Dashboard</h2>
            <p className="mt-0.5 text-sm text-[#425475]">
              {stats.percent}% of the {activeSheet.courseTitle} sheet complete
            </p>
          </div>
          {!isAuthenticated && (
            <Link
              href={`/login?next=${encodeURIComponent(signInNextPath)}`}
              className="rounded-full border border-[#D4E0F5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#EEF3FD]"
            >
              Sign in to save progress
            </Link>
          )}
        </div>

        {/* Full-Width Sheet Progress Bar */}
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#DCE6F7]">
          <div
            className="template-progress-fill h-full rounded-full transition-all duration-300"
            style={{ width: `${stats.percent}%` }}
          />
        </div>

        {/* 6 Stat Cards Row */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#DCE6F7] bg-white/90 p-4">
            <p className="font-display text-2xl font-bold text-[#0D2558]">{stats.total}</p>
            <p className="text-xs font-medium text-[#64748B]">Total</p>
          </div>
          <div className="rounded-xl border border-[#DCE6F7] bg-white/90 p-4">
            <p className="font-display text-2xl font-bold text-[#0D2558]">{stats.solved}</p>
            <p className="text-xs font-medium text-[#64748B]">Solved</p>
          </div>
          <div className="rounded-xl border border-[#DCE6F7] bg-white/90 p-4">
            <p className="font-display text-2xl font-bold text-[#0D2558]">{stats.unsolved}</p>
            <p className="text-xs font-medium text-[#64748B]">Unsolved</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4">
            <p className="font-display text-2xl font-bold text-emerald-700">
              {stats.easySolved}/{stats.easyTotal}
            </p>
            <p className="text-xs font-medium text-emerald-800/80">Easy</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-4">
            <p className="font-display text-2xl font-bold text-amber-700">
              {stats.medSolved}/{stats.medTotal}
            </p>
            <p className="text-xs font-medium text-amber-800/80">Medium</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/75 p-4">
            <p className="font-display text-2xl font-bold text-rose-700">
              {stats.hardSolved}/{stats.hardTotal}
            </p>
            <p className="text-xs font-medium text-rose-800/80">Hard</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {stats.nextUnsolved && (
            <SpecularButton
              variant="blue"
              size="custom"
              href={`${problemHrefPrefix}/${stats.nextUnsolved.id}`}
              className="px-5 py-2.5 text-sm font-semibold"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Continue: {stats.nextUnsolved.title}
            </SpecularButton>
          )}
          <button
            type="button"
            onClick={handleRandomUnsolved}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4E0F5] bg-white px-4 py-2.5 text-sm font-semibold text-[#0D2558] transition hover:bg-[#EEF3FD]"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#1D4ED8]" />
            Random unsolved
          </button>
        </div>

        {/* Recently Attempted */}
        <div className="mt-6 border-t border-[#E2EAF7] pt-5">
          <h3 className="text-sm font-bold text-[#0D2558]">Recently attempted</h3>
          {stats.recentlyAttempted.length === 0 ? (
            <p className="mt-1.5 text-sm text-[#64748B]">
              Nothing yet. Open the sheet below and start a problem.
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {stats.recentlyAttempted.map((p) => (
                <Link
                  key={p.id}
                  href={`${problemHrefPrefix}/${p.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D4E0F5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D2558] hover:border-[#1D4ED8]"
                >
                  <span>{p.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      entries[p.id]?.status === 'solved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {entries[p.id]?.status === 'solved' ? 'Solved' : 'Attempted'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Topics Progress Summary */}
        <div className="mt-6 border-t border-[#E2EAF7] pt-5">
          <h3 className="text-sm font-bold text-[#0D2558]">Topics</h3>
          <div className="mt-3 space-y-2.5">
            {activeSheet.topics.map((topic) => {
              const solvedCount = topic.problems.filter(
                (p) => (entries[p.id]?.status ?? 'not_started') === 'solved'
              ).length;
              const pct = Math.round((solvedCount / topic.problems.length) * 100);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    setExpandedTopics((prev) => new Set(prev).add(topic.id));
                    document
                      .getElementById(`topic-${topic.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="flex w-full items-center gap-4 rounded-lg px-2 py-1.5 text-left transition hover:bg-[#EEF3FD]"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#1A2D54]">
                    {topic.title}
                  </span>
                  <span className="w-12 text-right font-mono text-xs font-semibold text-[#425475]">
                    {solvedCount}/{topic.problems.length}
                  </span>
                  <div className="hidden h-2 w-40 overflow-hidden rounded-full bg-[#DCE6F7] sm:block">
                    <div
                      className="template-progress-fill h-full rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sheet Controls + Expandable Topic Accordions + Problem Table */}
      <section className="template-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0D2558]">
              {activeSheet.courseTitle} {title} Sheet
            </h2>
            <p className="text-xs text-[#64748B]">{activeSheet.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExpandAll}
              className="rounded-lg border border-[#D4E0F5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2558] hover:bg-[#EEF3FD]"
            >
              Expand all
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              className="rounded-lg border border-[#D4E0F5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2558] hover:bg-[#EEF3FD]"
            >
              Collapse all
            </button>
          </div>
        </div>

        {/* Search & Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problems by name..."
              className="w-full rounded-lg border border-[#D4E0F5] bg-white py-2 pl-9 pr-3 text-sm text-[#0D2558] placeholder-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          {(['all', 'easy', 'medium', 'hard', 'solved', 'unsolved', 'starred'] as const).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  filterMode === mode
                    ? 'bg-[#0D2558] text-white'
                    : 'border border-[#D4E0F5] bg-white text-[#425475] hover:bg-[#EEF3FD]'
                }`}
              >
                {mode}
              </button>
            )
          )}
        </div>

        {/* Expandable Topic Accordions */}
        <div className="mt-5 space-y-3">
          {filteredTopics.map((topic) => {
            const isOpen = expandedTopics.has(topic.id) || searchQuery.trim().length > 0;
            const solvedCount = topic.problems.filter(
              (p) => (entries[p.id]?.status ?? 'not_started') === 'solved'
            ).length;
            const pct = Math.round((solvedCount / topic.problems.length) * 100);

            if (topic.matching.length === 0 && (searchQuery.trim() || filterMode !== 'all')) {
              return null;
            }

            return (
              <div
                key={topic.id}
                id={`topic-${topic.id}`}
                className="overflow-hidden rounded-xl border border-[#DCE6F7] bg-white/95"
              >
                <button
                  type="button"
                  onClick={() => toggleTopic(topic.id)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-[#F3F7FE]"
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#0D2558] sm:text-base">
                      {topic.order}. {topic.title}
                    </p>
                    <p className="hidden text-xs text-[#64748B] sm:block">{topic.description}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#425475]">
                    {solvedCount}/{topic.problems.length}
                  </span>
                  <div className="hidden h-2 w-28 overflow-hidden rounded-full bg-[#DCE6F7] sm:block">
                    <div
                      className="template-progress-fill h-full rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="overflow-x-auto border-t border-[#E2EAF7]">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="bg-[#F4F7FE] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th className="w-12 px-4 py-2.5">#</th>
                          <th className="px-4 py-2.5">Problem</th>
                          <th className="w-28 px-4 py-2.5">Difficulty</th>
                          <th className="w-24 px-4 py-2.5">Practice</th>
                          <th className="w-24 px-4 py-2.5">Solution</th>
                          <th className="w-40 px-4 py-2.5">Status</th>
                          <th className="w-14 px-4 py-2.5 text-center">Star</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2FA]">
                        {topic.matching.map((problem) => {
                          const entry = entries[problem.id];
                          const status = entry?.status ?? 'not_started';
                          const starred = Boolean(entry?.starred);

                          return (
                            <tr
                              key={problem.id}
                              className="transition hover:bg-[#F7FAFF]"
                            >
                              <td className="px-4 py-3 font-mono text-xs text-[#64748B]">
                                {problem.number}
                              </td>
                              <td className="px-4 py-3">
                                <Link
                                  href={`${problemHrefPrefix}/${problem.id}`}
                                  className="font-semibold text-[#0D2558] hover:text-[#1D4ED8]"
                                >
                                  {problem.title}
                                </Link>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${DIFFICULTY_STYLES[problem.difficulty]}`}
                                >
                                  {DIFFICULTY_LABEL[problem.difficulty]}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <Link
                                  href={`${problemHrefPrefix}/${problem.id}`}
                                  className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                                >
                                  <Code2 className="h-3.5 w-3.5" />
                                  Solve
                                </Link>
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setSolutionProblem(problem)}
                                  className="font-semibold text-[#1D4ED8] hover:underline"
                                >
                                  Solution
                                </button>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  aria-label={`Status for ${problem.title}`}
                                  value={status}
                                  onChange={(e) =>
                                    void persistEntry(problem.id, {
                                      status: e.target.value as PracticeStatus,
                                    })
                                  }
                                  className={`w-full rounded-lg border px-2.5 py-1 text-xs font-semibold focus:outline-none ${
                                    status === 'solved'
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                      : status === 'attempted'
                                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                                        : 'border-[#D4E0F5] bg-white text-[#425475]'
                                  }`}
                                >
                                  <option value="not_started">Not Started</option>
                                  <option value="attempted">Attempted</option>
                                  <option value="solved">Solved</option>
                                </select>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  aria-label={`Bookmark ${problem.title}`}
                                  onClick={() =>
                                    void persistEntry(problem.id, { starred: !starred })
                                  }
                                  className="rounded p-1 transition hover:bg-[#EEF3FD]"
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      starred
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'text-[#94A3B8]'
                                    }`}
                                  />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Solution Preview Modal */}
      {solutionProblem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2558]/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4E0F5] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                  {solutionProblem.topicTitle} · Solution
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#0D2558]">
                  {solutionProblem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSolutionProblem(null)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#EEF3FD]"
                aria-label="Close solution modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-[#425475]">{solutionProblem.solutionExplanation}</p>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#24407A] bg-[#0D1F42]">
              <div className="flex items-center justify-between border-b border-white/10 bg-[#132957] px-4 py-2 text-xs text-[#E2E8F0]">
                <span className="font-mono uppercase">{solutionProblem.language}</span>
                <span>Verified Solution</span>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#E2E8F0]">
                <code>{solutionProblem.solutionCode}</code>
              </pre>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSolutionProblem(null)}
                className="rounded-full border border-[#D4E0F5] px-4 py-2 text-xs font-semibold text-[#0D2558] hover:bg-[#EEF3FD]"
              >
                Close
              </button>
              <SpecularButton
                variant="blue"
                size="custom"
                href={`${problemHrefPrefix}/${solutionProblem.id}`}
                className="px-5 py-2 text-xs font-semibold"
              >
                Open in Solver →
              </SpecularButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
