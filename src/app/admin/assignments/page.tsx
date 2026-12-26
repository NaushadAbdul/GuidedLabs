'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Eye, Loader2, Plus, Trash2, X } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import type { AdminAssignment, AssignmentSubmissionRecord } from '@/types/database';

interface ExerciseSubRow {
  id: string;
  student_name: string;
  student_roll: string;
  course_slug: string;
  lesson_slug: string;
  language: string;
  source_code: string;
  stdout: string;
  stderr: string;
  passed: boolean;
  tests_passed: number;
  tests_total: number;
  created_at: string;
}

export default function AdminAssignmentsPage() {
  const [tab, setTab] = useState<'assignments' | 'submissions' | 'exercises'>('assignments');
  const [assignments, setAssignments] = useState<AdminAssignment[]>([]);
  const [assignSubs, setAssignSubs] = useState<AssignmentSubmissionRecord[]>([]);
  const [exerciseSubs, setExerciseSubs] = useState<ExerciseSubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [inspectSub, setInspectSub] = useState<AssignmentSubmissionRecord | null>(null);
  const [inspectExercise, setInspectExercise] = useState<ExerciseSubRow | null>(null);
  const [reviewForm, setReviewForm] = useState({ status: 'reviewed', score: 100, feedback: '' });

  const [form, setForm] = useState({
    title: '',
    course_slug: 'python-programming',
    description: '',
    language: 'python',
    starter_code: '# Write your solution here\n',
    due_date: '',
    xp_reward: 60,
    max_score: 100,
    published: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/assignments', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setAssignments(data.assignments ?? []);
        setAssignSubs(data.assignmentSubmissions ?? []);
        setExerciseSubs(data.exerciseSubmissions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        due_date: form.due_date || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || 'Failed to create assignment.' });
    } else {
      setFeedback({ ok: true, msg: `Published assignment "${form.title}".` });
      setCreateOpen(false);
      await loadData();
    }
  };

  const handleTogglePublish = async (a: AdminAssignment) => {
    const res = await fetch('/api/admin/assignments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'assignment', id: a.id, published: !a.published }),
    });
    if (res.ok) await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this assignment?')) return;
    const res = await fetch(`/api/admin/assignments?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) await loadData();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectSub) return;
    const res = await fetch('/api/admin/assignments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'review',
        submissionId: inspectSub.id,
        ...reviewForm,
      }),
    });
    if (res.ok) {
      setFeedback({ ok: true, msg: 'Submission graded and synced to student view!' });
      setInspectSub(null);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="template-hero-banner flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
            <ClipboardCheck className="h-4 w-4" /> Assignments &amp; Evaluation
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            Assignments &amp; Submissions
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Publish coding assignments and inspect live student assignment &amp; lesson submissions.
          </p>
        </div>

        <SpecularButton
          type="button"
          variant="blue"
          size="custom"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" /> New Assignment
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

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'assignments', label: `Assignments (${assignments.length})` },
          { id: 'submissions', label: `Assignment Submissions (${assignSubs.length})` },
          { id: 'exercises', label: `Lesson Exercise Runs (${exerciseSubs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'template-nav-active'
                : 'border border-border-subtle bg-bg-secondary text-text-secondary hover:bg-bg-elevated'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="template-card p-10 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#3583C6]" />
        </div>
      ) : tab === 'assignments' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.length === 0 ? (
            <div className="template-card col-span-2 p-8 text-center text-xs text-text-muted">
              No assignments created yet. Click &ldquo;New Assignment&rdquo; to publish one for students.
            </div>
          ) : (
            assignments.map((a) => (
              <div key={a.id} className="template-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-bg-elevated px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-text-heading">
                      {a.language}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        a.published ? 'bg-[#EAF4DF] text-[#4C7A2B]' : 'bg-[#FEF7E6] text-[#9A6700]'
                      }`}
                    >
                      {a.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <h2 className="mt-2.5 font-display text-lg font-bold text-text-heading">{a.title}</h2>
                  <p className="mt-1 text-xs text-text-secondary line-clamp-2">{a.description}</p>
                  <p className="mt-2 text-[11px] text-text-muted">
                    Max {a.max_score} pts • +{a.xp_reward} XP
                    {a.due_date ? ` • Due ${new Date(a.due_date).toLocaleDateString()}` : ''}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(a)}
                    className="rounded-full border border-border-subtle bg-bg-subtle px-3 py-1 text-xs font-semibold text-text-heading hover:bg-bg-elevated"
                  >
                    {a.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className="rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEC]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'submissions' ? (
        <div className="template-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-bg-subtle text-[11px] uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Assignment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {assignSubs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-text-muted">
                    No assignment submissions yet.
                  </td>
                </tr>
              ) : (
                assignSubs.map((s) => (
                  <tr key={s.id} className="hover:bg-bg-subtle/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-text-heading">{s.student_name}</p>
                      <p className="font-mono text-[11px] text-text-muted">{s.student_roll}</p>
                    </td>
                    <td className="px-4 py-3">{s.assignment_title || s.assignment_id}</td>
                    <td className="px-4 py-3 capitalize">{s.status.replace('_', ' ')}</td>
                    <td className="px-4 py-3 font-mono font-semibold">{s.score ?? '—'}</td>
                    <td className="px-4 py-3 text-text-muted">
                      {new Date(s.submitted_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectSub(s);
                          setReviewForm({
                            status: s.status === 'submitted' ? 'reviewed' : s.status,
                            score: s.score ?? 100,
                            feedback: s.feedback || '',
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-bg-elevated px-3 py-1 font-semibold text-text-heading"
                      >
                        <Eye className="h-3.5 w-3.5" /> Grade
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="template-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-bg-subtle text-[11px] uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Course / Lesson</th>
                <th className="px-4 py-3">Language</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {exerciseSubs.map((s) => (
                <tr key={s.id} className="hover:bg-bg-subtle/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-heading">{s.student_name}</p>
                    <p className="font-mono text-[11px] text-text-muted">{s.student_roll}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-text-primary">{s.lesson_slug}</p>
                    <p className="text-[11px] text-text-muted">{s.course_slug}</p>
                  </td>
                  <td className="px-4 py-3 font-mono uppercase">{s.language}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        s.passed ? 'bg-[#EAF4DF] text-[#4C7A2B]' : 'bg-[#FEECEC] text-[#B42318]'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" /> {s.tests_passed}/{s.tests_total}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {new Date(s.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setInspectExercise(s)}
                      className="inline-flex items-center gap-1 rounded-full bg-bg-elevated px-3 py-1 font-semibold text-text-heading"
                    >
                      <Eye className="h-3.5 w-3.5" /> Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Assignment Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253A]/45 p-4">
          <form onSubmit={handleCreate} className="template-card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="font-display text-lg font-bold text-text-heading">New Coding Assignment</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="h-5 w-5 text-text-muted" />
              </button>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Problem Statement *</label>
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
                <label className="text-xs font-semibold text-text-muted">Language</label>
                <select
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  <option value="python">Python</option>
                  <option value="javascript">JavaScript</option>
                  <option value="c">C</option>
                  <option value="cpp">C++</option>
                  <option value="java">Java</option>
                  <option value="sql">SQL</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Max Score</label>
                <input
                  type="number"
                  value={form.max_score}
                  onChange={(e) => setForm({ ...form, max_score: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">XP Reward</label>
                <input
                  type="number"
                  value={form.xp_reward}
                  onChange={(e) => setForm({ ...form, xp_reward: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Starter Code</label>
              <textarea
                rows={4}
                value={form.starter_code}
                onChange={(e) => setForm({ ...form, starter_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 font-mono text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-full border border-border-subtle px-4 py-2 text-xs">
                Cancel
              </button>
              <SpecularButton type="submit" variant="blue" size="custom" className="rounded-full px-5 py-2 text-xs font-semibold">
                Publish Assignment
              </SpecularButton>
            </div>
          </form>
        </div>
      )}

      {/* Grade Assignment Modal */}
      {inspectSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253A]/45 p-4">
          <form onSubmit={handleSubmitReview} className="template-card max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-text-heading">
                  {inspectSub.student_name} — {inspectSub.assignment_title}
                </h2>
                <p className="text-xs text-text-muted">{inspectSub.student_roll}</p>
              </div>
              <button type="button" onClick={() => setInspectSub(null)}>
                <X className="h-5 w-5 text-text-muted" />
              </button>
            </div>
            <pre className="max-h-60 overflow-auto rounded-xl bg-[#131C18] p-4 font-mono text-xs text-[#E2E8F0]">
              {inspectSub.source_code}
            </pre>
            {inspectSub.stdout && (
              <div className="rounded-xl border border-border-subtle bg-bg-primary p-3 font-mono text-xs">
                <strong>Output:</strong> {inspectSub.stdout}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Status</label>
                <select
                  value={reviewForm.status}
                  onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  <option value="reviewed">Reviewed &amp; Approved</option>
                  <option value="needs_revision">Needs Revision</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Score</label>
                <input
                  type="number"
                  min={0}
                  value={reviewForm.score}
                  onChange={(e) => setReviewForm({ ...reviewForm, score: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Faculty Feedback</label>
              <textarea
                rows={2}
                value={reviewForm.feedback}
                onChange={(e) => setReviewForm({ ...reviewForm, feedback: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setInspectSub(null)} className="rounded-full border border-border-subtle px-4 py-2 text-xs">
                Close
              </button>
              <SpecularButton type="submit" variant="blue" size="custom" className="rounded-full px-5 py-2 text-xs font-semibold">
                Save Grade &amp; Award XP
              </SpecularButton>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Exercise Submission Modal */}
      {inspectExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253A]/45 p-4">
          <div className="template-card max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-text-heading">
                  {inspectExercise.student_name} — {inspectExercise.lesson_slug}
                </h2>
                <p className="text-xs text-text-muted">
                  {inspectExercise.course_slug} • {inspectExercise.tests_passed}/{inspectExercise.tests_total} tests passed
                </p>
              </div>
              <button type="button" onClick={() => setInspectExercise(null)}>
                <X className="h-5 w-5 text-text-muted" />
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-xl bg-[#131C18] p-4 font-mono text-xs text-[#E2E8F0]">
              {inspectExercise.source_code}
            </pre>
            {(inspectExercise.stdout || inspectExercise.stderr) && (
              <pre className="rounded-xl border border-border-subtle bg-bg-primary p-3 font-mono text-xs">
                {inspectExercise.stderr ? `STDERR:\n${inspectExercise.stderr}` : `STDOUT:\n${inspectExercise.stdout}`}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
