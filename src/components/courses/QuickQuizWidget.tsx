'use client';

import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { getClientAuthHeaders } from '@/lib/firebase/client-headers';
import type { LessonQuizQuestion } from '@/types/database';

interface QuickQuizWidgetProps {
  courseSlug: string;
  lessonSlug: string;
  questions: LessonQuizQuestion[];
  initialBestScore?: number | null;
}

export function QuickQuizWidget({
  courseSlug,
  lessonSlug,
  questions,
  initialBestScore = null,
}: QuickQuizWidgetProps) {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(initialBestScore);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  if (!questions || questions.length === 0) return null;

  const answeredCount = questions.filter((q) => typeof selected[q.id] === 'number').length;
  const correctCount = questions.filter((q) => selected[q.id] === q.correctIndex).length;

  async function handleCheckQuiz() {
    setSubmitted(true);
    setSaveMessage(null);
    setSaving(true);

    try {
      const headers = await getClientAuthHeaders();
      const res = await fetch('/api/lessons/meta', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          courseSlug,
          lessonSlug,
          quizScore: correctCount,
          quizTotal: questions.length,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { quizScore?: number | null };
        if (typeof data.quizScore === 'number') {
          setBestScore(data.quizScore);
          setSaveMessage('Quiz score saved to your learning record.');
        }
      }
    } catch {
      // Quiz still shows instant local grading if offline/unauthenticated
    } finally {
      setSaving(false);
    }
  }

  function handleRetry() {
    setSelected({});
    setSubmitted(false);
    setSaveMessage(null);
  }

  return (
    <div className="rounded-xl border border-indigo-500/30 bg-bg-primary p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-indigo-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
            Quick Understanding Quiz ({questions.length} Questions)
          </h3>
        </div>
        {bestScore !== null && (
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
            Best Score: {bestScore}/{questions.length}
          </span>
        )}
      </div>

      <div className="mt-3 space-y-4">
        {questions.map((q, qIdx) => {
          const picked = selected[q.id];
          const isCorrect = picked === q.correctIndex;

          return (
            <div
              key={q.id}
              className="rounded-lg border border-border-subtle bg-bg-secondary p-3.5"
            >
              <p className="text-xs font-semibold text-text-primary">
                {qIdx + 1}. {q.prompt}
              </p>

              <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const showRight = submitted && optIdx === q.correctIndex;
                  const showWrong = submitted && isPicked && optIdx !== q.correctIndex;

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setSelected((prev) => ({
                          ...prev,
                          [q.id]: optIdx,
                        }))
                      }
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        showRight
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                          : showWrong
                          ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                          : isPicked
                          ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100'
                          : 'border-border-subtle bg-bg-primary text-text-secondary hover:border-indigo-400/50 hover:text-text-primary'
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-[10px] opacity-75">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`mt-2.5 flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                    isCorrect
                      ? 'bg-emerald-500/10 text-emerald-200'
                      : 'bg-amber-500/10 text-amber-200'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  )}
                  <p>{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {!submitted ? (
          <button
            type="button"
            disabled={answeredCount < questions.length || saving}
            onClick={handleCheckQuiz}
            className="btn-primary rounded-lg px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            {answeredCount < questions.length
              ? `Answer ${questions.length - answeredCount} more to grade`
              : 'Check Quiz Answers'}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-text-primary">
              Score: {correctCount} / {questions.length}
            </span>
            <button
              type="button"
              onClick={handleRetry}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake Quiz
            </button>
            {saveMessage && (
              <span className="text-[11px] text-emerald-300">{saveMessage}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
