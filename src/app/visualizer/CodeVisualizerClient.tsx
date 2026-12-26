'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { DsaVisualizerPanel } from './DsaVisualizerPanel';
import { getProgramById, getProgramsByLanguage } from '@/lib/visualizer/samples';
import type { VisualizerLanguage } from '@/lib/visualizer/types';

export function CodeVisualizerClient({
  initialLang = 'python',
  initialSampleId,
  initialTab = 'code',
  returnTo,
}: {
  initialLang?: VisualizerLanguage;
  initialSampleId?: string;
  initialTab?: 'code' | 'dsa';
  returnTo?: string;
}) {
  const [activeTab, setActiveTab] = useState<'code' | 'dsa'>(initialTab);
  const [language, setLanguage] = useState<VisualizerLanguage>(initialLang);
  const langPrograms = useMemo(() => getProgramsByLanguage(language), [language]);

  const defaultProgram = useMemo(() => {
    const matched = getProgramById(initialSampleId);
    if (matched && matched.language === language) return matched;
    return langPrograms[0];
  }, [initialSampleId, language, langPrograms]);

  const [programId, setProgramId] = useState(defaultProgram.id);
  const program = useMemo(
    () => langPrograms.find((p) => p.id === programId) ?? langPrograms[0],
    [langPrograms, programId]
  );

  const [editedCode, setEditedCode] = useState(program.code);
  const [editMode, setEditMode] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setEditedCode(program.code);
    setStepIdx(0);
    setPlaying(false);
    setEditMode(false);
  }, [program]);

  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= program.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStepIdx((i) => Math.min(program.steps.length - 1, i + 1)), 1200);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, program.steps.length]);

  const codeModified = editedCode.trim() !== program.code.trim();
  const currentStep = program.steps[stepIdx] ?? program.steps[0];
  const progressPct =
    program.steps.length > 1
      ? Math.round((stepIdx / (program.steps.length - 1)) * 100)
      : 100;

  const codeLines = program.code.split('\n');

  const safeReturnTo =
    returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : null;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card">
        <div>
          {safeReturnTo && (
            <Link
              href={safeReturnTo}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6BA3] hover:underline dark:text-[#4ADE80]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Lesson
            </Link>
          )}
          <h1 className="font-display text-2xl font-bold text-text-heading sm:text-[30px]">
            Interactive Code &amp; DSA Visualizer
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Step forward and backward through verified program executions, variable changes, call
            stacks, conceptual memory layouts, and animated data structures.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-primary p-1">
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'code'
                ? 'bg-[#2D6BA3] text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Code Execution
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dsa')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'dsa'
                ? 'bg-[#2D6BA3] text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> DSA Algorithms
          </button>
        </div>
      </div>

      {activeTab === 'dsa' ? (
        <DsaVisualizerPanel />
      ) : (
        <div className="space-y-5">
          {/* Controls Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-primary p-1">
                {(['python', 'c'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLanguage(lang);
                      const first = getProgramsByLanguage(lang)[0];
                      setProgramId(first.id);
                    }}
                    className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold uppercase transition ${
                      language === lang
                        ? 'bg-[#2D6BA3] text-white'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {lang === 'python' ? 'Python' : 'C'}
                  </button>
                ))}
              </div>

              <select
                aria-label="Select sample program"
                value={program.id}
                onChange={(e) => setProgramId(e.target.value)}
                className="rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-medium text-text-primary focus:border-[#1769AA] focus:outline-none"
              >
                {langPrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.category} — {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className="rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-medium text-text-primary hover:bg-bg-elevated"
              >
                {editMode ? 'View Trace Code' : 'Edit Code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditedCode(program.code);
                  setEditMode(false);
                  setStepIdx(0);
                  setPlaying(false);
                }}
                className="rounded-lg bg-[#2D6BA3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#215382]"
              >
                Visualize Execution
              </button>
            </div>
          </div>

          {codeModified && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9A6700]/30 bg-[#FEF7E6] px-4 py-3 text-xs text-[#9A6700]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Custom edits are not step-traced locally to avoid showing fabricated variable
                  values. Click <strong>Visualize Execution</strong> to reset to the verified trace,
                  or run your custom code directly in the Coding Playground.
                </span>
              </div>
              <Link
                href={`/playground?lang=${language}`}
                className="shrink-0 rounded-md bg-[#9A6700] px-3 py-1.5 font-semibold text-white hover:opacity-90"
              >
                Run in Playground
              </Link>
            </div>
          )}

          {/* Split Workspace */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Line-Numbered Highlighted Code Panel */}
            <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#DBE3E9] bg-[#131C18] text-[#E2E8F0] lg:col-span-6">
              <div className="flex items-center justify-between border-b border-white/10 bg-[#215382] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-[#6A7830]" />
                  <span className="font-mono text-xs font-semibold text-white">{program.title}</span>
                </div>
                <span className="rounded bg-[#6AA6DA] px-2 py-0.5 font-mono text-[10px] uppercase text-white">
                  {language}
                </span>
              </div>

              {editMode ? (
                <textarea
                  aria-label="Editable program code"
                  value={editedCode}
                  onChange={(e) => setEditedCode(e.target.value)}
                  rows={Math.max(10, codeLines.length + 2)}
                  spellCheck={false}
                  className="w-full flex-1 bg-[#131C18] p-4 font-mono text-sm leading-7 text-[#E2E8F0] focus:outline-none"
                />
              ) : (
                <div className="flex-1 overflow-x-auto py-3 font-mono text-[13.5px] leading-7">
                  {codeLines.map((lineText, idx) => {
                    const lineNo = idx + 1;
                    const isActive = currentStep.line === lineNo;
                    return (
                      <div
                        key={lineNo}
                        className={`flex items-start px-4 transition-colors ${
                          isActive
                            ? 'border-l-4 border-[#4ADE80] bg-[#1E3B2E] text-white'
                            : 'border-l-4 border-transparent text-[#CBD5E1]'
                        }`}
                      >
                        <span className="mr-4 w-6 shrink-0 select-none text-right text-xs text-[#64748B]">
                          {lineNo}
                        </span>
                        <span className="whitespace-pre">{lineText || ' '}</span>
                        {isActive && (
                          <span className="ml-auto shrink-0 pl-3 text-[10px] font-semibold uppercase text-[#4ADE80]">
                            Executing
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Playback Controls Footer */}
              <div className="space-y-2.5 border-t border-white/10 bg-[#0F1714] px-4 py-3">
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>
                    Step {stepIdx + 1} of {program.steps.length}: {currentStep.label}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-semibold uppercase ${
                      currentStep.status === 'completed'
                        ? 'bg-[#14532D] text-[#4ADE80]'
                        : 'bg-[#1E3A5F] text-[#93C5FD]'
                    }`}
                  >
                    {currentStep.status === 'completed' ? 'Completed' : 'Running'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#4ADE80] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx((i) => Math.max(0, i - 1));
                      }}
                      disabled={stepIdx === 0}
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#131C18] px-2.5 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-white/10 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (stepIdx >= program.steps.length - 1) setStepIdx(0);
                        setPlaying((p) => !p);
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-[#2D6BA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E6236]"
                    >
                      {playing ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                      {playing ? 'Pause' : stepIdx >= program.steps.length - 1 ? 'Replay' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx((i) => Math.min(program.steps.length - 1, i + 1));
                      }}
                      disabled={stepIdx >= program.steps.length - 1}
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#131C18] px-2.5 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-white/10 disabled:opacity-40"
                    >
                      Forward <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStepIdx(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-[#94A3B8] hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" /> Restart
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Step Explanation, Variables, Memory, Call Stack, Output */}
            <div className="min-w-0 space-y-4 lg:col-span-6">
              {/* Explanation Card */}
              <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6AA6DA]">
                  Line {currentStep.line} Explanation
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-text-primary">
                  {currentStep.explanation}
                </p>
              </div>

              {/* Variables Table */}
              <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-heading">
                  <Cpu className="h-3.5 w-3.5 text-[#2D6BA3]" /> Variable Inspector
                </h2>
                {currentStep.variables.length === 0 ? (
                  <p className="mt-2 text-xs text-text-muted">No active variables at this line yet.</p>
                ) : (
                  <div className="mt-2.5 overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-border-subtle text-[11px] text-text-muted">
                          <th className="py-1.5 pr-3">Name</th>
                          <th className="py-1.5 pr-3">Type</th>
                          <th className="py-1.5">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentStep.variables.map((v) => (
                          <tr
                            key={v.name}
                            className={`border-b border-border-subtle/50 ${
                              v.changed ? 'bg-[#DBE3E9] dark:bg-emerald-500/10' : ''
                            }`}
                          >
                            <td className="py-2 pr-3 font-semibold text-text-heading">{v.name}</td>
                            <td className="py-2 pr-3 text-text-muted">{v.type}</td>
                            <td className="py-2 text-text-primary">
                              {v.previousValue && (
                                <span className="mr-1.5 text-text-muted line-through">
                                  {v.previousValue}
                                </span>
                              )}
                              <span className={v.changed ? 'font-bold text-[#2D6BA3] dark:text-[#4ADE80]' : ''}>
                                {v.value}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Array / Sequence Highlight */}
              {currentStep.highlightArray && (
                <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-heading">
                    Sequence: {currentStep.highlightArray.name}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {currentStep.highlightArray.items.map((item, idx) => {
                      const active = currentStep.highlightArray?.activeIndex === idx;
                      return (
                        <div key={idx} className="flex flex-col items-center gap-1">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-lg border font-mono text-xs font-bold ${
                              active
                                ? 'border-[#2D6BA3] bg-[#2D6BA3] text-white'
                                : 'border-border-subtle bg-bg-primary text-text-primary'
                            }`}
                          >
                            {item}
                          </div>
                          <span className="font-mono text-[10px] text-text-muted">[{idx}]</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Call Stack */}
              {currentStep.callStack && currentStep.callStack.length > 0 && (
                <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-heading">
                    Call Stack (Active Frames)
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {currentStep.callStack.map((frame, i) => (
                      <div
                        key={i}
                        className={`rounded-lg border px-3 py-2 font-mono text-xs ${
                          frame.active
                            ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3]'
                            : 'border-border-subtle bg-bg-primary text-text-secondary'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold">
                            {frame.fnName}({frame.args})
                          </span>
                          {frame.returnValue && (
                            <span className="rounded bg-[#2D6BA3] px-1.5 py-0.5 text-[10px] text-white">
                              returns {frame.returnValue}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Conceptual Memory Diagram (Pointers / Structs) */}
              {currentStep.memory && currentStep.memory.length > 0 && (
                <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-text-heading">
                      Conceptual Memory Layout
                    </p>
                    <span className="text-[10px] text-text-muted">
                      Conceptual teaching addresses only
                    </span>
                  </div>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {currentStep.memory.map((cell) => (
                      <div
                        key={cell.address}
                        className={`rounded-lg border p-2.5 font-mono text-xs ${
                          cell.highlight
                            ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3]'
                            : 'border-border-subtle bg-bg-primary text-text-primary'
                        }`}
                      >
                        <div className="flex justify-between text-[10px] text-text-muted">
                          <span>addr: {cell.address}</span>
                          <span>{cell.label}</span>
                        </div>
                        <div className="mt-1 font-bold">{cell.value}</div>
                        {cell.pointsTo && (
                          <div className="mt-0.5 text-[10px] text-[#6AA6DA]">
                            points to → {cell.pointsTo}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Output Panel */}
              <div className="rounded-xl border border-white/10 bg-[#0F1714] p-4 text-[#E2E8F0]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Program Output
                </p>
                <pre className="mt-2 min-h-[44px] whitespace-pre-wrap font-mono text-xs text-[#4ADE80]">
                  {currentStep.output || '(no output printed yet)'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
