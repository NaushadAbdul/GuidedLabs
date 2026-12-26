'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2, Play, Target } from 'lucide-react';
import type { DailyChallenge } from '@/data/achievements';
import { executeStudentCode } from '@/lib/execution/runner';

export function DailyChallengeCard({ challenge }: { challenge: DailyChallenge }) {
  const [code, setCode] = useState(challenge.starterCode);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleRunAndVerify = async () => {
    setRunning(true);
    setStatusMsg(null);
    const exec = await executeStudentCode({
      language: challenge.language,
      code,
    });
    setOutput(exec.stderr ? `Error:\n${exec.stderr}` : exec.stdout || '(no output)');

    if (exec.stderr) {
      setStatusMsg({ ok: false, text: 'Fix the error and try again.' });
      setRunning(false);
      return;
    }

    try {
      const res = await fetch('/api/daily-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stdout: exec.stdout, stderr: exec.stderr }),
      });
      const data = await res.json();
      if (data.passed) {
        setStatusMsg({
          ok: true,
          text: data.alreadyCompletedToday
            ? 'Passed! You already claimed today’s Asist Code of the Day XP.'
            : `Passed! +${data.xpAwarded} XP awarded to your account.`,
        });
      } else {
        setStatusMsg({
          ok: false,
          text: `Expected "${data.expected}", got "${data.actual}".`,
        });
      }
    } catch {
      setStatusMsg({ ok: false, text: 'Could not verify with server.' });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF7E6] text-[#9A6700] dark:bg-amber-500/15 dark:text-amber-300">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-text-primary">
              Asist Code of the Day: {challenge.title}
            </h3>
            <p className="text-xs text-text-muted">{challenge.dateKey}</p>
          </div>
        </div>
        <span className="rounded-md border border-[#C5CA84]/30 bg-[#FEF7E6] px-2.5 py-0.5 text-xs font-semibold text-[#9A6700] dark:bg-amber-500/15 dark:text-amber-300">
          +{challenge.xpReward} XP
        </span>
      </div>

      <p className="mt-3 text-sm text-text-secondary">{challenge.prompt}</p>

      <textarea
        aria-label="Asist Code of the Day editor"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={4}
        spellCheck={false}
        className="mt-3 w-full rounded-lg border border-white/10 bg-[#131C18] p-3 font-mono text-xs leading-5 text-[#E2E8F0] focus:border-[#1769AA] focus:outline-none"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleRunAndVerify}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#215382] disabled:opacity-60"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Running in Pyodide...' : 'Run & Claim XP'}
        </button>

        {output && (
          <span className="font-mono text-xs text-text-secondary">
            Output: <code className="font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">{output}</code>
          </span>
        )}
      </div>

      {statusMsg && (
        <div
          className={`mt-3 flex items-center gap-2 rounded-lg border p-2.5 text-xs ${
            statusMsg.ok
              ? 'border-[#2D6BA3]/30 bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-[#B42318]/30 bg-[#FEECEC] text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}
    </div>
  );
}
