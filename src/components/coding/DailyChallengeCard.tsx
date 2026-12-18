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
            ? 'Passed! You already claimed today’s Daily Mission XP.'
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
    <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold">
              Daily Coding Mission: {challenge.title}
            </h3>
            <p className="text-xs text-text-muted">{challenge.dateKey}</p>
          </div>
        </div>
        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
          +{challenge.xpReward} XP
        </span>
      </div>

      <p className="mt-3 text-sm text-text-secondary">{challenge.prompt}</p>

      <textarea
        aria-label="Daily coding mission editor"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={4}
        spellCheck={false}
        className="mt-3 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 font-mono text-xs leading-5 text-text-primary focus:border-brand-indigo focus:outline-none"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleRunAndVerify}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          {running ? 'Running in Pyodide...' : 'Run & Claim XP'}
        </button>

        {output && (
          <span className="font-mono text-xs text-text-secondary">
            Output: <code className="text-emerald-300">{output}</code>
          </span>
        )}
      </div>

      {statusMsg && (
        <div
          className={`mt-3 flex items-center gap-2 rounded-xl border p-2.5 text-xs ${
            statusMsg.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}
    </div>
  );
}
