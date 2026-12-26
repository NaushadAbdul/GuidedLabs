'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { traceStudentCode, type TraceResponse } from '@/lib/execution/tracer';
import {
  buildAdvancedMemoryModel,
  buildBasicMemoryCards,
  buildTraceTableModel,
} from '@/lib/visualizer/memoryModel';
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

  // Memory section controls (matching reference Basic | Advanced + zoom)
  const [memoryMode, setMemoryMode] = useState<'basic' | 'advanced'>('basic');
  const [memoryZoom, setMemoryZoom] = useState<number>(100);

  // Horizontal split ratio between TABLE (left) and MEMORY (right)
  const [tableSplitPct, setTableSplitPct] = useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [inputDraft, setInputDraft] = useState<string>('');
  const traceStdinLinesRef = useRef<string[]>([]);
  const bodyContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLTableRowElement | null>(null);
  const initialRunDoneRef = useRef<boolean>(false);
  const prevLangRef = useRef<SupportedLanguage>(language);

  const currentKey = `${language}\n${code}`;
  const isStale = tracedKey !== null && tracedKey !== currentKey;

  const runTrace = useCallback(
    async (customStdinLines?: string[]) => {
      setPlaying(false);
      setLoading(true);
      const snapshotCode = code;
      const snapshotLang = language;
      const snapshotKey = `${snapshotLang}\n${snapshotCode}`;

      const nextLines =
        customStdinLines !== undefined
          ? customStdinLines
          : stdin.length > 0
            ? stdin.replace(/\r\n/g, '\n').split('\n')
            : [];
      traceStdinLinesRef.current = nextLines;

      try {
        const response = await traceStudentCode({
          language: snapshotLang,
          code: snapshotCode,
          stdin: nextLines.join('\n'),
          stdinLines: nextLines,
        });
        setTrace(response);
        setTracedCode(snapshotCode);
        setTracedLang(snapshotLang);
        setTracedKey(snapshotKey);
        setInputDraft('');
        setStepIndex(response.needsInput && response.steps.length > 0 ? response.steps.length - 1 : 0);
      } finally {
        setLoading(false);
      }
    },
    [code, language, stdin]
  );

  const handleProvideTraceInput = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const nextLines = [...traceStdinLinesRef.current, inputDraft];
      void runTrace(nextLines);
    },
    [inputDraft, runTrace]
  );

  // Automatically trace once when the Visualizer tab is opened
  useEffect(() => {
    if (initialRunDoneRef.current) return;
    initialRunDoneRef.current = true;
    void runTrace();
  }, [runTrace]);

  // Re-trace automatically when switching language (e.g. C -> C++ -> Java)
  useEffect(() => {
    if (prevLangRef.current === language) return;
    prevLangRef.current = language;
    traceStdinLinesRef.current = [];
    void runTrace([]);
  }, [language, runTrace]);

  const steps = useMemo(() => trace?.steps ?? [], [trace]);
  const totalSteps = steps.length;
  const safeIndex = totalSteps > 0 ? Math.min(stepIndex, totalSteps - 1) : 0;
  const currentStep = totalSteps > 0 ? steps[safeIndex] : null;

  // Sync highlighted line to the parent Monaco editor above
  useEffect(() => {
    if (!onHighlightLine) return;
    if (currentStep && !isStale && currentStep.line > 0) {
      onHighlightLine(currentStep.line);
    } else {
      onHighlightLine(null);
    }
  }, [currentStep, isStale, onHighlightLine]);

  // Clear editor highlight on unmount
  useEffect(() => {
    return () => {
      onHighlightLine?.(null);
    };
  }, [onHighlightLine]);

  // Keep the active row visible in the TABLE pane
  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [safeIndex]);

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

  const handleSplitterPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const container = bodyContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    setIsDraggingSplit(true);

    const onMove = (ev: PointerEvent) => {
      const pct = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      setTableSplitPct(Math.min(75, Math.max(25, pct)));
    };
    const onUp = () => {
      setIsDraggingSplit(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const tableModel = useMemo(
    () => buildTraceTableModel(steps, tracedCode),
    [steps, tracedCode]
  );
  const basicCards = useMemo(() => buildBasicMemoryCards(currentStep), [currentStep]);
  const advancedMemory = useMemo(
    () => buildAdvancedMemoryModel(currentStep, tracedLang),
    [currentStep, tracedLang]
  );

  const progressPct =
    totalSteps > 1 ? Math.round(((safeIndex + 1) / totalSteps) * 100) : totalSteps === 1 ? 100 : 0;
  const hasError = Boolean(trace?.stderr);

  const errorHeading =
    trace?.errorKind === 'syntax'
      ? 'Syntax / Validation Error'
      : trace?.errorKind === 'unsupported'
        ? 'Visualization Limitation'
        : 'Runtime Error';

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 text-[#E5E7EB]">
      {/* Slim Playback Controls Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2D3548] bg-[#161B26] px-3 py-1.5">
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
            {trace ? 'Regenerate' : 'Start Trace'}
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.max(0, i - 1));
            }}
            disabled={loading || totalSteps === 0 || safeIndex === 0}
            aria-label="Step backward"
            className="inline-flex items-center gap-1 rounded-md border border-[#323B4F] bg-[#1F2636] px-2 py-1 text-xs text-[#E5E7EB] transition hover:bg-[#2A3348] disabled:opacity-35"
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
            aria-label={playing ? 'Pause trace' : 'Play trace'}
            className="inline-flex items-center gap-1 rounded-md border border-[#22C55E]/40 bg-[#153122] px-2.5 py-1 text-xs font-medium text-[#86EFAC] transition hover:bg-[#1C402D] disabled:opacity-35"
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
            className="inline-flex items-center gap-1 rounded-md border border-[#323B4F] bg-[#1F2636] px-2 py-1 text-xs text-[#E5E7EB] transition hover:bg-[#2A3348] disabled:opacity-35"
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
            aria-label="Restart trace"
            title="Restart"
            className="inline-flex items-center rounded-md border border-[#323B4F] bg-[#1F2636] p-1 text-[#CBD5E1] transition hover:bg-[#2A3348] disabled:opacity-35"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-md border border-[#323B4F] bg-[#0F131B] p-0.5 text-[10px]">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSpeedMs(opt.ms)}
                className={`rounded px-1.5 py-0.5 font-mono transition ${
                  speedMs === opt.ms
                    ? 'bg-[#3B82F6] font-semibold text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {totalSteps > 0 && (
            <span className="font-mono text-[11px] font-semibold text-[#86EFAC]">
              Step {safeIndex + 1} of {totalSteps}
            </span>
          )}

          {trace?.runner && (
            <span className="hidden rounded border border-[#323B4F] bg-[#0F131B] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8] md:inline">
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
            className="inline-flex items-center gap-1 rounded-md border border-[#323B4F] bg-[#1F2636] px-2 py-1 text-[11px] text-[#E5E7EB] transition hover:bg-[#2A3348]"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Slim Progress Bar */}
      {totalSteps > 0 && (
        <div className="h-0.5 w-full shrink-0 overflow-hidden rounded-full bg-[#252B3B]">
          <div
            className="h-full bg-[#22C55E] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Stale trace warning */}
      {isStale && (
        <div
          role="status"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-950/60 px-3 py-1.5 text-[11px] text-amber-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            Trace outdated — code changed. Click Regenerate to refresh Table &amp; Memory.
          </span>
          <button
            type="button"
            onClick={() => void runTrace()}
            className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-100 hover:bg-amber-500/35"
          >
            Regenerate
          </button>
        </div>
      )}

      {/* Interactive input prompt when code pauses at input() */}
      {trace?.needsInput && !loading && (
        <form
          onSubmit={handleProvideTraceInput}
          className="flex shrink-0 flex-wrap items-center gap-2 rounded-lg border border-[#3B82F6]/50 bg-[#172133] px-3 py-2 text-xs text-[#E2E8F0]"
        >
          <span className="font-mono text-[#93C5FD]">
            {trace.inputPrompt || 'Enter input:'}
          </span>
          <input
            type="text"
            value={inputDraft}
            onChange={(e) => setInputDraft(e.target.value)}
            autoFocus
            placeholder="Type input value & press Enter..."
            className="min-w-[160px] flex-1 rounded border border-[#323B4F] bg-[#0F131A] px-2.5 py-1 font-mono text-xs text-white placeholder-[#64748B] focus:border-[#60A5FA] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[#3B82F6] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#2563EB]"
          >
            Continue Trace
          </button>
        </form>
      )}

      {/* Truncation / limitation notice */}
      {trace?.notice && !hasError && (
        <div className="shrink-0 rounded-md border border-[#2D3548] bg-[#161B26] px-3 py-1 text-[11px] text-[#94A3B8]">
          {trace.notice}
        </div>
      )}

      {/* Body: ONLY TABLE & MEMORY Sections */}
      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-[#252B3B] bg-[#0F131A] p-6 text-center text-xs text-[#94A3B8]">
          <Loader2 className="h-5 w-5 animate-spin text-[#22C55E]" />
          <p>
            {language === 'python'
              ? 'Tracing execution with Python sys.settrace...'
              : 'Generating Table & Memory execution trace...'}
          </p>
        </div>
      ) : !trace ? (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-[#252B3B] bg-[#0F131A] p-6 text-xs text-[#94A3B8]">
          Click <strong className="mx-1 text-[#F2B8B5]">Start Trace</strong> to inspect the execution Table and Memory view.
        </div>
      ) : totalSteps === 0 && hasError ? (
        <div className="flex-1 overflow-auto rounded-lg border border-rose-500/40 bg-[#231418] p-4">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorHeading}</span>
          </div>
          <pre className="whitespace-pre-wrap font-mono text-xs leading-6 text-rose-100">
            {trace.stderr}
          </pre>
        </div>
      ) : (
        <div
          ref={bodyContainerRef}
          className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-[#252B3B] bg-[#0F131A] md:flex-row"
        >
          {/* 1. TABLE SECTION (Left) */}
          <section
            style={{ '--table-split': `${tableSplitPct}%` } as React.CSSProperties}
            className="flex min-h-[150px] min-w-0 shrink-0 flex-col overflow-hidden md:min-h-0 md:w-[var(--table-split)]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#252B3B] bg-[#161B26] px-3 py-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                <GripVertical className="h-3.5 w-3.5 text-[#475569]" />
                <span>Table</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onHighlightLine?.(null);
                  onClose();
                }}
                aria-label="Close table"
                className="rounded p-0.5 text-[#64748B] hover:bg-[#252B3B] hover:text-[#E2E8F0]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-auto bg-[#0D1017]">
              <table className="w-max min-w-full border-collapse text-left font-mono text-[12px]">
                <thead className="sticky top-0 z-10 bg-[#1B2130] text-[#94A3B8]">
                  <tr>
                    <th className="border-b border-r border-[#273044] px-3 py-1.5 font-semibold">Step</th>
                    <th className="border-b border-r border-[#273044] px-3 py-1.5 font-semibold">Line</th>
                    <th className="border-b border-r border-[#273044] px-3 py-1.5 font-semibold">Condition</th>
                    {tableModel.columns.map((col) => (
                      <th
                        key={col}
                        className="border-b border-r border-[#273044] px-3 py-1.5 font-semibold text-[#E2E8F0]"
                      >
                        {col}
                      </th>
                    ))}
                    <th className="border-b border-[#273044] px-3 py-1.5 font-semibold">Output</th>
                  </tr>
                </thead>
                <tbody>
                  {tableModel.rows.map((row) => {
                    const isActive = row.index === safeIndex;
                    return (
                      <tr
                        key={row.index}
                        ref={isActive ? activeRowRef : undefined}
                        onClick={() => {
                          setPlaying(false);
                          setStepIndex(row.index);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isActive
                            ? 'border-b-2 border-b-[#22C55E] bg-[#212A3E] text-white'
                            : 'border-b border-[#1D2330] text-[#CBD5E1] hover:bg-[#171C28]'
                        }`}
                      >
                        <td className="border-r border-[#232B3D] px-3 py-1.5 tabular-nums text-[#94A3B8]">
                          {row.stepNumber}
                        </td>
                        <td className="border-r border-[#232B3D] px-3 py-1.5 tabular-nums text-[#94A3B8]">
                          {row.line}
                        </td>
                        <td className="border-r border-[#232B3D] px-3 py-1.5">
                          {row.condition === 'True' ? (
                            <span className="inline-block rounded bg-[#143D28] px-2.5 py-0.5 text-[11px] font-semibold text-[#4ADE80]">
                              True
                            </span>
                          ) : row.condition === 'False' ? (
                            <span className="inline-block rounded bg-[#3E1820] px-2.5 py-0.5 text-[11px] font-semibold text-[#FB7185]">
                              False
                            </span>
                          ) : (
                            <span className="text-[#475569]">—</span>
                          )}
                        </td>
                        {tableModel.columns.map((col) => {
                          const cell = row.values[col];
                          return (
                            <td
                              key={col}
                              className={`border-r border-[#232B3D] px-3 py-1.5 tabular-nums ${
                                cell?.changed && cell.value !== ''
                                  ? 'bg-[#4E3108]/80 font-semibold text-[#FBBF24]'
                                  : 'text-[#E2E8F0]'
                              }`}
                            >
                              {cell?.value ?? ''}
                            </td>
                          );
                        })}
                        <td className="max-w-[260px] truncate px-3 py-1.5 text-[#86EFAC]">
                          {row.outputDelta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Draggable Vertical Splitter between TABLE (left) and MEMORY (right) */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize table and memory panels"
            onPointerDown={handleSplitterPointerDown}
            className="group hidden w-2.5 shrink-0 cursor-col-resize touch-none items-center justify-center border-x border-[#252B3B] bg-[#161B26] hover:bg-[#1E2534] md:flex"
          >
            <span
              className={`h-10 w-1 rounded-full transition-colors ${
                isDraggingSplit ? 'bg-[#60A5FA]' : 'bg-[#475569] group-hover:bg-[#60A5FA]'
              }`}
            />
          </div>

          {/* 2. MEMORY SECTION (Right — Basic | Advanced) */}
          <section className="flex min-h-[150px] min-w-0 flex-1 flex-col overflow-hidden border-t border-[#252B3B] bg-[#0F131A] md:min-h-0 md:border-t-0">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#252B3B] bg-[#161B26] px-3 py-1.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  <GripVertical className="h-3.5 w-3.5 text-[#475569]" />
                  <span>Memory</span>
                </div>

                {/* Segmented Toggle: Basic | Advanced */}
                <div className="inline-flex overflow-hidden rounded-md border border-[#323B4F] bg-[#0F131A] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setMemoryMode('basic')}
                    className={`rounded px-2.5 py-0.5 font-semibold transition ${
                      memoryMode === 'basic'
                        ? 'border border-[#60A5FA]/60 bg-[#25314B] text-white'
                        : 'border border-transparent text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Basic
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemoryMode('advanced')}
                    className={`rounded px-2.5 py-0.5 font-semibold transition ${
                      memoryMode === 'advanced'
                        ? 'border border-[#60A5FA]/60 bg-[#25314B] text-white'
                        : 'border border-transparent text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Advanced
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {memoryMode === 'basic' && (
                  <div className="inline-flex items-center overflow-hidden rounded-md border border-[#323B4F] bg-[#0F131A] font-mono text-[11px] text-[#CBD5E1]">
                    <button
                      type="button"
                      onClick={() => setMemoryZoom((z) => Math.max(70, z - 10))}
                      aria-label="Zoom out memory"
                      className="px-2 py-0.5 hover:bg-[#252B3B]"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="border-x border-[#323B4F] px-2 py-0.5 tabular-nums">
                      {memoryZoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setMemoryZoom((z) => Math.min(150, z + 10))}
                      aria-label="Zoom in memory"
                      className="px-2 py-0.5 hover:bg-[#252B3B]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    onHighlightLine?.(null);
                    onClose();
                  }}
                  aria-label="Close memory panel"
                  className="rounded p-0.5 text-[#64748B] hover:bg-[#252B3B] hover:text-[#E2E8F0]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto p-3.5">
              {memoryMode === 'basic' ? (
                /* BASIC MEMORY VIEW (Reference Image 2) */
                basicCards.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-[#64748B]">
                    No variables in memory at step {safeIndex + 1} yet.
                  </div>
                ) : (
                  <div
                    className="flex origin-top-left flex-wrap gap-4"
                    style={{
                      transform: `scale(${memoryZoom / 100})`,
                      width: `${10000 / memoryZoom}%`,
                    }}
                  >
                    {basicCards.map((card) => (
                      <div
                        key={card.name}
                        className={`flex flex-col items-center rounded-xl border bg-[#151923] px-5 py-4 shadow-md transition ${
                          card.changed
                            ? 'border-[#F59E0B]/70 ring-1 ring-[#F59E0B]/30'
                            : 'border-[#252C3E]'
                        }`}
                      >
                        {/* Split box: [ name | value ] */}
                        <div className="flex overflow-hidden rounded-lg border border-[#3B465F] font-mono text-sm">
                          <span className="flex min-w-[74px] items-center justify-center bg-[#283147] px-4 py-2 font-semibold text-[#E2E8F0]">
                            {card.name}
                          </span>
                          {card.items && card.items.length > 0 ? (
                            <div className="flex items-center divide-x divide-[#323B4F] bg-[#1B2130]">
                              {card.items.map((item) => (
                                <div key={item.key} className="flex flex-col items-center px-3 py-1">
                                  <span className="text-[9px] text-[#64748B]">{item.key}</span>
                                  <span className="font-semibold text-white">{item.value}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="flex min-w-[74px] items-center justify-center border-l border-[#3B465F] bg-[#1D2434] px-4 py-2 font-semibold text-white">
                              {card.value}
                            </span>
                          )}
                        </div>

                        {/* Type label + Violet kind pill */}
                        <div className="mt-2.5 flex items-center gap-2">
                          <span className="font-mono text-xs italic text-[#94A3B8]">
                            {card.type}
                          </span>
                          <span className="rounded-full border border-[#7C3AED]/50 bg-[#3B2163] px-2.5 py-0.5 text-[10px] font-semibold lowercase text-[#DDD6FE]">
                            {card.kindLabel}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                /* ADVANCED MEMORY VIEW (Reference Image 3: Stack + Heap Tables) */
                <div className="space-y-4">
                  <div className="rounded-lg border border-[#2C354A] bg-[#161B26] px-3.5 py-2.5 text-[11px] leading-5 text-[#94A3B8]">
                    {advancedMemory.modelNote}
                  </div>

                  {/* STACK TABLE */}
                  <div>
                    <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Stack
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-[#252B3B]">
                      <table className="w-full border-collapse text-left font-mono text-[11px]">
                        <thead className="bg-[#1B2130] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          <tr>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Address</th>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Name</th>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Type</th>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Bytes</th>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Kind</th>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Stored Value</th>
                            <th className="border-b border-[#252B3B] px-3 py-1.5">Points To</th>
                          </tr>
                        </thead>
                        <tbody className="bg-[#121620]">
                          {advancedMemory.stack.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-3 py-3 text-center text-[#64748B]">
                                Stack frame has no local variables at this step.
                              </td>
                            </tr>
                          ) : (
                            advancedMemory.stack.map((row) => (
                              <tr
                                key={`${row.address}-${row.name}`}
                                className={`border-b border-[#1E2433] last:border-b-0 ${
                                  row.changed ? 'bg-[#1D283E]' : ''
                                }`}
                              >
                                <td className="px-3 py-2 text-[#60A5FA]">{row.address}</td>
                                <td className="px-3 py-2 font-semibold text-white">{row.name}</td>
                                <td className="px-3 py-2 text-[#CBD5E1]">{row.type}</td>
                                <td className="px-3 py-2 text-white">{row.bytes}</td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                      row.kind === 'PTR'
                                        ? 'border border-[#7C3AED]/50 bg-[#3B2163] text-[#DDD6FE]'
                                        : 'border border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                                    }`}
                                  >
                                    {row.kind}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-[#C084FC]">{row.storedValue}</td>
                                <td className="px-3 py-2 text-[#CBD5E1]">{row.pointsTo || '—'}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* HEAP TABLE */}
                  {advancedMemory.heap.length > 0 && (
                    <div>
                      <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                        Heap
                      </h3>
                      <div className="space-y-3">
                        {advancedMemory.heap.map((block) => (
                          <div
                            key={block.address}
                            className="overflow-hidden rounded-lg border border-[#252B3B]"
                          >
                            <div className="flex flex-wrap items-center gap-2.5 border-b border-[#252B3B] bg-[#161B26] px-3 py-1.5 font-mono text-[11px]">
                              <span className="font-semibold text-[#C084FC]">{block.address}</span>
                              <span className="font-semibold text-white">{block.type}</span>
                              <span className="text-[#64748B]">{block.totalBytes} bytes</span>
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full border-collapse text-left font-mono text-[11px]">
                                <thead className="bg-[#1B2130] text-[10px] uppercase tracking-wider text-[#94A3B8]">
                                  <tr>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Address</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Offset</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Field</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Type</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Bytes</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Kind</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Value</th>
                                    <th className="border-b border-[#252B3B] px-3 py-1">Points To</th>
                                  </tr>
                                </thead>
                                <tbody className="bg-[#121620]">
                                  {block.fields.map((f) => (
                                    <tr
                                      key={`${block.address}-${f.offset}-${f.field}`}
                                      className="border-b border-[#1E2433] last:border-b-0"
                                    >
                                      <td className="px-3 py-1.5 text-[#60A5FA]">{f.address}</td>
                                      <td className="px-3 py-1.5 text-[#F59E0B]">{f.offset}</td>
                                      <td className="px-3 py-1.5 text-[#E2E8F0]">{f.field}</td>
                                      <td className="px-3 py-1.5 text-[#FBBF24]">{f.type}</td>
                                      <td className="px-3 py-1.5 text-white">{f.bytes}</td>
                                      <td className="px-3 py-1.5">
                                        <span
                                          className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                                            f.kind === 'HEADER'
                                              ? 'border border-amber-500/40 bg-amber-950/60 text-amber-300'
                                              : f.kind === 'PTR'
                                                ? 'border border-[#7C3AED]/50 bg-[#3B2163] text-[#DDD6FE]'
                                                : 'border border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                                          }`}
                                        >
                                          {f.kind}
                                        </span>
                                      </td>
                                      <td className="px-3 py-1.5 text-[#4ADE80]">{f.value || '—'}</td>
                                      <td className="px-3 py-1.5 text-[#CBD5E1]">{f.pointsTo || '—'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Subtle inline error notice if trace finished with an error */}
              {hasError && (
                <div className="mt-3 rounded-lg border border-rose-500/40 bg-[#231418] px-3 py-2">
                  <div className="text-[10px] font-semibold text-rose-300">{errorHeading}</div>
                  <pre className="mt-0.5 whitespace-pre-wrap font-mono text-[11px] text-rose-100">
                    {trace.stderr}
                  </pre>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
