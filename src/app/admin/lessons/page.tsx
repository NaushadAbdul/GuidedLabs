'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ExternalLink, FileCode2, Loader2, Plus, Trash2 } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import type { LessonDefinition } from '@/types/database';

interface CourseSummary {
  slug: string;
  title: string;
  primary_language: string;
  modules: { slug: string; title: string }[];
}

function AdminLessonsInner() {
  const searchParams = useSearchParams();
  const initialCourse = searchParams.get('course') || '';

  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [selectedCourse, setSelectedCourse] = useState(initialCourse);
  const [lessons, setLessons] = useState<LessonDefinition[]>([]);
  const [modules, setModules] = useState<{ slug: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [form, setForm] = useState({
    slug: '',
    title: '',
    moduleSlug: 'module-1',
    concept_summary: '',
    content_markdown: '',
    example_code: '',
    example_explanation: '',
    difficulty: 'beginner',
    estimated_minutes: 15,
    xp_reward: 50,
    exercise_title: '',
    exercise_prompt: '',
    exercise_language: 'python',
    starter_code: '',
    solution_code: '',
    expected_stdout: '',
    exercise_xp: 40,
  });

  useEffect(() => {
    fetch('/api/admin/courses', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const list: CourseSummary[] = data.courses ?? [];
        setCourses(list);
        if (!selectedCourse && list[0]) {
          setSelectedCourse(list[0].slug);
        }
      });
  }, [selectedCourse]);

  const loadLessons = useCallback(async () => {
    if (!selectedCourse) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/lessons?courseSlug=${encodeURIComponent(selectedCourse)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (res.ok && data.course) {
        setLessons(data.course.lessons ?? []);
        setModules(data.course.modules ?? []);
        setForm((prev) => ({
          ...prev,
          moduleSlug: data.course.modules?.[0]?.slug ?? 'module-1',
          exercise_language: data.course.primary_language || 'python',
        }));
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCourse]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseSlug: selectedCourse,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Failed to save lesson.' });
      } else {
        setFeedback({
          ok: true,
          msg: `Saved lesson "${form.title}". Students can now open it immediately!`,
        });
        await loadLessons();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEditExisting = (lesson: LessonDefinition) => {
    setForm({
      slug: lesson.slug,
      title: lesson.title,
      moduleSlug: lesson.module_slug,
      concept_summary: lesson.concept_summary,
      content_markdown: lesson.content_markdown,
      example_code: lesson.example_code,
      example_explanation: lesson.example_explanation,
      difficulty: lesson.difficulty,
      estimated_minutes: lesson.estimated_minutes,
      xp_reward: lesson.xp_reward,
      exercise_title: lesson.exercise.title,
      exercise_prompt: lesson.exercise.prompt_markdown,
      exercise_language: lesson.exercise.language,
      starter_code: lesson.exercise.starter_code,
      solution_code: lesson.exercise.solution_code,
      expected_stdout: lesson.exercise.test_cases[0]?.expected_output ?? '',
      exercise_xp: lesson.exercise.xp_reward,
    });
  };

  const handleDeleteLesson = async (lessonSlug: string) => {
    if (!window.confirm(`Remove lesson "${lessonSlug}"?`)) return;
    const res = await fetch(
      `/api/admin/lessons?courseSlug=${encodeURIComponent(selectedCourse)}&lessonSlug=${encodeURIComponent(lessonSlug)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setFeedback({ ok: true, msg: `Deleted lesson "${lessonSlug}".` });
      await loadLessons();
    }
  };

  return (
    <div className="space-y-6">
      <div className="template-hero-banner flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
            <FileCode2 className="h-4 w-4" /> Interactive Learning Studio
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            Lessons &amp; Learning Content
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Author lessons, code examples, starter code, and automated test expectations for any course.
          </p>
        </div>

        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="rounded-full border border-[#C6DAEB] bg-white px-4 py-2 text-xs font-semibold text-text-heading dark:border-border-subtle dark:bg-bg-secondary"
        >
          {courses.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-xs font-medium ${
            feedback.ok
              ? 'border-[#DCE6C8] bg-[#F5F9EB] text-[#2C3A1D]'
              : 'border-[#B42318]/30 bg-[#FEECEC] text-[#B42318]'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Existing Lessons List */}
        <div className="template-card space-y-3 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-text-heading">
              Course Lessons ({lessons.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  slug: '',
                  title: '',
                  concept_summary: '',
                  content_markdown: '',
                  example_code: '',
                  exercise_title: '',
                  exercise_prompt: '',
                  starter_code: '',
                  solution_code: '',
                  expected_stdout: '',
                }))
              }
              className="inline-flex items-center gap-1 rounded-full bg-bg-elevated px-3 py-1 text-[11px] font-semibold text-text-heading"
            >
              <Plus className="h-3 w-3" /> Blank Form
            </button>
          </div>

          {loading ? (
            <div className="py-8 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#3583C6]" />
            </div>
          ) : lessons.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">
              No lessons in this course yet. Use the editor on the right to add one.
            </p>
          ) : (
            <div className="max-h-[650px] space-y-2 overflow-y-auto pr-1">
              {lessons.map((l) => (
                <div
                  key={l.slug}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleEditExisting(l)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-semibold text-text-heading">
                      #{l.sort_order} {l.title}
                    </p>
                    <p className="truncate text-[11px] text-text-muted">
                      {l.module_slug} • +{l.xp_reward + l.exercise.xp_reward} XP
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={`/courses/${selectedCourse}/lessons/${l.slug}`}
                      target="_blank"
                      className="rounded-lg p-1.5 text-text-muted hover:bg-bg-elevated"
                      title="Open live lesson"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(l.slug)}
                      className="rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEC]"
                      title="Delete lesson"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lesson Authoring Form */}
        <form onSubmit={handleSaveLesson} className="template-card space-y-4 p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-text-heading">
            Create or Update Lesson
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-text-muted">Lesson Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  const autoSlug = title
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '');
                  setForm((p) => ({ ...p, title, slug: p.slug || autoSlug }));
                }}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Lesson Slug *</label>
              <input
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-text-muted">Module</label>
              <select
                value={form.moduleSlug}
                onChange={(e) => setForm({ ...form, moduleSlug: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              >
                {modules.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Lesson XP</label>
              <input
                type="number"
                min={10}
                value={form.xp_reward}
                onChange={(e) => setForm({ ...form, xp_reward: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-text-muted">Concept Summary *</label>
            <input
              required
              value={form.concept_summary}
              onChange={(e) => setForm({ ...form, concept_summary: e.target.value })}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-text-muted">Lesson Content (Markdown) *</label>
            <textarea
              required
              rows={4}
              value={form.content_markdown}
              onChange={(e) => setForm({ ...form, content_markdown: e.target.value })}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
            />
          </div>

          <div className="border-t border-border-subtle pt-4">
            <h3 className="font-display text-sm font-bold text-text-heading">Interactive Exercise</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-text-muted">Exercise Title *</label>
                <input
                  required
                  value={form.exercise_title}
                  onChange={(e) => setForm({ ...form, exercise_title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Language</label>
                <select
                  value={form.exercise_language}
                  onChange={(e) => setForm({ ...form, exercise_language: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  <option value="python">Python</option>
                  <option value="javascript">JavaScript</option>
                  <option value="c">C</option>
                  <option value="cpp">C++</option>
                  <option value="java">Java</option>
                  <option value="sql">SQL</option>
                  <option value="html">HTML</option>
                </select>
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-semibold text-text-muted">Exercise Prompt *</label>
              <textarea
                required
                rows={2}
                value={form.exercise_prompt}
                onChange={(e) => setForm({ ...form, exercise_prompt: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Starter Code</label>
                <textarea
                  rows={4}
                  value={form.starter_code}
                  onChange={(e) => setForm({ ...form, starter_code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Solution Code</label>
                <textarea
                  rows={4}
                  value={form.solution_code}
                  onChange={(e) => setForm({ ...form, solution_code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 font-mono text-xs"
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Expected Output (stdout contains)</label>
                <input
                  value={form.expected_stdout}
                  onChange={(e) => setForm({ ...form, expected_stdout: e.target.value })}
                  placeholder="e.g. Hello World"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Exercise XP</label>
                <input
                  type="number"
                  min={10}
                  value={form.exercise_xp}
                  onChange={(e) => setForm({ ...form, exercise_xp: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <SpecularButton
              type="submit"
              variant="blue"
              size="custom"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save &amp; Publish Lesson
            </SpecularButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminLessonsPage() {
  return (
    <Suspense fallback={<div className="template-card p-8 text-xs text-text-muted">Loading lessons...</div>}>
      <AdminLessonsInner />
    </Suspense>
  );
}
