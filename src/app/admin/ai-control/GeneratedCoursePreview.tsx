'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  HelpCircle,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import {
  COURSE_CATEGORIES,
  slugifyIdentifier,
  validateGeneratedCourse,
  type PlannedCourseBlueprint,
} from '@/lib/ai/course-generator-schemas';
import type { CourseModuleDefinition, LessonDefinition } from '@/types/database';

export interface PreviewCourseDraft {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: (typeof COURSE_CATEGORIES)[number];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  primary_language: PlannedCourseBlueprint['primary_language'];
  estimated_hours: number;
  xp_reward: number;
  prerequisites: string[];
  learning_objectives: string[];
  modules: CourseModuleDefinition[];
  lessons: LessonDefinition[];
}

export function GeneratedCoursePreview({
  draft,
  onChange,
  onRegenerateLesson,
  regeneratingLessonSlug,
  onSaveCourse,
  savingMode,
  savedResult,
}: {
  draft: PreviewCourseDraft;
  onChange: (next: PreviewCourseDraft) => void;
  onRegenerateLesson: (lessonSlug: string) => Promise<void>;
  regeneratingLessonSlug: string | null;
  onSaveCourse: (status: 'draft' | 'published') => Promise<void>;
  savingMode: 'draft' | 'published' | null;
  savedResult: { slug: string; status: 'draft' | 'published' } | null;
}) {
  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    () => new Set(draft.modules.slice(0, 2).map((m) => m.slug))
  );
  const [selectedLessonSlug, setSelectedLessonSlug] = useState<string>(
    draft.lessons[0]?.slug ?? ''
  );

  const validation = useMemo(
    () => validateGeneratedCourse({ modules: draft.modules, lessons: draft.lessons }),
    [draft.modules, draft.lessons]
  );

  const selectedLesson =
    draft.lessons.find((l) => l.slug === selectedLessonSlug) ?? draft.lessons[0] ?? null;

  const toggleModule = (modSlug: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(modSlug)) next.delete(modSlug);
      else next.add(modSlug);
      return next;
    });
  };

  const moveModule = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.modules.length) return;
    const copy = [...draft.modules];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const reordered = copy.map((m, i) => ({ ...m, sort_order: i + 1 }));
    onChange({ ...draft, modules: reordered });
  };

  const moveLesson = (lessonSlug: string, dir: -1 | 1) => {
    const idx = draft.lessons.findIndex((l) => l.slug === lessonSlug);
    if (idx === -1) return;
    const lesson = draft.lessons[idx];
    const moduleLessons = draft.lessons
      .filter((l) => l.module_slug === lesson.module_slug)
      .sort((a, b) => a.sort_order - b.sort_order);
    const modPos = moduleLessons.findIndex((l) => l.slug === lessonSlug);
    const swapPos = modPos + dir;
    if (swapPos < 0 || swapPos >= moduleLessons.length) return;

    const a = moduleLessons[modPos];
    const b = moduleLessons[swapPos];
    const updatedLessons = draft.lessons.map((l) => {
      if (l.slug === a.slug) return { ...l, sort_order: b.sort_order };
      if (l.slug === b.slug) return { ...l, sort_order: a.sort_order };
      return l;
    });
    updatedLessons.sort((x, y) => x.sort_order - y.sort_order);
    onChange({ ...draft, lessons: updatedLessons });
  };

  const deleteLesson = (lessonSlug: string) => {
    const nextLessons = draft.lessons
      .filter((l) => l.slug !== lessonSlug)
      .map((l, i) => ({ ...l, sort_order: i + 1 }));
    onChange({ ...draft, lessons: nextLessons });
    if (selectedLessonSlug === lessonSlug) {
      setSelectedLessonSlug(nextLessons[0]?.slug ?? '');
    }
  };

  const updateSelectedLesson = (updates: Partial<LessonDefinition>) => {
    if (!selectedLesson) return;
    const nextLessons = draft.lessons.map((l) =>
      l.slug === selectedLesson.slug ? { ...l, ...updates } : l
    );
    onChange({ ...draft, lessons: nextLessons });
  };

  return (
    <div className="space-y-6">
      {/* Header & Save Actions */}
      <div className="template-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F1FA] px-3 py-1 text-[11px] font-semibold text-[#1D5B9B] dark:bg-sky-950/60 dark:text-sky-300">
              <BookOpen className="h-3.5 w-3.5" /> Course Preview &amp; Review
            </span>
            <h2 className="mt-2 font-display text-xl font-bold text-text-heading">
              {draft.title}
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              {draft.modules.length} modules · {draft.lessons.length} lessons · Language:{' '}
              <span className="font-semibold uppercase text-text-heading">
                {draft.primary_language}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingMode !== null || !validation.valid}
              onClick={() => onSaveCourse('draft')}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-bg-secondary px-4 py-2 text-xs font-semibold text-text-heading transition hover:bg-bg-elevated disabled:opacity-50"
            >
              {savingMode === 'draft' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 text-[#3583C6]" />
              )}
              Save as Draft
            </button>

            <SpecularButton
              type="button"
              variant="blue"
              size="custom"
              disabled={savingMode !== null || !validation.valid}
              onClick={() => onSaveCourse('published')}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
            >
              {savingMode === 'published' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Publish Course
            </SpecularButton>
          </div>
        </div>

        {/* Editable Course Metadata */}
        <div className="mt-4 grid gap-3 border-t border-border-subtle pt-4 sm:grid-cols-3">
          <div>
            <label className="text-[11px] font-semibold text-text-muted">Course Title</label>
            <input
              value={draft.title}
              onChange={(e) => onChange({ ...draft, title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-text-muted">Course Slug</label>
            <input
              value={draft.slug}
              onChange={(e) =>
                onChange({ ...draft, slug: slugifyIdentifier(e.target.value, 'ai-course') })
              }
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 font-mono text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-text-muted">Category</label>
            <select
              value={draft.category}
              onChange={(e) =>
                onChange({
                  ...draft,
                  category: e.target.value as (typeof COURSE_CATEGORIES)[number],
                })
              }
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
            >
              {COURSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <label className="text-[11px] font-semibold text-text-muted">Course Description</label>
          <textarea
            rows={2}
            value={draft.description}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
            className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-2.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
          />
        </div>

        {/* Validation Banner */}
        {validation.issues.length > 0 && (
          <div
            className={`mt-4 rounded-xl border p-3 text-xs ${
              validation.valid
                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            <p className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" />
              {validation.valid
                ? `${validation.issues.length} Validation Warning(s)`
                : 'Fix Validation Errors Before Saving'}
            </p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px]">
              {validation.issues.slice(0, 6).map((issue, i) => (
                <li key={i}>{issue.message}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Saved Confirmation */}
        {savedResult && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE6C8] bg-[#F5F9EB] p-3.5 text-xs text-[#2C3A1D]">
            <span className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-[#4C7A2B]" />
              Saved &ldquo;{draft.title}&rdquo; as <strong>{savedResult.status.toUpperCase()}</strong> in
              Course Management!
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/courses"
                className="inline-flex items-center gap-1 rounded-full border border-[#4C7A2B]/30 bg-white px-3 py-1 font-semibold text-[#2C3A1D] hover:bg-[#EAF4DF]"
              >
                Course Management <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                href={`/admin/lessons?course=${encodeURIComponent(savedResult.slug)}`}
                className="inline-flex items-center gap-1 rounded-full border border-[#3583C6]/30 bg-white px-3 py-1 font-semibold text-[#1D5B9B] hover:bg-[#E8F1FA]"
              >
                Lesson Studio <ExternalLink className="h-3 w-3" />
              </Link>
              {savedResult.status === 'published' && (
                <Link
                  href={`/courses/${encodeURIComponent(savedResult.slug)}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[#4C7A2B] px-3 py-1 font-semibold text-white hover:brightness-110"
                >
                  Open Student Course <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Master-Detail Syllabus & Lesson Editor */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Expandable Modules & Lessons */}
        <div className="template-card p-4 lg:col-span-5">
          <h3 className="font-display text-sm font-bold text-text-heading">
            Modules &amp; Lessons Hierarchy
          </h3>
          <div className="mt-3 max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
            {draft.modules.map((mod, mIdx) => {
              const modLessons = draft.lessons
                .filter((l) => l.module_slug === mod.slug)
                .sort((a, b) => a.sort_order - b.sort_order);
              const isOpen = expandedModules.has(mod.slug);

              return (
                <div
                  key={mod.slug}
                  className="rounded-xl border border-border-subtle bg-bg-primary p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleModule(mod.slug)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#3583C6]" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-text-heading">{mod.title}</p>
                        <p className="text-[10px] text-text-muted">
                          {mod.level_tier || mod.difficulty || 'basic'} · {modLessons.length} lesson(s)
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={mIdx === 0}
                        onClick={() => moveModule(mIdx, -1)}
                        title="Move module up"
                        className="rounded p-1 text-text-muted hover:bg-bg-elevated disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={mIdx === draft.modules.length - 1}
                        onClick={() => moveModule(mIdx, 1)}
                        title="Move module down"
                        className="rounded p-1 text-text-muted hover:bg-bg-elevated disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-2 space-y-1.5 border-t border-border-subtle pt-2">
                      {modLessons.length === 0 ? (
                        <p className="px-2 py-1 text-[11px] text-text-muted">No lessons in module.</p>
                      ) : (
                        modLessons.map((lesson, lIdx) => {
                          const isSelected = selectedLesson?.slug === lesson.slug;
                          return (
                            <div
                              key={lesson.slug}
                              className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                                isSelected
                                  ? 'border-[#3583C6] bg-[#E8F1FA]/80 dark:bg-sky-950/30'
                                  : 'border-transparent bg-bg-secondary hover:border-border-subtle'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedLessonSlug(lesson.slug)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <p className="truncate font-semibold text-text-heading">
                                  {lesson.title}
                                </p>
                                <p className="text-[10px] text-text-muted">
                                  {lesson.difficulty}
                                  {lesson.source_pages?.length
                                    ? ` · Pages ${lesson.source_pages.join(', ')}`
                                    : ''}
                                </p>
                              </button>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={lIdx === 0}
                                  onClick={() => moveLesson(lesson.slug, -1)}
                                  title="Move lesson up"
                                  className="rounded p-1 text-text-muted hover:bg-bg-elevated disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={lIdx === modLessons.length - 1}
                                  onClick={() => moveLesson(lesson.slug, 1)}
                                  title="Move lesson down"
                                  className="rounded p-1 text-text-muted hover:bg-bg-elevated disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={regeneratingLessonSlug !== null}
                                  onClick={() => onRegenerateLesson(lesson.slug)}
                                  title="Regenerate this lesson"
                                  className="rounded p-1 text-[#3583C6] hover:bg-bg-elevated disabled:opacity-40"
                                >
                                  {regeneratingLessonSlug === lesson.slug ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <RefreshCw className="h-3 w-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteLesson(lesson.slug)}
                                  title="Delete lesson"
                                  className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Lesson Inspector & Inline Editor */}
        <div className="template-card p-5 lg:col-span-7">
          {!selectedLesson ? (
            <div className="py-16 text-center text-xs text-text-muted">
              Select a lesson from the left to preview and edit its explanation, code, and quizzes.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3583C6]">
                    Lesson Inspector
                  </span>
                  <h4 className="font-display text-base font-bold text-text-heading">
                    {selectedLesson.title}
                  </h4>
                  {selectedLesson.source_pages?.length ? (
                    <p className="text-[11px] text-text-muted">
                      Source PDF Pages: {selectedLesson.source_pages.join(', ')}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={regeneratingLessonSlug !== null}
                  onClick={() => onRegenerateLesson(selectedLesson.slug)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs font-semibold text-[#3583C6] hover:bg-bg-elevated disabled:opacity-50"
                >
                  {regeneratingLessonSlug === selectedLesson.slug ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Regenerate Lesson
                </button>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-text-muted">Lesson Title</label>
                <input
                  value={selectedLesson.title}
                  onChange={(e) => updateSelectedLesson({ title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-text-muted">
                  Short Introduction / Concept Summary
                </label>
                <input
                  value={selectedLesson.concept_summary}
                  onChange={(e) => updateSelectedLesson({ concept_summary: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                />
              </div>

              <div>
                <label className="flex items-center gap-1 text-[11px] font-semibold text-text-muted">
                  <FileText className="h-3 w-3" /> Lesson Content (Markdown)
                </label>
                <textarea
                  rows={7}
                  value={selectedLesson.content_markdown}
                  onChange={(e) => updateSelectedLesson({ content_markdown: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-2.5 font-mono text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-text-muted">
                    <Code2 className="h-3 w-3" /> Worked Example Code
                  </label>
                  <textarea
                    rows={5}
                    value={selectedLesson.example_code}
                    onChange={(e) => updateSelectedLesson({ example_code: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-2.5 font-mono text-[11px] text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-text-muted">
                    <Code2 className="h-3 w-3" /> Exercise Solution Code
                  </label>
                  <textarea
                    rows={5}
                    value={selectedLesson.exercise.solution_code}
                    onChange={(e) =>
                      updateSelectedLesson({
                        exercise: { ...selectedLesson.exercise, solution_code: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-2.5 font-mono text-[11px] text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                </div>
              </div>

              {/* Quiz Preview */}
              {(selectedLesson.pedagogy?.quick_quiz?.length ?? 0) > 0 && (
                <div className="rounded-xl border border-border-subtle bg-bg-primary p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-text-heading">
                    <HelpCircle className="h-3.5 w-3.5 text-[#3583C6]" /> Quiz Questions (
                    {selectedLesson.pedagogy!.quick_quiz.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {selectedLesson.pedagogy!.quick_quiz.map((q, qIdx) => (
                      <div key={q.id} className="rounded-lg bg-bg-secondary p-2.5 text-xs">
                        <p className="font-semibold text-text-heading">
                          {qIdx + 1}. {q.prompt}
                        </p>
                        <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                          Answer: {q.options[q.correctIndex] ?? '—'} — {q.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
