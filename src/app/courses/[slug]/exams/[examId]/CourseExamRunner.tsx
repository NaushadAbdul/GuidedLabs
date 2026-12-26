'use client';

import React, { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ExamLockdownShell } from '@/app/courses/[slug]/exams/[examId]/ExamLockdownShell';
import type { ClientExamQuestion, GradedCourseExam } from '@/lib/exams/engine';

export function CourseExamRunner({
  courseSlug,
  courseTitle,
  examId,
  examTitle,
  isGrandTest,
  passingScore,
  questions,
  bestScore,
  alreadyPassed,
}: {
  courseSlug: string;
  courseTitle: string;
  examId: string;
  examTitle: string;
  isGrandTest: boolean;
  passingScore: number;
  questions: ClientExamQuestion[];
  bestScore: number | null;
  alreadyPassed: boolean;
}) {
  const [phase, setPhase] = useState<'briefing' | 'taking' | 'result'>('briefing');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [violations, setViolations] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GradedCourseExam | null>(null);

  const submittingRef = useRef(false);
  const violationsRef = useRef(0);

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).filter((k) => Boolean(answers[k])).length;

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/exams/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseSlug,
          examId,
          answers,
          violations: violationsRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit exam.');
        setSubmitting(false);
        submittingRef.current = false;
        return;
      }
      setResult(data as GradedCourseExam);
      setPhase('result');
      setSubmitting(false);
      submittingRef.current = false;
    } catch {
      setError('Network error submitting exam. Please try again.');
      setSubmitting(false);
      submittingRef.current = false;
    }
  }, [answers, courseSlug, examId]);

  const handleStart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setViolations(0);
    violationsRef.current = 0;
    setResult(null);
    setError(null);
    setPhase('taking');
  };

  if (phase === 'briefing') {
    return (
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <div>
          <Link
            href={`/courses/${courseSlug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {courseTitle}
          </Link>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-[#4ADE80]">
              {isGrandTest ? <Award className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                {isGrandTest ? 'Final Course Grand Test' : 'Module Completion Exam'}
              </span>
              <h1 className="font-display text-2xl font-bold text-text-primary">{examTitle}</h1>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
            <p className="text-[11px] text-text-muted">Questions</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-text-primary">
              {questions.length}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
            <p className="text-[11px] text-text-muted">Pass Score</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#2D6BA3] dark:text-[#4ADE80]">
              {passingScore}%
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
            <p className="text-[11px] text-text-muted">Best Score</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-text-primary">
              {bestScore !== null ? `${bestScore}%` : '—'}
            </p>
          </div>
        </div>

        {alreadyPassed && (
          <div className="flex items-center gap-2 rounded-lg border border-[#2D6BA3]/35 bg-[#DBE3E9] p-3 text-xs font-medium text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              You have already passed this {isGrandTest ? 'Grand Test' : 'module exam'} (Best:{' '}
              {bestScore}%). You may retake it anytime to improve your score.
            </span>
          </div>
        )}

        <div className="rounded-xl border border-[#C5CA84]/35 bg-[#FEF7E6] p-4 text-xs text-[#9A6700] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="flex items-center gap-1.5 font-semibold">
            <Lock className="h-4 w-4" /> Locked Exam Rules
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
            <li>Clicking Start immediately locks your screen into fullscreen mode.</li>
            <li>Tab switching, exiting fullscreen, copy/paste, and screenshot shortcuts are restricted.</li>
            <li>The screen only unlocks after you submit and finish the exam.</li>
            <li>Reaching <strong>3 violations</strong> automatically submits your exam.</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={handleStart}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#215382]"
        >
          <Lock className="h-4 w-4" />
          Start Locked {isGrandTest ? 'Grand Test' : 'Module Exam'}
        </button>
      </div>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div
          className={`rounded-2xl border p-6 sm:p-8 ${
            result.passed
              ? 'border-[#2D6BA3]/40 bg-[#DBE3E9] dark:border-emerald-500/35 dark:bg-emerald-500/10'
              : 'border-[#B42318]/35 bg-[#FEECEC] dark:border-rose-500/35 dark:bg-rose-500/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                  result.passed
                    ? 'bg-[#2D6BA3] text-white'
                    : 'bg-[#B42318] text-white'
                }`}
              >
                {result.passed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5" /> Not Passed
                  </>
                )}
              </span>
              <h1 className="mt-2 font-display text-3xl font-bold text-text-primary">
                Score: {result.scorePercent}% ({result.correctCount}/{result.totalCount})
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                {result.passed
                  ? isGrandTest
                    ? `Congratulations! You passed the ${courseTitle} Grand Test!`
                    : 'Module exam passed! The next stage in the course is now unlocked.'
                  : `You need at least ${result.passingScore}% to pass. Review the explanations below and retake when ready.`}
              </p>
              {violations > 0 && (
                <p className="mt-2 font-mono text-xs text-text-muted">
                  Recorded lockdown warnings: {violations}/3
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-2.5 text-xs font-semibold text-text-primary hover:bg-bg-elevated"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retake Exam
              </button>
              <Link
                href={`/courses/${courseSlug}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#215382]"
              >
                Back to Course <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <h2 className="font-display text-lg font-semibold text-text-primary">Answer Review</h2>
          <div className="mt-4 space-y-3">
            {result.feedback.map((item, idx) => (
              <div
                key={item.questionId}
                className="rounded-lg border border-border-subtle bg-bg-primary p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase text-text-muted">
                      Q{idx + 1} • {item.moduleTitle}
                    </span>
                    <p className="mt-0.5 text-sm font-medium text-text-primary">{item.prompt}</p>
                  </div>
                  {item.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2D6BA3]" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-[#B42318]" />
                  )}
                </div>
                <p className="mt-2 text-xs text-text-secondary">
                  Your answer:{' '}
                  <strong>{item.selectedLabel ?? 'Unanswered'}</strong>
                  {!item.isCorrect && (
                    <>
                      {' '}
                      • Correct:{' '}
                      <strong className="text-[#2D6BA3] dark:text-emerald-300">
                        {item.correctLabel}
                      </strong>
                    </>
                  )}
                </p>
                {item.explanation && (
                  <p className="mt-1.5 text-xs text-text-muted">{item.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ExamLockdownShell
      active={phase === 'taking' && !submitting}
      examTitle={examTitle}
      subtitle={`${courseTitle} • Fullscreen locked until submitted`}
      onAutoSubmit={() => void handleSubmit()}
      onViolationsChange={(count) => {
        violationsRef.current = count;
        setViolations(count);
      }}
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3.5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
              {currentQuestion.moduleTitle}
            </span>
            <p className="text-xs text-text-muted">
              Question {currentIdx + 1} of {questions.length}
            </p>
          </div>
          <span className="font-mono text-xs text-text-secondary">
            {answeredCount}/{questions.length} answered
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
          <div
            className="h-full rounded-full bg-[#2D6BA3] transition-all"
            style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
          />
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <span className="inline-block rounded-md bg-bg-elevated px-2 py-0.5 text-[11px] font-medium text-text-muted">
            {currentQuestion.lessonTitle}
          </span>
          <h2 className="mt-3 font-display text-lg font-semibold leading-snug text-text-primary">
            {currentQuestion.prompt}
          </h2>

          <div className="mt-4 space-y-2.5">
            {currentQuestion.options.map((opt) => {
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
                onClick={() => void handleSubmit()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E6236] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {submitting ? 'Grading Exam...' : 'Submit & Finish Exam'}
              </button>
            )}
          </div>
        </div>
      </div>
    </ExamLockdownShell>
  );
}
