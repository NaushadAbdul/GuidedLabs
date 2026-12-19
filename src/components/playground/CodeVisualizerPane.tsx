'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  analyzeCodeForVisualization,
  type VisualStep,
  type VisualStepKind,
} from '@/lib/visualizer/codeAnalyzer';
import type { ExtendedExecutionResult } from '@/lib/execution/runner';
import type { SupportedLanguage } from '@/types/database';

const NODE_COLORS: Record<
  VisualStepKind,
  { fill: string; stroke: string; text: string; badge: string }
> = {
  variable: {
    fill: 'rgba(6, 182, 212, 0.14)',
    stroke: '#22d3ee',
    text: '#a5f3fc',
    badge: 'Process / Store',
  },
  loop: {
    fill: 'rgba(245, 158, 11, 0.15)',
    stroke: '#fbbf24',
    text: '#fde68a',
    badge: 'Loop Cycle',
  },
  condition: {
    fill: 'rgba(139, 92, 246, 0.18)',
    stroke: '#a78bfa',
    text: '#ddd6fe',
    badge: 'Decision',
  },
  function: {
    fill: 'rgba(99, 102, 241, 0.18)',
    stroke: '#818cf8',
    text: '#c7d2fe',
    badge: 'Subroutine',
  },
  output: {
    fill: 'rgba(16, 185, 129, 0.16)',
    stroke: '#34d399',
    text: '#a7f3d0',
    badge: 'Output',
  },
  query: {
    fill: 'rgba(56, 189, 248, 0.16)',
    stroke: '#38bdf8',
    text: '#bae6fd',
    badge: 'SQL Stage',
  },
  markup: {
    fill: 'rgba(236, 72, 153, 0.15)',
    stroke: '#f472b6',
    text: '#fbcfe8',
    badge: 'DOM / CSS',
  },
  import: {
    fill: 'rgba(148, 163, 184, 0.14)',
    stroke: '#94a3b8',
    text: '#cbd5e1',
    badge: 'Import',
  },
  statement: {
    fill: 'rgba(99, 102, 241, 0.12)',
    stroke: '#818cf8',
    text: '#e0e7ff',
    badge: 'Action',
  },
};

