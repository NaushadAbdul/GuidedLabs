'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  Info,
  MapPin,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  CodeSenseDifficulty,
  CodeSenseErrorEntry,
  CodeSenseReport,
} from '@/lib/execution/codesense';

const CATEGORY_COLORS: Record<string, string> = {
  Warnings: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  'Logical Errors': 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  'Input Errors': 'border-sky-500/40 bg-sky-500/15 text-sky-300',
};

function getBadgeStyle(entry: CodeSenseErrorEntry) {
  return (
    CATEGORY_COLORS[entry.category] ??
    'border-rose-500/40 bg-rose-500/15 text-rose-300'
  );
}

export function CodeSensePanel({ report }: { report: CodeSenseReport }) {
  const [difficulty, setDifficulty] = useState<CodeSenseDifficulty>('beginner');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showTech, setShowTech] = useState(false);

  if (!report.errors.length) return null;

  const active = report.errors[Math.min(selectedIdx, report.errors.length - 1)];
  const level = active.levels[difficulty];

  return (
    <div className="space-y-3 rounded-lg border border-[#303642] bg-[#1F242D] p-3.5 font-sans text-xs text-[#E5E7EB]">
      {/* Header Row: CodeSense Branding + Error Selector + Difficulty Switcher (Default Beginner) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D333F] pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#93C5FD]">
            <Sparkles className="h-3.5 w-3.5" />
            CodeSense
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getBadgeStyle(
              active
            )}`}
          >
            {active.category}
          </span>
          {active.secondaryCategories?.map((cat) => (
            <span
              key={cat}
              className="rounded-full border border-[#3B4252] bg-[#282E3A] px-2 py-0.5 text-[10px] font-medium text-[#CBD5E1]"
            >
              {cat}
            </span>
          ))}
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              active.resolved
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-white/10 text-[#CBD5E1]'
            }`}
          >
            {active.resolved ? 'Resolved' : 'Unresolved'}
          </span>
        </div>

        {/* Difficulty Switcher */}
        <div
          className="flex items-center rounded-lg border border-[#323846] bg-[#171A21] p-0.5"
          role="group"
          aria-label="Explanation difficulty level"
        >
          {(['beginner', 'intermediate', 'advanced'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setDifficulty(mode)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize transition ${
                difficulty === mode
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Individual Error Tabs when multiple distinct diagnostics exist */}
      {report.errors.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {report.errors.map((err, idx) => (
            <button
              key={err.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                idx === selectedIdx
                  ? 'border-[#60A5FA] bg-[#2563EB]/20 text-white'
                  : 'border-[#323846] bg-[#181B22] text-[#94A3B8] hover:text-white'
              }`}
            >
              {err.severity === 'warning' ? (
                <AlertTriangle className="h-3 w-3 text-amber-400" />
              ) : (
                <ShieldAlert className="h-3 w-3 text-rose-400" />
              )}
              <span>
                #{idx + 1} {idx === 0 ? 'Root Issue' : err.category.replace(/ Errors?$/, '')}
              </span>
            </button>
          ))}
          {report.groupedCascadingCount && (
            <span className="text-[10px] text-[#94A3B8]">
              +{report.groupedCascadingCount} secondary cascading notice(s) grouped
            </span>
          )}
        </div>
      )}

      {/* 2. Error Title & 3. Error Location (only if confirmed) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-white">{active.title}</h4>
        {active.location && (
          <span className="inline-flex items-center gap-1 rounded-md border border-[#3B4252] bg-[#262B36] px-2 py-0.5 font-mono text-[11px] text-[#FCD34D]">
            <MapPin className="h-3 w-3" />
            {active.location.label}
          </span>
        )}
      </div>

      {/* 4. What Happened? / 5. Why Did It Happen? / 6. How Can You Fix It? */}
      <div className="space-y-2.5 text-[12px] leading-relaxed">
        <div>
          <p className="font-semibold text-[#93C5FD]">What Happened?</p>
          <p className="mt-0.5 text-[#E2E8F0]">{level.whatHappened}</p>
        </div>

        <div>
          <p className="font-semibold text-[#93C5FD]">Why Did It Happen?</p>
          <p className="mt-0.5 text-[#E2E8F0]">{level.whyItHappened}</p>
          {active.uncertaintyNote && (
            <p className="mt-1 flex items-start gap-1.5 rounded bg-[#282D38] px-2.5 py-1.5 text-[11px] text-[#FDE68A]">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              <span>{active.uncertaintyNote}</span>
            </p>
          )}
        </div>

        <div>
          <p className="flex items-center gap-1.5 font-semibold text-[#86EFAC]">
            <Wrench className="h-3.5 w-3.5" />
            How Can You Fix It?
          </p>
          <p className="mt-0.5 text-[#E2E8F0]">{level.howToFix}</p>
          {active.alternativeHints && active.alternativeHints.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#CBD5E1]">
              {active.alternativeHints.map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 7. Suggested Corrected Code (only shown when unambiguous & safe) */}
      {active.suggestedCode && (
        <div className="overflow-hidden rounded-md border border-emerald-500/30 bg-[#151921]">
          <div className="flex items-center justify-between border-b border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
            <span className="inline-flex items-center gap-1">
              <Code2 className="h-3 w-3" /> Suggested Corrected Code
            </span>
            <span className="font-normal text-emerald-200/80">
              Reference only — your code is unchanged
            </span>
          </div>
          <pre className="overflow-x-auto p-2.5 font-mono text-[11px] leading-5 text-[#E2E8F0]">
            <code>{active.suggestedCode}</code>
          </pre>
        </div>
      )}

      {/* 8. Related Learning Concept */}
      <div className="rounded-md border border-[#2E3543] bg-[#191D25] p-2.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C4B5FD]">
          <BookOpen className="h-3.5 w-3.5" />
          Concept: {active.learningConcept.name}
        </p>
        <p className="mt-1 text-[11px] text-[#CBD5E1]">{active.learningConcept.summary}</p>
        {active.learningConcept.example && (
          <pre className="mt-1.5 overflow-x-auto rounded bg-[#12151B] px-2 py-1.5 font-mono text-[11px] text-[#93C5FD]">
            <code>{active.learningConcept.example}</code>
          </pre>
        )}
        <p className="mt-1 text-[10px] text-[#94A3B8]">
          Review topic: {active.learningConcept.reviewTopic}
        </p>
      </div>

      {/* 9. Technical Details (Sanitized Original Diagnostic) */}
      <div className="border-t border-[#2D333F] pt-2">
        <button
          type="button"
          onClick={() => setShowTech((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#94A3B8] hover:text-white"
        >
          {showTech ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
          Technical Details (Original Diagnostic)
        </button>
        {showTech && (
          <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-[#13161C] p-2.5 font-mono text-[11px] leading-5 text-[#FCA5A5]">
            {active.technicalDetails}
          </pre>
        )}
      </div>
    </div>
  );
}
