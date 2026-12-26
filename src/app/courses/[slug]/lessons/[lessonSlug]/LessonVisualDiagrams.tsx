'use client';

import React from 'react';
import { ArrowDown, ArrowRight, Box, Cpu, Database, Layers } from 'lucide-react';
import type {
  StructuredDiagramSpec,
  VariableBoxTransition,
  VisualTraceRow,
} from '@/types/database';

interface LessonVisualDiagramsProps {
  visualDiagram?: StructuredDiagramSpec;
  variableBoxes?: VariableBoxTransition[];
  traceTable?: VisualTraceRow[];
}

export function LessonVisualDiagrams({
  visualDiagram,
  variableBoxes,
  traceTable,
}: LessonVisualDiagramsProps) {
  if (
    !visualDiagram &&
    (!variableBoxes || variableBoxes.length === 0) &&
    (!traceTable || traceTable.length === 0)
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {visualDiagram && (
        <div className="rounded-lg border border-border-subtle bg-bg-primary p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-heading">
            {visualDiagram.kind === 'oop' ? (
              <Layers className="h-4 w-4 text-[#2D6BA3] dark:text-emerald-300" />
            ) : visualDiagram.kind === 'memory' ? (
              <Database className="h-4 w-4 text-[#245FA6]" />
            ) : (
              <Cpu className="h-4 w-4 text-[#6AA6DA] dark:text-emerald-300" />
            )}
            <span>{visualDiagram.title}</span>
          </div>

          {visualDiagram.kind === 'ipo' && (
            <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
              <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#245FA6]">
                  Input
                </p>
                <ul className="mt-1.5 space-y-1 font-mono text-xs text-text-primary">
                  {(visualDiagram.input ?? []).map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-center text-text-heading">
                <ArrowRight className="hidden h-5 w-5 md:block" />
                <ArrowDown className="h-5 w-5 md:hidden" />
              </div>

              <div className="rounded-lg border border-border-strong bg-bg-elevated p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-heading">
                  Process
                </p>
                <ul className="mt-1.5 space-y-1 font-mono text-xs text-text-primary">
                  {(visualDiagram.process ?? []).map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-center text-text-heading">
                <ArrowRight className="hidden h-5 w-5 md:block" />
                <ArrowDown className="h-5 w-5 md:hidden" />
              </div>

              <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#2D6BA3]">
                  Output
                </p>
                <ul className="mt-1.5 space-y-1 font-mono text-xs text-text-primary">
                  {(visualDiagram.output ?? []).map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {visualDiagram.kind === 'oop' && (
            <div className="mt-3 space-y-3">
              <div className="mx-auto max-w-md rounded-lg border border-[#2D6BA3] bg-bg-secondary p-3.5">
                <p className="border-b border-border-subtle pb-1.5 font-mono text-xs font-bold text-text-heading">
                  {visualDiagram.className ?? 'Class Blueprint'}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                      Attributes
                    </p>
                    <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-text-secondary">
                      {(visualDiagram.attributes ?? []).map((attr, idx) => (
                        <li key={idx}>{attr}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                      Methods
                    </p>
                    <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[#2D6BA3] dark:text-emerald-300">
                      {(visualDiagram.methods ?? []).map((method, idx) => (
                        <li key={idx}>{method}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {visualDiagram.children && visualDiagram.children.length > 0 && (
                <>
                  <div className="flex justify-center text-text-heading">
                    <ArrowDown className="h-5 w-5" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {visualDiagram.children.map((child, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border-strong bg-bg-secondary p-3"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-1">
                          <span className="font-mono text-xs font-bold text-text-primary">
                            {child.label}
                          </span>
                          <span className="rounded bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] uppercase text-text-heading">
                            {child.kind}
                          </span>
                        </div>
                        <ul className="mt-1.5 space-y-0.5 font-mono text-[11px] text-text-secondary">
                          {child.details.map((detail, dIdx) => (
                            <li key={dIdx}>• {detail}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {visualDiagram.kind === 'memory' && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
              {(visualDiagram.cells ?? []).map((cell, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border p-2.5 text-center font-mono ${
                    cell.highlight
                      ? 'border-[#2D6BA3] bg-bg-elevated ring-1 ring-[#2D6BA3]/25'
                      : 'border-border-subtle bg-bg-secondary'
                  }`}
                >
                  <p className="text-[10px] text-text-muted">{cell.address}</p>
                  <p className="mt-1 text-xs font-bold text-text-primary">{cell.value}</p>
                  <p className="mt-1 text-[10px] text-[#245FA6]">{cell.label}</p>
                </div>
              ))}
            </div>
          )}

          {visualDiagram.caption && (
            <p className="mt-3 text-xs text-text-muted">{visualDiagram.caption}</p>
          )}
        </div>
      )}

      {variableBoxes && variableBoxes.length > 0 && (
        <div className="rounded-lg border border-border-subtle bg-bg-primary p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-heading">
            <Box className="h-4 w-4 text-[#6AA6DA]" />
            <span>Variable Boxes (Before → After)</span>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {variableBoxes.map((vb, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-border-subtle bg-bg-secondary p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-bold text-text-heading">{vb.name}</code>
                  <span className="rounded bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
                    {vb.type}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 font-mono text-xs">
                  <span className="rounded border border-border-subtle bg-bg-primary px-2 py-0.5 text-text-muted">
                    {vb.before}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-text-heading" />
                  <span className="rounded border border-[#2D6BA3]/40 bg-bg-elevated px-2 py-0.5 font-semibold text-[#2D6BA3] dark:text-emerald-300">
                    {vb.after}
                  </span>
                </div>
                {vb.explanation && (
                  <p className="mt-1.5 text-[11px] text-text-secondary">{vb.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {traceTable && traceTable.length > 0 && (
        <div className="rounded-lg border border-border-subtle bg-bg-primary p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-heading">
            Step-by-Step Execution Tracing Table
          </p>
          <div className="mt-2.5 overflow-x-auto">
            <table className="w-full min-w-[440px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-1.5 pr-3 font-semibold">Step</th>
                  <th className="py-1.5 pr-3 font-semibold">Variable Values</th>
                  <th className="py-1.5 font-semibold">What Happens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {traceTable.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-3 font-mono font-semibold text-text-heading">
                      {row.step}
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-text-primary">
                      {Object.entries(row.variables)
                        .map(([k, v]) => `${k}=${String(v)}`)
                        .join(', ')}
                    </td>
                    <td className="py-2 text-text-secondary">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
