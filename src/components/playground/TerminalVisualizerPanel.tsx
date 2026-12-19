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
    <div className="flex h-full min-h-0 flex-col gap-2.5 text-[#F4F8FB]">
      {/* Controls Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-white/25 bg-[#628094] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void runTrace()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B8B5] px-3 py-1 text-xs font-semibold text-[#2B1918] transition hover:bg-[#EAA4A0] disabled:opacity-50"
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
            className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-1 text-xs text-white transition hover:bg-white/20 disabled:opacity-35"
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
            className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/15 px-2.5 py-1 text-xs font-medium text-[#D6FFE1] transition hover:bg-white/25 disabled:opacity-35"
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
            className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-1 text-xs text-white transition hover:bg-white/20 disabled:opacity-35"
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
            className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-1 text-xs text-[#E9F2F7] transition hover:bg-white/20 disabled:opacity-35"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-white/20 bg-[#567387] p-0.5 text-[10px]">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSpeedMs(opt.ms)}
                className={`rounded px-1.5 py-0.5 font-mono transition ${
                  speedMs === opt.ms
                    ? 'bg-[#F2B8B5] font-semibold text-[#2B1918]'
                    : 'text-[#DFECF4] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {totalSteps > 0 && (
            <span className="font-mono text-[11px] font-semibold text-[#D6FFE1]">
              Step {safeIndex + 1} of {totalSteps}
            </span>
          )}

          {trace?.runner && (
            <span className="hidden rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#E9F2F7] md:inline">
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
            className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-1 text-[11px] text-white transition hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {totalSteps > 0 && (
        <div className="h-1 w-full shrink-0 overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full bg-[#F2B8B5] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Stale trace warning */}
      {isStale && (
        <div
          role="status"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F5D2A3]/60 bg-[#8A6D46]/80 px-3 py-1.5 text-[11px] text-[#FFF5E6]"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FFE2B8]" />
            Trace outdated — editor code or language changed after this snapshot was generated.
          </span>
          <button
            type="button"
            onClick={() => void runTrace()}
            className="rounded bg-white/20 px-2 py-0.5 font-semibold text-white hover:bg-white/30"
          >
            Regenerate Trace
          </button>
        </div>
      )}

      {/* Limitation / truncation notice */}
      {trace?.notice && !hasError && (
        <div className="shrink-0 rounded-lg border border-white/20 bg-[#628094] px-3 py-1.5 text-[11px] text-[#E9F2F7]">
          {trace.notice}
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-white/25 bg-[#628094] p-6 text-center text-xs text-[#E9F2F7]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F2B8B5]" />
          <p>
            {language === 'python'
              ? 'Running Python sys.settrace inside Pyodide WebAssembly Worker...'
              : 'Generating execution trace from your live editor code...'}
          </p>
        </div>
      ) : !trace ? (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-white/25 bg-[#628094] p-6 text-xs text-[#E9F2F7]">
          Click <strong className="mx-1 text-[#FFE0DD]">Start Visualization</strong> to trace your
          program step by step.
        </div>
      ) : totalSteps === 0 && hasError ? (
        <div className="flex-1 overflow-auto rounded-lg border border-[#F2B8B5]/60 bg-[#7A4E52] p-4">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#FFE0DD]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorHeading}</span>
          </div>
          <pre className="whitespace-pre-wrap font-mono text-xs leading-6 text-[#FFF0EE]">
            {trace.stderr}
          </pre>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* LEFT: Synchronized Source Code */}
          <div className="flex min-h-[160px] flex-col overflow-hidden rounded-lg border border-[#B2C5D2] bg-[#FAF9F7] text-[#1F2D3A] lg:col-span-5 lg:min-h-0">
            <div className="flex shrink-0 items-center justify-between border-b border-[#C6D5E0] bg-[#E3ECF2] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#3A5366]">
              <span>Source Trace ({tracedLang.toUpperCase()})</span>
              {currentStep && currentStep.line > 0 && (
                <span className="font-mono text-[#A84E48]">Line {currentStep.line}</span>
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
                        ? 'border-l-2 border-[#D9827C] bg-[#F9E3E1] font-medium text-[#1F2D3A]'
                        : 'border-l-2 border-transparent text-[#4B6172]'
                    }`}
                  >
                    <span className="w-6 shrink-0 select-none text-right text-[10px] opacity-60">
                      {lineNum}
                    </span>
                    <span className="w-3 shrink-0 select-none text-[#C96C66]">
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
              <div className="shrink-0 rounded-lg border border-white/25 bg-[#628094] px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#FFFFFF]">
                    {currentStep.label}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
                      currentStep.status === 'error'
                        ? 'bg-[#8C4E52] text-[#FFE0DD]'
                        : currentStep.status === 'completed'
                          ? 'bg-[#467A62] text-[#DCFFE6]'
                          : 'bg-white/15 text-[#F0F6FA]'
                    }`}
                  >
                    {currentStep.status ?? 'running'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#EDF4F8]">{currentStep.explanation}</p>
              </div>
            )}

            {/* Live Variable Inspector */}
            <div className="shrink-0 overflow-hidden rounded-lg border border-white/25 bg-[#628094]">
              <div className="border-b border-white/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#E3EFF6]">
                Live Variable Inspector
              </div>
              {currentStep && currentStep.variables.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-white/20 text-[#DCEAF2]">
                        <th className="px-3 py-1 font-medium">Variable</th>
                        <th className="px-3 py-1 font-medium">Current value</th>
                        <th className="px-3 py-1 font-medium">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentStep.variables.map((v) => (
                        <tr
                          key={v.name}
                          className={`border-b border-white/10 last:border-b-0 ${
                            v.changed ? 'bg-[#4B7566]' : ''
                          }`}
                        >
                          <td className="px-3 py-1 text-[#FFF3F2]">{v.name}</td>
                          <td className="px-3 py-1 text-white">
                            {v.changed && v.previousValue !== undefined ? (
                              <span>
                                <span className="text-[#D4E3EC] line-through">
                                  {v.previousValue}
                                </span>
                                <span className="mx-1 text-[#CFF5D8]">→</span>
                                <span className="font-semibold text-[#D6FFE1]">{v.value}</span>
                              </span>
                            ) : (
                              <span>{v.value}</span>
                            )}
                          </td>
                          <td className="px-3 py-1 text-[#DCEAF2]">{v.type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="px-3 py-2 text-[11px] text-[#E3EFF6]">
                  No variables in scope at this step yet.
                </p>
              )}
            </div>

            {/* Conditional Array / List Visualization */}
            {hasArray && currentStep?.highlightArray && (
              <div className="shrink-0 rounded-lg border border-white/25 bg-[#628094] p-2.5">
                <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#E3EFF6]">
                  <span>Array / List: {currentStep.highlightArray.name}</span>
                  {currentStep.highlightArray.activeIndex !== undefined && (
                    <span className="font-mono text-[#D6FFE1]">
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
                            ? 'border-[#F2B8B5] bg-[#466478] text-white'
                            : 'border-white/25 bg-[#587589] text-[#EDF4F8]'
                        }`}
                      >
                        <span className="font-semibold">{String(item)}</span>
                        <span className="text-[9px] text-[#D8E7F0]">[{idx}]</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conditional Call Stack */}
            {hasCallStack && currentStep?.callStack && (
              <div className="shrink-0 rounded-lg border border-white/25 bg-[#628094] p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#E3EFF6]">
                  <Layers className="h-3 w-3" />
                  <span>Call Stack</span>
                </div>
                <div className="flex flex-col gap-1">
                  {[...currentStep.callStack].reverse().map((frame, idx) => (
                    <div
                      key={`${frame.fnName}-${idx}`}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1 font-mono text-[11px] ${
                        frame.active
                          ? 'border-[#F2B8B5] bg-[#466478] text-white'
                          : 'border-white/20 bg-[#587589] text-[#EDF4F8]'
                      }`}
                    >
                      <span>
                        {frame.fnName}({frame.args})
                      </span>
                      {frame.returnValue !== undefined && (
                        <span className="text-[10px] text-[#D6FFE1]">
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
              <div className="shrink-0 rounded-lg border border-white/25 bg-[#628094] p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#E3EFF6]">
                  <span>Conceptual Memory View</span>
                  <span className="text-[9px] font-normal normal-case text-[#FFE2B8]">
                    Illustrative addresses only (not physical RAM)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentStep.memory.map((cell) => (
                    <div
                      key={`${cell.address}-${cell.label}`}
                      className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] ${
                        cell.highlight
                          ? 'border-[#F2B8B5] bg-[#466478] text-white'
                          : 'border-white/25 bg-[#587589] text-[#EDF4F8]'
                      }`}
                    >
                      <div className="text-[9px] text-[#D8E7F0]">{cell.address}</div>
                      <div className="font-semibold text-[#FFF0EE]">{cell.label}</div>
                      <div className="text-white">{cell.value}</div>
                      {cell.pointsTo && (
                        <div className="text-[9px] text-[#D6FFE1]">→ {cell.pointsTo}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Separate Program Output / Error Panel */}
            <div className="shrink-0 rounded-lg border border-white/25 bg-[#628094] p-2.5">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#E3EFF6]">
                <Terminal className="h-3 w-3 text-[#D6FFE1]" />
                <span>Program Output</span>
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-[#F5FAF8]">
                {currentStep?.output ? currentStep.output : '(No output printed yet at this step)'}
              </pre>
              {hasError && (
                <div className="mt-2 rounded border border-[#F2B8B5]/60 bg-[#7A4E52] px-2.5 py-1.5">
                  <div className="text-[10px] font-semibold text-[#FFE0DD]">{errorHeading}</div>
                  <pre className="mt-0.5 whitespace-pre-wrap font-mono text-[11px] text-[#FFF0EE]">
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