function FlowchartShape({
  step,
  isActive,
  onClick,
}: {
  step: VisualStep;
  isActive: boolean;
  onClick: () => void;
}) {
  const palette = NODE_COLORS[step.kind];
  const stroke = isActive ? '#ffffff' : palette.stroke;
  const strokeWidth = isActive ? 2.4 : 1.5;

  // Dimensions inside SVG viewBox 0..340 x 0..64
  const w = 310;
  const h = 58;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex w-full flex-col items-center focus:outline-none ${
        step.inLoop ? 'pl-6' : step.inBranch ? 'pl-4' : ''
      }`}
      title={`Line ${step.lineNumber}: ${step.explanation}`}
    >
      {step.inLoop && (
        <span
          aria-hidden="true"
          className="absolute left-1 top-1/2 -translate-y-1/2 rounded bg-amber-500/20 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-300"
        >
          ↺
        </span>
      )}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className={`h-14 w-full max-w-[330px] overflow-visible transition-transform ${
          isActive ? 'scale-[1.03]' : 'group-hover:scale-[1.01]'
        }`}
      >
        {/* Active glow ring */}
        {isActive && (
          <rect
            x="4"
            y="2"
            width={w - 8}
            height={h - 4}
            rx="12"
            fill="none"
            stroke="rgba(129, 140, 248, 0.45)"
            strokeWidth="4"
          />
        )}

        {step.kind === 'condition' ? (
          /* Diamond shape for if / elif / else */
          <>
            <polygon
              points={`${w / 2},2 ${w - 14},${h / 2} ${w / 2},${h - 2} 14,${h / 2}`}
              fill={palette.fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <text
              x={w - 8}
              y={h / 2 - 4}
              fontSize="9"
              fill="#a78bfa"
              fontFamily="monospace"
            >
              False
            </text>
          </>
        ) : step.kind === 'output' ? (
          /* Parallelogram shape for I/O output */
          <polygon
            points={`24,4 ${w - 8},4 ${w - 24},${h - 4} 8,${h - 4}`}
            fill={palette.fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        ) : step.kind === 'loop' ? (
          /* Hexagon shape for loops */
          <polygon
            points={`24,4 ${w - 24},4 ${w - 8},${h / 2} ${w - 24},${h - 4} 24,${h - 4} 8,${h / 2}`}
            fill={palette.fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        ) : step.kind === 'function' ? (
          /* Double-bordered subroutine rectangle */
          <>
            <rect
              x="12"
              y="4"
              width={w - 24}
              height={h - 8}
              rx="8"
              fill={palette.fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <line x1="22" y1="4" x2="22" y2={h - 4} stroke={stroke} strokeWidth={1.2} />
            <line x1={w - 22} y1="4" x2={w - 22} y2={h - 4} stroke={stroke} strokeWidth={1.2} />
          </>
        ) : (
          /* Standard process rectangle */
          <rect
            x="12"
            y="4"
            width={w - 24}
            height={h - 8}
            rx="9"
            fill={palette.fill}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        )}

        {/* Title & Line Badge */}
        <text
          x={w / 2}
          y={23}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="700"
          fill={palette.text}
          fontFamily="sans-serif"
        >
          {step.title.length > 34 ? `${step.title.slice(0, 32)}…` : step.title}
        </text>
        <text
          x={w / 2}
          y={40}
          textAnchor="middle"
          fontSize="11"
          fill="#f8fafc"
          fontFamily="monospace"
        >
          {step.shortLabel.length > 32 ? `${step.shortLabel.slice(0, 30)}…` : step.shortLabel}
        </text>
        <text
          x={w - 26}
          y={15}
          textAnchor="end"
          fontSize="9"
          fill="#94a3b8"
          fontFamily="monospace"
        >
          L{step.lineNumber}
        </text>
      </svg>
    </button>
  );
}

function FlowArrow({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center py-0.5">
      <svg width="24" height="22" viewBox="0 0 24 22" className="text-slate-400">
        <line x1="12" y1="0" x2="12" y2="16" stroke="currentColor" strokeWidth="1.6" />
        <polygon points="7,14 17,14 12,21" fill="currentColor" />
      </svg>
      {label && (
        <span className="-mt-4 ml-14 rounded bg-[#0F1714] px-1 font-mono text-[9px] text-[#7DD3FC]">
          {label}
        </span>
      )}
    </div>
  );
}

export function CodeVisualizerPane({
  language,
  code,
  execResult,
  onSelectLine,
}: {
  language: SupportedLanguage;
  code: string;
  execResult: ExtendedExecutionResult | null;
  onSelectLine: (lineNumber: number | null) => void;
}) {
  const model = useMemo(() => analyzeCodeForVisualization(language, code), [language, code]);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);

  useEffect(() => {
    if (model.steps.length === 0) {
      setActiveIdx(0);
      onSelectLine(null);
      setAutoPlay(false);
      return;
    }
    const clamped = Math.min(activeIdx, model.steps.length - 1);
    if (clamped !== activeIdx) setActiveIdx(clamped);
    onSelectLine(model.steps[clamped]?.lineNumber ?? null);
  }, [model.steps, activeIdx, onSelectLine]);

  useEffect(() => {
    if (!autoPlay || model.steps.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => {
        if (prev + 1 >= model.steps.length) {
          setAutoPlay(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1400);
    return () => clearInterval(timer);
  }, [autoPlay, model.steps.length]);

  const activeStep = model.steps[activeIdx] ?? null;

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto pr-1">
      {/* 1. Flowchart Card (with Walkthrough controls directly inside) */}
      <div className="rounded-xl border border-white/10 bg-[#0F1714] p-3.5 text-[#E2E8F0]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4ADE80]">
            Flowchart
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setActiveIdx((i) => Math.max(0, i - 1));
              }}
              disabled={activeIdx <= 0 || model.steps.length === 0}
              aria-label="Previous step"
              className="rounded-lg border border-white/15 bg-[#131C18] p-1.5 text-[#CBD5E1] hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              disabled={model.steps.length <= 1}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2D6BA3] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1B4D38] disabled:opacity-40"
            >
              {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
              <span>{autoPlay ? 'Pause' : 'Walkthrough'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setActiveIdx((i) => Math.min(model.steps.length - 1, i + 1));
              }}
              disabled={activeIdx >= model.steps.length - 1 || model.steps.length === 0}
              aria-label="Next step"
              className="rounded-lg border border-white/15 bg-[#131C18] p-1.5 text-[#CBD5E1] hover:text-white disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setActiveIdx(0);
              }}
              disabled={model.steps.length === 0}
              aria-label="Restart walkthrough"
              className="rounded-lg border border-white/15 bg-[#131C18] p-1.5 text-[#CBD5E1] hover:text-white disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Flowchart Legend */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 rounded-lg border border-white/10 bg-[#131C18] px-3 py-1.5 text-[10px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-4 rounded-full border border-emerald-400/70" /> Start/End
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-3.5 rounded-sm border border-cyan-400" /> Process/Var
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rotate-45 border border-violet-400" /> Decision
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-3.5 border border-amber-400" /> Loop ↺
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-3.5 -skew-x-12 border border-emerald-400" /> Output
          </span>
        </div>

        {/* True SVG Flowchart Canvas */}
        <div className="mt-3">
          {model.steps.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#94A3B8]">
              Type any code in the terminal on the left to generate its live flowchart.
            </p>
          ) : (
            <div className="flex flex-col items-center">
              {/* START Oval */}
              <div className="rounded-full border-2 border-emerald-400/80 bg-emerald-500/15 px-6 py-1.5 font-mono text-[11px] font-bold tracking-wider text-emerald-300">
                START
              </div>
              <FlowArrow />

              {model.steps.map((step, idx) => {
                const nextStep = model.steps[idx + 1];
                const arrowLabel = step.kind === 'condition' ? 'True ↓' : undefined;

                return (
                  <React.Fragment key={step.id}>
                    <FlowchartShape
                      step={step}
                      isActive={idx === activeIdx}
                      onClick={() => {
                        setAutoPlay(false);
                        setActiveIdx(idx);
                      }}
                    />

                    {/* Loop-back indicator after last node of a loop */}
                    {step.inLoop && (!nextStep || !nextStep.inLoop) && (
                      <div className="my-1 flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-0.5 font-mono text-[10px] text-amber-300">
                        <span>↺ Repeat loop until items finish</span>
                      </div>
                    )}

                    {idx < model.steps.length - 1 && <FlowArrow label={arrowLabel} />}
                  </React.Fragment>
                );
              })}

              <FlowArrow />
              {/* END Oval */}
              <div className="rounded-full border-2 border-rose-400/75 bg-rose-500/15 px-6 py-1.5 font-mono text-[11px] font-bold tracking-wider text-rose-300">
                END
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Flowchart Explainer (Below the Flowchart) */}
      <div className="rounded-xl border border-white/10 bg-[#0F1714] p-3 text-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4ADE80]">
            Flowchart Explainer
          </span>
          {model.steps.length > 0 && (
            <span className="font-mono text-[10px] text-[#94A3B8]">
              {activeIdx + 1} / {model.steps.length}
            </span>
          )}
        </div>
        <p className="mt-1 text-[11px] text-[#94A3B8]">{model.summary}</p>

        {/* Pinned Plain-English Explanation for Selected Node */}
        {activeStep && (
          <div className="mt-2.5 rounded-lg border border-[#4ADE80]/30 bg-[#2D6BA3]/40 px-3 py-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#4ADE80]">
                Step {activeIdx + 1}/{model.steps.length} • {NODE_COLORS[activeStep.kind].badge}
              </span>
              <span className="font-mono text-[10px] text-[#94A3B8]">
                Line {activeStep.lineNumber}
              </span>
            </div>
            <p className="mt-1 leading-relaxed text-[#E2E8F0]">{activeStep.explanation}</p>
          </div>
        )}
      </div>

      {/* Variables / Memory State Summary */}
      {model.variables.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#0F1714] p-3">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[#7DD3FC]">
            Variables & Functions Detected
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {model.variables.map((v) => (
              <button
                key={`${v.name}-${v.lineNumber}`}
                type="button"
                onClick={() => {
                  const idx = model.steps.findIndex((s) => s.lineNumber === v.lineNumber);
                  if (idx >= 0) setActiveIdx(idx);
                }}
                className="rounded-lg border border-white/10 bg-[#131C18] px-2.5 py-1 text-left font-mono text-[11px] hover:border-[#4ADE80]/60"
              >
                <span className="font-bold text-[#7DD3FC]">{v.name}</span>{' '}
                <span className="text-[#94A3B8]">= {v.valuePreview}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Live Execution Result */}
      {execResult && (
        <div
          className={`rounded-xl border p-3 text-xs ${
            execResult.stderr
              ? 'border-rose-500/35 bg-[#1F1215] text-[#FCA5A5]'
              : 'border-[#2D6BA3]/45 bg-[#14261D] text-[#4ADE80]'
          }`}
        >
          <p className="font-semibold">
            {execResult.stderr ? 'Execution Error' : 'Program Output'}
          </p>
          <p className="mt-1 font-mono text-[11px]">
            {execResult.stderr
              ? execResult.stderr
              : execResult.stdout || '(No output)'}
          </p>
        </div>
      )}
    </div>
  );
}
