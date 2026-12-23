'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Star,
  Terminal,
  XCircle,
} from 'lucide-react';
import { CodeEditor } from '@/components/coding/CodeEditor';
import type {
  PracticeDifficulty,
  PracticeProblem,
  PracticeStatus,
} from '@/data/practice-bank';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import { getClientAuthHeaders } from '@/lib/firebase/client-headers';

interface TestRunOutcome {
  id: string;
  label: string;
  input: string;
  expected: string;
  actual: string;
  stderr: string;
  passed: boolean;
}

const DIFF_STYLE: Record<PracticeDifficulty, string> = {
  easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  hard: 'bg-rose-50 text-rose-700 border-rose-200',
};

function normalizeOut(str: string): string {
  return str.replace(/\r\n/g, '\n').trim();
}

export function PracticeWorkspaceClient({
  problem,
  prevProblem,
  nextProblem,
  initialCode,
  initialStatus,
  initialStarred,
  isAuthenticated,
}: {
  problem: PracticeProblem;
  prevProblem: { id: string; title: string } | null;
  nextProblem: { id: string; title: string } | null;
  initialCode?: string;
  initialStatus: PracticeStatus;
  initialStarred: boolean;
  isAuthenticated: boolean;
}) {
  const [code, setCode] = useState(initialCode || problem.starterCode);
  const [stdin, setStdin] = useState(problem.examples[0]?.input ?? '');
  const [status, setStatus] = useState<PracticeStatus>(initialStatus);
  const [starred, setStarred] = useState<boolean>(initialStarred);
  const [leftTab, setLeftTab] = useState<'description' | 'hints' | 'solution' | 'results'>(
    'description'
  );
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState<ExtendedExecutionResult | null>(null);
  const [testOutcomes, setTestOutcomes] = useState<TestRunOutcome[] | null>(null);
  const [consoleTab, setConsoleTab] = useState<'terminal' | 'stdin'>('terminal');
  const [consoleHeight, setConsoleHeight] = useState(240);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  const handleSplitterPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = consoleHeight;
    setIsDraggingSplit(true);
    const onMove = (ev: PointerEvent) => {
      const next = Math.min(520, Math.max(140, startH + (startY - ev.clientY)));
      setConsoleHeight(next);
    };
    const onUp = () => {
      setIsDraggingSplit(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const persistProgress = async (patch: {
    status?: PracticeStatus;
    starred?: boolean;
    code?: string;
  }) => {
    if (!isAuthenticated) return;
    const authHeaders = await getClientAuthHeaders();
    await fetch('/api/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ problemId: problem.id, ...patch }),
    }).catch(() => {});
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await executeStudentCode({
        language: problem.language,
        code,
        stdin,
      });
      setExecResult(res);
      if (status === 'not_started') {
        setStatus('attempted');
        void persistProgress({ status: 'attempted', code });
      }
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setLeftTab('results');
    const outcomes: TestRunOutcome[] = [];
    let lastExec: ExtendedExecutionResult | null = null;

    try {
      for (const tc of problem.testCases) {
        const res = await executeStudentCode({
          language: problem.language,
          code,
          stdin: tc.input,
        });
        lastExec = res;
        const actualNorm = normalizeOut(res.stdout);
        const expectedNorm = normalizeOut(tc.expectedOutput);
        const passed = res.success && actualNorm === expectedNorm;
        outcomes.push({
          id: tc.id,
          label: tc.label,
          input: tc.input,
          expected: tc.expectedOutput,
          actual: res.stdout,
          stderr: res.stderr,
          passed,
        });
      }
      setTestOutcomes(outcomes);
      if (lastExec) setExecResult(lastExec);

      const allPassed = outcomes.length > 0 && outcomes.every((o) => o.passed);
      const nextStatus: PracticeStatus = allPassed ? 'solved' : 'attempted';
      setStatus(nextStatus);
      await persistProgress({ status: nextStatus, code });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStar = () => {
    const next = !starred;
    setStarred(next);
    void persistProgress({ starred: next });
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F1F5FD] text-[#0D2558]">
      {/* Top Solver Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#D4E0F5] bg-white/95 px-4 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/practice"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4E0F5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2558] hover:bg-[#EEF3FD]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Practice Sheet
          </Link>
          <span className="hidden truncate text-xs font-medium text-[#64748B] md:inline">
            {problem.courseTitle} / {problem.topicTitle}
          </span>
          <span className="truncate font-display text-sm font-bold text-[#0D2558]">
            {problem.number}. {problem.title}
          </span>
          <span
            className={`hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase sm:inline-block ${DIFF_STYLE[problem.difficulty]}`}
          >
            {problem.difficulty}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleToggleStar}
            aria-label="Bookmark problem"
            className="rounded-lg border border-[#D4E0F5] bg-white p-1.5 hover:bg-[#EEF3FD]"
          >
            <Star
              className={`h-4 w-4 ${
                starred ? 'fill-amber-400 text-amber-500' : 'text-[#94A3B8]'
              }`}
            />
          </button>
          {prevProblem && (
            <Link
              href={`/practice/${prevProblem.id}`}
              className="rounded-lg border border-[#D4E0F5] bg-white p-1.5 text-[#0D2558] hover:bg-[#EEF3FD]"
              title={`Previous: ${prevProblem.title}`}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          {nextProblem && (
            <Link
              href={`/practice/${nextProblem.id}`}
              className="rounded-lg border border-[#D4E0F5] bg-white p-1.5 text-[#0D2558] hover:bg-[#EEF3FD]"
              title={`Next: ${nextProblem.title}`}
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </header>

      {/* Split-Screen Workspace: Question (Left) | Terminal & Code Editor (Right) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Question & Learning Tabs */}
        <section className="flex min-h-0 flex-col border-b border-[#D4E0F5] bg-white/95 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex shrink-0 items-center gap-1 border-b border-[#E2EAF7] bg-[#F6F9FF] px-3 pt-2">
            {(['description', 'hints', 'solution', 'results'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLeftTab(tab)}
                className={`rounded-t-lg border-b-2 px-3 py-2 text-xs font-bold capitalize transition ${
                  leftTab === tab
                    ? 'border-[#1D4ED8] bg-white text-[#0D2558]'
                    : 'border-transparent text-[#64748B] hover:text-[#0D2558]'
                }`}
              >
                {tab === 'results' ? 'Test Results' : tab}
              </button>
            ))}
            <div className="ml-auto pb-1.5 pr-1">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  status === 'solved'
                    ? 'bg-emerald-100 text-emerald-700'
                    : status === 'attempted'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {status.replace('_', ' ')}
              </span>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-5 text-sm leading-relaxed text-[#1A2D54]">
            {leftTab === 'description' && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#0D2558]">
                    {problem.number}. {problem.title}
                  </h1>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-[#3B4E70]">
                    {problem.prompt}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-bold">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    Error-Handling Focus
                  </div>
                  <p className="mt-1">{problem.errorHandlingFocus}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#DCE6F7] bg-[#F6F9FF] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Input Format
                    </p>
                    <p className="mt-1 text-xs text-[#3B4E70]">{problem.inputFormat}</p>
                  </div>
                  <div className="rounded-xl border border-[#DCE6F7] bg-[#F6F9FF] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Output Format
                    </p>
                    <p className="mt-1 text-xs text-[#3B4E70]">{problem.outputFormat}</p>
                  </div>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0D2558]">
                    Examples
                  </h2>
                  <div className="mt-2 space-y-3">
                    {problem.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#DCE6F7] bg-[#F8FAFF] p-3.5 font-mono text-xs"
                      >
                        <p className="font-sans text-[11px] font-bold text-[#64748B]">
                          Example {i + 1}
                        </p>
                        <p className="mt-1.5 text-[#0D2558]">
                          <strong>Input:</strong>
                        </p>
                        <pre className="mt-0.5 whitespace-pre-wrap rounded bg-white p-2 text-[#1A2D54]">
                          {ex.input}
                        </pre>
                        <p className="mt-2 text-[#0D2558]">
                          <strong>Expected Output:</strong>
                        </p>
                        <pre className="mt-0.5 whitespace-pre-wrap rounded bg-[#EBF7F0] p-2 text-[#0D4A35]">
                          {ex.output}
                        </pre>
                        <p className="mt-2 font-sans text-[11px] text-[#425475]">
                          {ex.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#0D2558]">
                    Constraints
                  </h2>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#425475]">
                    {problem.constraints.map((c, i) => (
                      <li key={i}>
                        <code>{c}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {leftTab === 'hints' && (
              <div className="space-y-3">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0D2558]">
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  Problem-Solving Hints
                </h2>
                {problem.hints.map((h, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#DCE6F7] bg-[#F6F9FF] p-3.5 text-sm text-[#1A2D54]"
                  >
                    <strong className="text-[#1D4ED8]">Hint {i + 1}:</strong> {h}
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'solution' && (
              <div className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#0D2558]">
                  Approach &amp; Verified Solution
                </h2>
                <p className="text-sm text-[#425475]">{problem.solutionExplanation}</p>
                <div className="overflow-hidden rounded-xl border border-[#24407A] bg-[#0D1F42]">
                  <div className="border-b border-white/10 bg-[#132957] px-3.5 py-2 font-mono text-[11px] uppercase text-[#E2E8F0]">
                    {problem.language}
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#E2E8F0]">
                    <code>{problem.solutionCode}</code>
                  </pre>
                </div>
              </div>
            )}

            {leftTab === 'results' && (
              <div className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#0D2558]">
                  Test Case Evaluation
                </h2>
                {!testOutcomes ? (
                  <p className="text-sm text-[#64748B]">
                    Click <strong>Submit &amp; Check</strong> on the right to evaluate your code against all test cases and compare against the expected output.
                  </p>
                ) : (
                  <>
                    <div
                      className={`rounded-xl border p-3 text-sm font-bold ${
                        testOutcomes.every((t) => t.passed)
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-rose-300 bg-rose-50 text-rose-800'
                      }`}
                    >
                      {testOutcomes.every((t) => t.passed)
                        ? `Accepted — All ${testOutcomes.length}/${testOutcomes.length} test cases passed!`
                        : `${testOutcomes.filter((t) => t.passed).length}/${testOutcomes.length} test cases passed — review output mismatch below.`}
                    </div>
                    {testOutcomes.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-[#DCE6F7] bg-[#F8FAFF] p-3 font-mono text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-sans font-bold text-[#0D2558]">{t.label}</span>
                          {t.passed ? (
                            <span className="inline-flex items-center gap-1 font-sans font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-sans font-bold text-rose-700">
                              <XCircle className="h-3.5 w-3.5" /> Failed
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-[#64748B]">Input:</p>
                        <pre className="whitespace-pre-wrap rounded bg-white p-1.5 text-[#0D2558]">
                          {t.input}
                        </pre>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <div>
                            <p className="text-[#64748B]">Expected Output:</p>
                            <pre className="whitespace-pre-wrap rounded bg-emerald-50 p-1.5 text-emerald-800">
                              {t.expected}
                            </pre>
                          </div>
                          <div>
                            <p className="text-[#64748B]">Your Output:</p>
                            <pre
                              className={`whitespace-pre-wrap rounded p-1.5 ${
                                t.passed ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                              }`}
                            >
                              {t.stderr ? `ERROR: ${t.stderr}` : t.actual || '(empty)'}
                            </pre>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Playground-Matched Editor + Resizable Slate-Blue Terminal */}
        <section className="flex min-h-0 flex-col bg-[#EBF1F6] p-2.5 lg:col-span-7">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#9FB4C2] bg-[#FAF9F7] shadow-sm">
            {/* Action Toolbar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#B8CAD6] bg-[#EFF4F7] px-3.5 py-2">
              <span className="rounded-t-md border border-b-0 border-[#B8CAD6] border-t-2 border-t-[#E8A09A] bg-[#FAF9F7] px-3 py-1 font-mono text-[11px] font-semibold uppercase text-[#243B4B]">
                ● {problem.language}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCode(problem.starterCode)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#9FB4C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#243B4B] transition hover:bg-[#E7EEF3]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B8B5] px-4 py-1.5 text-xs font-semibold text-[#2B1918] transition hover:bg-[#EAA4A0] disabled:opacity-50"
                >
                  {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  Run Code
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0D2558] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#163A84] disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  Submit &amp; Check
                </button>
              </div>
            </div>

            {/* Code Editor */}
            <div className="min-h-[200px] flex-1 bg-[#FAF9F7]">
              <CodeEditor
                language={problem.language}
                value={code}
                onChange={setCode}
                onRunShortcut={handleRun}
                height="100%"
                frameless
              />
            </div>

            {/* Draggable Horizontal Splitter */}
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize terminal height"
              onPointerDown={handleSplitterPointerDown}
              className="group flex h-2.5 shrink-0 cursor-row-resize touch-none items-center justify-center border-y border-[#5F7E93] bg-[#6B8AA0] transition-colors hover:bg-[#5E7D93]"
            >
              <span
                className={`h-1 w-12 rounded-full transition-colors ${
                  isDraggingSplit
                    ? 'bg-[#F2B8B5]'
                    : 'bg-white/45 group-hover:bg-[#F2B8B5]'
                }`}
              />
            </div>

            {/* Bottom Slate-Blue Terminal & Stdin Console */}
            <div
              style={{ height: `${consoleHeight}px` }}
              className="flex shrink-0 flex-col bg-[#7C9BAE] p-3 text-[#F4F8FB]"
            >
              <div className="flex shrink-0 items-center justify-between gap-2 pb-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setConsoleTab('terminal')}
                    className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                      consoleTab === 'terminal'
                        ? 'border-[#F2B8B5] bg-white/15 text-white'
                        : 'border-transparent text-[#E6F0F5]/85 hover:text-white'
                    }`}
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    Terminal
                  </button>
                  <button
                    type="button"
                    onClick={() => setConsoleTab('stdin')}
                    className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                      consoleTab === 'stdin'
                        ? 'border-[#F2B8B5] bg-white/15 text-white'
                        : 'border-transparent text-[#E6F0F5]/85 hover:text-white'
                    }`}
                  >
                    Input (stdin)
                  </button>
                </div>
                {execResult && (
                  <span className="font-mono text-[11px] text-[#E6F0F5]">
                    {execResult.durationMs}ms · {execResult.runner}
                  </span>
                )}
              </div>

              {consoleTab === 'stdin' ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <label className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#E6F0F5]">
                    Custom Program Input (stdin)
                  </label>
                  <textarea
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    placeholder="Enter custom input (one value per line)..."
                    className="min-h-0 flex-1 resize-none rounded-md border border-white/25 bg-[#536E81] px-2.5 py-2 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                  />
                </div>
              ) : (
                <div className="grid min-h-0 flex-1 gap-2.5 sm:grid-cols-12">
                  <div className="flex min-h-0 flex-col sm:col-span-5">
                    <label className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#E6F0F5]">
                      Input (stdin)
                    </label>
                    <textarea
                      value={stdin}
                      onChange={(e) => setStdin(e.target.value)}
                      placeholder="Enter custom input..."
                      className="min-h-0 flex-1 resize-none rounded-md border border-white/25 bg-[#536E81] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                    />
                  </div>

                  <div className="flex min-h-0 flex-col sm:col-span-7">
                    <span className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#E6F0F5]">
                      Output
                    </span>
                    <div className="min-h-0 flex-1 overflow-auto rounded-md border border-white/25 bg-[#536E81] p-2.5 font-mono text-xs text-white">
                      {!execResult ? (
                        <span className="text-[#DCEAF2]/80">
                          $ Click Run Code or Submit &amp; Check to test your solution.
                        </span>
                      ) : execResult.stderr ? (
                        <div className="space-y-2">
                          <span className="block whitespace-pre-wrap rounded bg-[#8F595C]/50 px-2 py-1.5 text-[#FFE6E4]">
                            {`Error:\n${execResult.stderr}`}
                          </span>
                          {execResult.friendlyHint && (
                            <div className="flex items-start gap-2 rounded-lg border border-[#E8EFC2]/50 bg-[#4E6950] px-3 py-2 font-sans text-xs text-[#F5F9EB]">
                              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8EFC2]" />
                              <span>{execResult.friendlyHint}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <pre className="whitespace-pre-wrap text-[#F4F8FB]">
                          {execResult.stdout || '(Finished with no output)'}
                        </pre>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
