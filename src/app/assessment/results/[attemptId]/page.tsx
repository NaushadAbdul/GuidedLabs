import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { ASSESSMENT_QUESTION_BANK } from '@/data/assessments';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import type { AssessmentTopicScore } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AssessmentResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (!user || !db) notFound();

  const snap = await db.collection('assessment_attempts').doc(attemptId).get();
  if (!snap.exists || snap.data()?.user_id !== user.uid) notFound();

  const attempt = snap.data()!;
  const scorePercent = Math.round(Number(attempt.overall_score));
  const isGood = scorePercent >= 60;
  const ratingLabel = isGood ? 'Good' : 'Bad — Needs Improvement';
  const ratingDetail =
    scorePercent >= 80
      ? 'Strong grasp of core programming fundamentals.'
      : isGood
        ? 'Solid foundation — keep practicing to sharpen weak topics.'
        : 'Foundations need work — start carefully from the basics and practice daily.';
  const topicScores = (attempt.topic_scores as AssessmentTopicScore[]) ?? [];
  const responses =
    (attempt.question_feedback as {
      question_id: string;
      topic: string;
      is_correct: boolean;
      submitted_answer: string;
      correct_answer: string;
      explanation: string;
    }[]) ?? [];
  const questionMap = new Map(ASSESSMENT_QUESTION_BANK.map((q) => [q.id, q]));

  return (
    <AcademyPageFrame>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-border-strong bg-bg-secondary p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                <Compass className="h-3.5 w-3.5" /> Skill Assessment Result
              </span>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <h1 className="font-display text-3xl font-bold text-text-primary">
                  Score: {scorePercent}%
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-bold ${
                    isGood
                      ? 'bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/20 dark:text-[#4ADE80]'
                      : 'bg-[#FEECEC] text-[#B42318] dark:bg-rose-500/20 dark:text-rose-300'
                  }`}
                >
                  {isGood ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  {ratingLabel}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-text-secondary">{ratingDetail}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#215382]"
              >
                <BookOpen className="h-4 w-4" /> Explore Courses
              </Link>
              <Link
                href="/assessment"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-4 py-2.5 text-xs font-semibold text-text-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retake Assessment
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#2D6BA3]/25 bg-[#DBE3E9] p-5 dark:border-emerald-500/25 dark:bg-emerald-500/5">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#2D6BA3] dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Strengths
            </h2>
            {attempt.strengths?.length ? (
              <ul className="mt-3 space-y-1.5 text-sm text-text-secondary">
                {attempt.strengths.map((s: string) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-text-muted">
                Start from foundational lessons to build up your core strengths.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#C5CA84]/30 bg-[#FEF7E6] p-5 dark:border-amber-500/25 dark:bg-amber-500/5">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#9A6700] dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" /> Topics Needing Focus
            </h2>
            {attempt.weaknesses?.length ? (
              <ul className="mt-3 space-y-1.5 text-sm text-text-secondary">
                {attempt.weaknesses.map((w: string) => (
                  <li key={w}>• {w}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-text-muted">
                Great balance! No major prerequisite gaps detected.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <h2 className="font-display text-lg font-semibold text-text-primary">Topic-Wise Proficiency</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {topicScores.map((ts) => (
              <div key={ts.topic} className="rounded-lg border border-border-subtle bg-bg-primary p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-text-primary">{ts.topic}</span>
                  <span className="font-mono text-text-muted">{ts.percentage}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg-subtle">
                  <div
                    className={`h-full rounded-full ${
                      ts.percentage >= 70
                        ? 'bg-[#2D6BA3]'
                        : ts.percentage >= 45
                          ? 'bg-[#245FA6]'
                          : 'bg-[#9A6700]'
                    }`}
                    style={{ width: `${ts.percentage}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] capitalize text-text-muted">
                  Evaluated level: {ts.level} ({ts.earned}/{ts.possible} pts)
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-text-primary">Answer Explanations</h2>
            <Link
              href="/paths"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6BA3] hover:underline dark:text-[#4ADE80]"
            >
              Go to My Learning <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {responses.map((resp) => {
              const q = questionMap.get(resp.question_id);
              return (
                <div
                  key={resp.question_id}
                  className="rounded-lg border border-border-subtle bg-bg-primary p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase text-[#2D6BA3] dark:text-[#4ADE80]">
                        {resp.topic}
                      </span>
                      <p className="mt-0.5 text-sm font-medium text-text-primary">
                        {q?.prompt ?? resp.question_id}
                      </p>
                    </div>
                    {resp.is_correct ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2D6BA3]" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-[#B42318]" />
                    )}
                  </div>
                  <p className="mt-2 text-xs text-text-secondary">
                    Your answer: <code>{resp.submitted_answer}</code> • Expected:{' '}
                    <code className="font-semibold text-[#2D6BA3] dark:text-emerald-300">{q?.correct_answer ?? resp.correct_answer}</code>
                  </p>
                  {(q?.explanation || resp.explanation) && (
                    <p className="mt-1.5 text-xs text-text-muted">
                      {q?.explanation ?? resp.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AcademyPageFrame>
  );
}
