'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Loader2, Lock } from 'lucide-react';
import { ExamLockdownShell } from '@/app/courses/[slug]/exams/[examId]/ExamLockdownShell';
import { CAREER_GOALS, EXPERIENCE_LEVELS } from '@/lib/constants/academy';
import type { AssessmentQuestion } from '@/types/database';

const LEARNING_GOAL_OPTIONS = [
  'Build strong programming fundamentals',
  'Prepare for software internships & placements',
  'Build full-stack web applications',
  'Explore Data Science & Machine Learning',
  'Build AI Agents & Generative AI apps',
  'Crack DSA & coding contests',
];

export function AssessmentRunner({
  questions,
  initialExperience = 'beginner',
  initialCareerGoal = 'software-development',
}: {
  questions: AssessmentQuestion[];
  initialExperience?: 'none' | 'beginner' | 'intermediate' | 'advanced';
  initialCareerGoal?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<'onboarding' | 'quiz'>('onboarding');
  const [experienceLevel, setExperienceLevel] = useState<
    'none' | 'beginner' | 'intermediate' | 'advanced'
  >(initialExperience);
  const [careerGoal, setCareerGoal] = useState(initialCareerGoal);
  const [learningGoals, setLearningGoals] = useState<string[]>([
    'Build strong programming fundamentals',
  ]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleGoal = (goal: string) => {
    setLearningGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal].slice(0, 4)
    );
  };

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.values(answers).filter((v) => v.trim().length > 0).length;
  const submittingRef = useRef(false);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/assessment/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experienceLevel,
          careerGoal,
          learningGoals,
          questionIds: questions.map((q) => q.id),
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit assessment.');
        setSubmitting(false);
        submittingRef.current = false;
        return;
      }
      router.push(`/assessment/results/${data.attemptId}`);
      router.refresh();
    } catch {
      setError('Network error submitting assessment.');
      setSubmitting(false);
      submittingRef.current = false;
    }
  }, [answers, careerGoal, experienceLevel, learningGoals, questions, router]);

  if (step === 'onboarding') {
    return (
      <div className="mx-auto max-w-3xl space-y-6 rounded-xl border border-border-subtle bg-bg-secondary p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">Initial Skill Assessment</h1>
            <p className="text-sm text-text-secondary">
              Tell us your starting point and goals so we can tailor your Amrita Sai roadmap.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            1. Current Programming Experience
          </h2>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            {EXPERIENCE_LEVELS.map((lvl) => (
              <button
                key={lvl.value}
                type="button"
                onClick={() => setExperienceLevel(lvl.value)}
                className={`rounded-xl border p-4 text-left transition ${
                  experienceLevel === lvl.value
                    ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-text-primary'
                    : 'border-border-subtle bg-bg-primary hover:border-[#2D6BA3]/40'
                }`}
              >
                <p className="text-sm font-semibold">{lvl.label}</p>
                <p className="mt-1 text-xs text-text-muted">{lvl.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            2. Primary Career Interest
          </h2>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {CAREER_GOALS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => setCareerGoal(g.value)}
                className={`rounded-lg border px-4 py-3 text-left text-sm font-medium transition ${
                  careerGoal === g.value
                    ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border-border-subtle bg-bg-primary text-text-secondary hover:border-[#2D6BA3]/40'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            3. Preferred Learning Goals (Select up to 4)
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {LEARNING_GOAL_OPTIONS.map((goal) => {
              const selected = learningGoals.includes(goal);
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => toggleGoal(goal)}
                  className={`rounded-md border px-3.5 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : 'border-border-subtle bg-bg-primary text-text-secondary'
                  }`}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[#C5CA84]/35 bg-[#FEF7E6] p-3.5 text-xs text-[#9A6700] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="flex items-center gap-1.5 font-semibold">
            <Lock className="h-3.5 w-3.5" /> Locked Exam Mode
          </p>
          <p className="mt-1 leading-relaxed">
            When you start, your screen locks into fullscreen. Tab switching, copy/paste, and screenshot shortcuts are restricted. Reaching 3 violations automatically submits your exam.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle pt-4">
          <p className="text-xs text-text-muted">
            {questions.length} diagnostic items across 10 CS &amp; AI topics • Deterministic scoring
          </p>
          <button
            type="button"
            onClick={() => setStep('quiz')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#215382]"
          >
            Start Locked Assessment <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <ExamLockdownShell
      active={step === 'quiz' && !submitting}
      examTitle="Skill Assessment Exam"
      subtitle="Fullscreen locked • Only unlocks after submitting the assessment"
      onAutoSubmit={() => void handleSubmit()}
    >
      <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3.5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
            {currentQuestion.topic}
          </span>
          <p className="text-xs text-text-muted">
            Question {currentIdx + 1} of {questions.length} • Difficulty:{' '}
            <span className="capitalize">{currentQuestion.difficulty}</span>
          </p>
        </div>
        <span className="font-mono text-xs text-text-secondary">
          {answeredCount}/{questions.length} answered
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
        <div
          className="h-full rounded-full bg-[#2D6BA3] transition-all"
          style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
        />
      </div>

      <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
        <span className="inline-block rounded-md bg-bg-elevated px-2 py-0.5 font-mono text-[11px] uppercase text-text-muted">
          {currentQuestion.question_type.replace('_', ' ')}
        </span>
        <h2 className="mt-3 font-display text-lg font-semibold leading-snug text-text-primary">
          {currentQuestion.prompt}
        </h2>

        {currentQuestion.code_snippet && (
          <pre className="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-[#131C18] p-4 font-mono text-xs leading-6 text-[#E2E8F0]">
            <code>{currentQuestion.code_snippet}</code>
          </pre>
        )}

        {currentQuestion.question_type === 'short_coding' ? (
          <div className="mt-4">
            <label htmlFor="shortCodeInput" className="block text-xs font-medium text-text-muted">
              Type your single-line solution (leave blank or write &quot;unsure&quot; if you haven&apos;t learned this yet):
            </label>
            <input
              id="shortCodeInput"
              type="text"
              value={answers[currentQuestion.id] ?? ''}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
              }
              placeholder="Write your code or SQL expression..."
              className="mt-2 w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 font-mono text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {(currentQuestion.options ?? []).map((opt) => {
              const selected = answers[currentQuestion.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt.id }))
                  }
                  className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${
                    selected
                      ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-text-primary'
                      : 'border-border-subtle bg-bg-primary text-text-secondary hover:border-[#2D6BA3]/40'
                  }`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border-strong font-mono text-xs uppercase">
                    {opt.id}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-[#B42318]/30 bg-[#FEECEC] p-3 text-xs text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-secondary disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Previous
          </button>

          <div className="flex items-center gap-2.5">
            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#215382]"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E6236] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {submitting ? 'Scoring Assessment...' : 'Submit Assessment'}
              </button>
            )}
          </div>
        </div>
      </div>
      </div>
    </ExamLockdownShell>
  );
}
