'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Terminal,
  X,
} from 'lucide-react';
import { traceStudentCode, type TraceResponse } from '@/lib/execution/tracer';
import type { SupportedLanguage } from '@/types/database';

interface TerminalVisualizerPanelProps {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
  onHighlightLine?: (line: number | null) => void;
  onClose: () => void;
}

const SPEED_OPTIONS = [
  { label: '0.5x', ms: 1600 },
  { label: '1x', ms: 900 },
  { label: '2x', ms: 450 },
] as const;

export function TerminalVisualizerPanel({
  language,
  code,
  stdin = '',
  onHighlightLine,
  onClose,
}: TerminalVisualizerPanelProps) {
  const [trace, setTrace] = useState<TraceResponse | null>(null);
  const [tracedCode, setTracedCode] = useState<string>('');
  const [tracedLang, setTracedLang] = useState<SupportedLanguage>(language);
  const [tracedKey, setTracedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(900);

  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const initialRunDoneRef = useRef<boolean>(false);

  const currentKey = `${language}\n${code}`;
  const isStale = tracedKey !== null && tracedKey !== currentKey;

  const runTrace = useCallback(async () => {
    setPlaying(false);
    setLoading(true);
    const snapshotCode = code;
    const snapshotLang = language;
    const snapshotKey = `${snapshotLang}\n${snapshotCode}`;

    try {
      const response = await traceStudentCode({
        language: snapshotLang,
        code: snapshotCode,
        stdin,
      });
      setTrace(response);
      setTracedCode(snapshotCode);
      setTracedLang(snapshotLang);
      setTracedKey(snapshotKey);
      setStepIndex(0);
    } finally {
      setLoading(false);
    }
  }, [code, language, stdin]);

  // Automatically trace once when the Visualizer tab is opened with non-empty code
  useEffect(() => {
    if (initialRunDoneRef.current) return;
    initialRunDoneRef.current = true;
    void runTrace();
  }, [runTrace]);

  const steps = useMemo(() => trace?.steps ?? [], [trace]);
  const totalSteps = steps.length;
  const safeIndex = totalSteps > 0 ? Math.min(stepIndex, totalSteps - 1) : 0;
  const currentStep = totalSteps > 0 ? steps[safeIndex] : null;

  // Sync highlighted line to the parent Monaco editor
  useEffect(() => {
    if (!onHighlightLine) return;
    if (currentStep && !isStale && currentStep.line > 0) {
      onHighlightLine(currentStep.line);
    } else {
      onHighlightLine(null);
    }
  }, [currentStep, isStale, onHighlightLine]);

  // Clear editor line highlight when panel unmounts
  useEffect(() => {
    return () => {
      onHighlightLine?.(null);
    };
  }, [onHighlightLine]);

  // Keep active line scrolled into view inside the source trace pane
  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [safeIndex, currentStep?.line]);

  // Playback timer
  useEffect(() => {
    if (!playing || totalSteps === 0) return;
    if (safeIndex >= totalSteps - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, safeIndex, totalSteps, speedMs]);

  const sourceLines = useMemo(() => tracedCode.split('\n'), [tracedCode]);
  const progressPct = totalSteps > 1 ? Math.round(((safeIndex + 1) / totalSteps) * 100) : totalSteps === 1 ? 100 : 0;

  const hasArray = Boolean(currentStep?.highlightArray && currentStep.highlightArray.items.length > 0);
  const hasCallStack = Boolean(currentStep?.callStack && currentStep.callStack.length > 0);
  const hasMemory = Boolean(currentStep?.memory && currentStep.memory.length > 0);
  const hasError = Boolean(trace?.stderr);

  const errorHeading =
    trace?.errorKind === 'syntax'
      ? 'Syntax / Validation Error'
      : trace?.errorKind === 'unsupported'
        ? 'Visualization Limitation'
        : 'Runtime Error';

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5 text-[#E2E8F0]">
      {/* Controls Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0F1714] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void runTrace()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#123B2A] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#1A513A] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {trace ? 'Regenerate' : 'Start Visualization'}
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.max(0, i - 1));
            }}
            disabled={loading || totalSteps === 0 || safeIndex === 0}
            aria-label="Step backward"
            title="Step Backward"
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-[#E2E8F0] transition hover:bg-white/10 disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (safeIndex >= totalSteps - 1) setStepIndex(0);
              setPlaying((p) => !p);
            }}
            disabled={loading || totalSteps === 0}
            aria-label={playing ? 'Pause visualization' : 'Play visualization'}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#4ADE80] transition hover:bg-white/10 disabled:opacity-35"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
            }}
            disabled={loading || totalSteps === 0 || safeIndex >= totalSteps - 1}
            aria-label="Step forward"
            title="Step Forward"
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-[#E2E8F0] transition hover:bg-white/10 disabled:opacity-35"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex(0);
            }}
            disabled={loading || totalSteps === 0 || safeIndex === 0}
            aria-label="Restart visualization"
            title="Restart"
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-[#CBD5E1] transition hover:bg-white/10 disabled:opacity-35"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#131C18] p-0.5 text-[10px]">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSpeedMs(opt.ms)}
                className={`rounded px-1.5 py-0.5 font-mono transition ${
                  speedMs === opt.ms
                    ? 'bg-[#285640] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {totalSteps > 0 && (
            <span className="font-mono text-[11px] font-semibold text-[#4ADE80]">
              Step {safeIndex + 1} of {totalSteps}
            </span>
          )}

          {trace?.runner && (
            <span className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8] md:inline">
              {trace.runner}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              onHighlightLine?.(null);
              onClose();
            }}
            aria-label="Close visualization"
            title="Close Visualization"
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-[#CBD5E1] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {totalSteps > 0 && (
        <div className="h-1 w-full shrink-0 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-[#4ADE80] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Stale trace warning */}
      {isStale && (
        <div
          role="status"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            Trace outdated — editor code or language changed after this snapshot was generated.
          </span>
          <button
            type="button"
            onClick={() => void runTrace()}
            className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-100 hover:bg-amber-500/30"
          >
            Regenerate Trace
          </button>
        </div>
      )}

      {/* Limitation / truncation notice */}
      {trace?.notice && !hasError && (
        <div className="shrink-0 rounded-lg border border-white/10 bg-[#0F1714] px-3 py-1.5 text-[11px] text-[#94A3B8]">
          {trace.notice}
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#0F1714] p-6 text-center text-xs text-[#94A3B8]">
          <Loader2 className="h-5 w-5 animate-spin text-[#4ADE80]" />
          <p>
            {language === 'python'
              ? 'Running Python sys.settrace inside Pyodide WebAssembly Worker...'
              : 'Generating execution trace from your live editor code...'}
          </p>
        </div>
      ) : !trace ? (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-white/10 bg-[#0F1714] p-6 text-xs text-[#94A3B8]">
          Click <strong className="mx-1 text-[#4ADE80]">Start Visualization</strong> to trace your
          program step by step.
        </div>
      ) : totalSteps === 0 && hasError ? (
        <div className="flex-1 overflow-auto rounded-lg border border-amber-500/30 bg-[#1B1812] p-4">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorHeading}</span>
          </div>
          <pre className="whitespace-pre-wrap font-mono text-xs leading-6 text-[#FDE68A]">
            {trace.stderr}
          </pre>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* LEFT: Synchronized Source Code */}
          <div className="flex min-h-[160px] flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0F1714] lg:col-span-5 lg:min-h-0">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              <span>Source Trace ({tracedLang.toUpperCase()})</span>
              {currentStep && currentStep.line > 0 && (
                <span className="font-mono text-[#4ADE80]">Line {currentStep.line}</span>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-auto py-1.5 font-mono text-[11px] leading-5">
              {sourceLines.map((lineText, idx) => {
                const lineNum = idx + 1;
                const isActive = currentStep?.line === lineNum;
                return (
                  <div
                    key={lineNum}
                    ref={isActive ? activeLineRef : undefined}
                    className={`flex items-start gap-2 px-2.5 py-0.5 transition-colors ${
                      isActive
                        ? 'border-l-2 border-[#4ADE80] bg-[#1E3B2E] text-white'
                        : 'border-l-2 border-transparent text-[#94A3B8]'
                    }`}
                  >
                    <span className="w-6 shrink-0 select-none text-right text-[10px] opacity-60">
                      {lineNum}
                    </span>
                    <span className="w-3 shrink-0 select-none text-[#4ADE80]">
                      {isActive ? '▸' : ''}
                    </span>
                    <code className="whitespace-pre">{lineText || ' '}</code>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Explanation, Live Variables, Data Structures & Output */}
          <div className="flex min-h-0 flex-col gap-2.5 overflow-auto pr-0.5 lg:col-span-7">
            {/* Step Explanation */}
            {currentStep && (
              <div className="shrink-0 rounded-lg border border-white/10 bg-[#0F1714] px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#4ADE80]">
                    {currentStep.label}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
                      currentStep.status === 'error'
                        ? 'bg-rose-500/20 text-rose-300'
                        : currentStep.status === 'completed'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-[#CBD5E1]'
                    }`}
                  >
                    {currentStep.status ?? 'running'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#CBD5E1]">{currentStep.explanation}</p>
              </div>
            )}

            {/* Live Variable Inspector */}
            <div className="shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0F1714]">
              <div className="border-b border-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Live Variable Inspector
              </div>
              {currentStep && currentStep.variables.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-white/10 text-[#94A3B8]">
                        <th className="px-3 py-1 font-medium">Variable</th>
                        <th className="px-3 py-1 font-medium">Current value</th>
                        <th className="px-3 py-1 font-medium">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentStep.variables.map((v) => (
                        <tr
                          key={v.name}
                          className={`border-b border-white/5 last:border-b-0 ${
                            v.changed ? 'bg-[#193327]' : ''
                          }`}
                        >
                          <td className="px-3 py-1 text-[#7DD3FC]">{v.name}</td>
                          <td className="px-3 py-1 text-[#E2E8F0]">
                            {v.changed && v.previousValue !== undefined ? (
                              <span>
                                <span className="text-[#94A3B8] line-through">
                                  {v.previousValue}
                                </span>
                                <span className="mx-1 text-[#4ADE80]">→</span>
                                <span className="font-semibold text-[#4ADE80]">{v.value}</span>
                              </span>
                            ) : (
                              <span>{v.value}</span>
                            )}
                          </td>
                          <td className="px-3 py-1 text-[#94A3B8]">{v.type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="px-3 py-2 text-[11px] text-[#94A3B8]">
                  No variables in scope at this step yet.
                </p>
              )}
            </div>

            {/* Conditional Array / List Visualization */}
            {hasArray && currentStep?.highlightArray && (
              <div className="shrink-0 rounded-lg border border-white/10 bg-[#0F1714] p-2.5">
                <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  <span>Array / List: {currentStep.highlightArray.name}</span>
                  {currentStep.highlightArray.activeIndex !== undefined && (
                    <span className="font-mono text-[#4ADE80]">
                      index [{currentStep.highlightArray.activeIndex}]
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {currentStep.highlightArray.items.map((item, idx) => {
                    const active = currentStep.highlightArray?.activeIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={`flex min-w-[44px] flex-col items-center rounded-md border px-2 py-1 font-mono text-xs transition ${
                          active
                            ? 'border-[#4ADE80] bg-[#1E3B2E] text-white'
                            : 'border-white/15 bg-[#131C18] text-[#CBD5E1]'
                        }`}
                      >
                        <span className="font-semibold">{String(item)}</span>
                        <span className="text-[9px] text-[#94A3B8]">[{idx}]</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conditional Call Stack */}
            {hasCallStack && currentStep?.callStack && (
              <div className="shrink-0 rounded-lg border border-white/10 bg-[#0F1714] p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  <Layers className="h-3 w-3" />
                  <span>Call Stack</span>
                </div>
                <div className="flex flex-col gap-1">
                  {[...currentStep.callStack].reverse().map((frame, idx) => (
                    <div
                      key={`${frame.fnName}-${idx}`}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1 font-mono text-[11px] ${
                        frame.active
                          ? 'border-[#4ADE80]/60 bg-[#1A3328] text-white'
                          : 'border-white/10 bg-[#131C18] text-[#CBD5E1]'
                      }`}
                    >
                      <span>
                        {frame.fnName}({frame.args})
                      </span>
                      {frame.returnValue !== undefined && (
                        <span className="text-[10px] text-[#4ADE80]">
                          returns {frame.returnValue}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Conditional Conceptual Memory (C pointers) */}
            {hasMemory && currentStep?.memory && (
              <div className="shrink-0 rounded-lg border border-white/10 bg-[#0F1714] p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  <span>Conceptual Memory View</span>
                  <span className="text-[9px] font-normal normal-case text-amber-300">
                    Illustrative addresses only (not physical RAM)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentStep.memory.map((cell) => (
                    <div
                      key={`${cell.address}-${cell.label}`}
                      className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] ${
                        cell.highlight
                          ? 'border-[#4ADE80] bg-[#1E3B2E] text-white'
                          : 'border-white/15 bg-[#131C18] text-[#CBD5E1]'
                      }`}
                    >
                      <div className="text-[9px] text-[#94A3B8]">{cell.address}</div>
                      <div className="font-semibold text-[#7DD3FC]">{cell.label}</div>
                      <div className="text-[#E2E8F0]">{cell.value}</div>
                      {cell.pointsTo && (
                        <div className="text-[9px] text-[#4ADE80]">→ {cell.pointsTo}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Separate Program Output / Error Panel */}
            <div className="shrink-0 rounded-lg border border-white/10 bg-[#0F1714] p-2.5">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                <Terminal className="h-3 w-3 text-[#4ADE80]" />
                <span>Program Output</span>
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-[#4ADE80]">
                {currentStep?.output ? currentStep.output : '(No output printed yet at this step)'}
              </pre>
              {hasError && (
                <div className="mt-2 rounded border border-rose-500/35 bg-[#1F1215] px-2.5 py-1.5">
                  <div className="text-[10px] font-semibold text-rose-300">{errorHeading}</div>
                  <pre className="mt-0.5 whitespace-pre-wrap font-mono text-[11px] text-[#FCA5A5]">
                    {trace.stderr}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
