'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import {
  BookOpen,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

interface AdminCourseRow {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  difficulty: string;
  status: string;
  estimated_hours: number;
  xp_reward: number;
  primary_language: string;
  moduleCount: number;
  lessonCount: number;
  source: string;
  enrolledStudents: number;
  completedStudents: number;
}

const CATEGORIES = [
  'Programming Fundamentals',
  'Web Development',
  'Databases & Developer Tools',
  'Data Science & Machine Learning',
  'Generative AI & AI Engineering',
  'Advanced & Career Tracks',
] as const;

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<AdminCourseRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    slug: '',
    title: '',
    subtitle: '',
    description: '',
    category: CATEGORIES[0] as string,
    difficulty: 'beginner',
    status: 'published',
    estimated_hours: 8,
    xp_reward: 300,
    primary_language: 'python',
  });

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/courses', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setCourses(data.courses ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleStatusChange = async (slug: string, status: string) => {
    setBusySlug(slug);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/courses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Failed to update course.' });
      } else {
        setFeedback({
          ok: true,
          msg: `Course "${slug}" status updated to "${status}". Live student catalog synced!`,
        });
        await loadCourses();
      }
    } finally {
      setBusySlug(null);
    }
  };

  const handleDelete = async (slug: string, title: string) => {
    if (!window.confirm(`Archive/remove "${title}" from the platform?`)) return;
    setBusySlug(slug);
    try {
      const res = await fetch(`/api/admin/courses?slug=${encodeURIComponent(slug)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFeedback({ ok: true, msg: `Archived course "${title}".` });
        await loadCourses();
      }
    } finally {
      setBusySlug(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusySlug('create');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Failed to create course.' });
      } else {
        setFeedback({
          ok: true,
          msg: `Course "${form.title}" created! Add lessons in Lessons & Learning Content.`,
        });
        setModalOpen(false);
        setForm({
          slug: '',
          title: '',
          subtitle: '',
          description: '',
          category: CATEGORIES[0],
          difficulty: 'beginner',
          status: 'published',
          estimated_hours: 8,
          xp_reward: 300,
          primary_language: 'python',
        });
        await loadCourses();
      }
    } finally {
      setBusySlug(null);
    }
  };

  const filtered = courses.filter((c) => {
    const matchesSearch =
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.slug.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="template-hero-banner flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
            <BookOpen className="h-4 w-4" /> Curriculum Catalog
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            Course Management
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Create, publish, or archive courses. Published courses immediately appear on the student catalog.
          </p>
        </div>

        <SpecularButton
          type="button"
          variant="blue"
          size="custom"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" /> Create Course
        </SpecularButton>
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

      <div className="template-card grid gap-3 p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter courses by title, slug, or track..."
            className="w-full rounded-full border border-border-subtle bg-bg-primary py-2 pl-9 pr-4 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-border-subtle bg-bg-primary px-3.5 py-2 text-xs sm:col-span-4"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="coming_soon">Coming Soon</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="template-card p-10 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#3583C6]" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((c) => (
            <div key={c.slug} className="template-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-bg-elevated px-2.5 py-0.5 text-[11px] font-semibold text-text-heading">
                    {c.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-border-subtle px-2 py-0.5 font-mono text-[10px] uppercase text-text-muted">
                      {c.primary_language}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        c.status === 'published'
                          ? 'bg-[#EAF4DF] text-[#4C7A2B]'
                          : c.status === 'draft'
                            ? 'bg-[#FEF7E6] text-[#9A6700]'
                            : 'bg-bg-elevated text-text-muted'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                </div>

                <h2 className="mt-3 font-display text-lg font-bold text-text-heading">{c.title}</h2>
                <p className="mt-1 text-xs text-text-secondary line-clamp-2">{c.subtitle || c.description}</p>

                <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-text-muted">
                  <span>{c.moduleCount} modules</span>
                  <span>•</span>
                  <span>{c.lessonCount} lessons</span>
                  <span>•</span>
                  <span>{c.enrolledStudents} active learners</span>
                  <span>•</span>
                  <span>{c.completedStudents} finished</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <div className="flex items-center gap-2">
                  <select
                    value={c.status}
                    disabled={busySlug === c.slug}
                    onChange={(e) => handleStatusChange(c.slug, e.target.value)}
                    className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="coming_soon">Coming Soon</option>
                    <option value="archived">Archived</option>
                  </select>
                  <Link
                    href={`/admin/lessons?course=${encodeURIComponent(c.slug)}`}
                    className="rounded-full border border-border-subtle bg-bg-subtle px-3 py-1.5 text-xs font-semibold text-text-heading hover:bg-bg-elevated"
                  >
                    Edit Lessons
                  </Link>
                </div>

                <div className="flex items-center gap-1.5">
                  {c.status === 'published' && (
                    <Link
                      href={`/courses/${c.slug}`}
                      target="_blank"
                      className="rounded-lg border border-border-subtle p-1.5 text-text-secondary hover:bg-bg-elevated"
                      title="Open live student page"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  <button
                    type="button"
                    disabled={busySlug === c.slug}
                    onClick={() => handleDelete(c.slug, c.title)}
                    className="rounded-lg border border-border-subtle p-1.5 text-[#B42318] hover:bg-[#FEECEC]"
                    title="Archive / Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253A]/45 p-4 backdrop-blur-[1px]">
          <form onSubmit={handleCreate} className="template-card max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="font-display text-lg font-bold text-text-heading">Create New Course</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-text-muted">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Course Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    const autoSlug = title
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '');
                    setForm((prev) => ({
                      ...prev,
                      title,
                      slug: prev.slug || autoSlug,
                    }));
                  }}
                  placeholder="e.g. Python Data Structures"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">URL Slug *</label>
                <input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
                  placeholder="python-data-structures"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted">Subtitle</label>
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Short summary for catalog card"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-text-muted">Description *</label>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-text-muted">Track / Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Language</label>
                <select
                  value={form.primary_language}
                  onChange={(e) => setForm({ ...form, primary_language: e.target.value })}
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
              <div>
                <label className="text-xs font-semibold text-text-muted">Initial Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft</option>
                  <option value="coming_soon">Coming Soon</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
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
                <label className="text-xs font-semibold text-text-muted">Est. Hours</label>
                <input
                  type="number"
                  min={1}
                  value={form.estimated_hours}
                  onChange={(e) => setForm({ ...form, estimated_hours: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">XP Reward</label>
                <input
                  type="number"
                  min={50}
                  value={form.xp_reward}
                  onChange={(e) => setForm({ ...form, xp_reward: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-border-subtle px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <SpecularButton
                type="submit"
                variant="blue"
                size="custom"
                disabled={busySlug === 'create'}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
              >
                {busySlug === 'create' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Course
              </SpecularButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
