'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Loader2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AstTreeView } from './AstTreeView';
import {
  COMPILER_STAGES,
  type AstNodeArtifact,
  type CompilerDiagnostic,
  type CompilerPipelineResult,
  type CompilerStageId,
  type SourceSpan,
} from '@/lib/compiler-viz/types';

interface AnimationFrame {
  id: string;
  stage: CompilerStageId;
  title: string;
  inputText: string;
  outputText: string;
  explanation: string;
  span: SourceSpan | null;
  tokenIndex?: number;
  astNodeId?: string;
  symbolId?: string;
  irId?: string;
  optId?: string;
  targetId?: string;
  isError?: boolean;
}

function flattenAst(root: AstNodeArtifact | null, limit = 60): AstNodeArtifact[] {
  const out: AstNodeArtifact[] = [];
  if (!root) return out;
  const walk = (n: AstNodeArtifact) => {
    if (out.length >= limit) return;
    out.push(n);
    for (const c of n.children) walk(c);
  };
  walk(root);
  return out;
}

function buildDynamicFrames(pipeline: CompilerPipelineResult): AnimationFrame[] {
  const frames: AnimationFrame[] = [];

  // Stage 1: Lexical tokens
  const s1 = pipeline.stages.lexical_analysis;
  const lexTokens = s1.artifacts.tokens.filter(
    (t) => !['NL', 'NEWLINE', 'INDENT', 'DEDENT'].includes(t.type)
  );
  for (const tok of lexTokens.slice(0, 60)) {
    frames.push({
      id: `f-tok-${tok.index}`,
      stage: 'lexical_analysis',
      title: `Token #${tok.index + 1}: ${tok.type}`,
      inputText: JSON.stringify(tok.raw),
      outputText: `<${tok.type}, ${tok.value}>`,
      explanation: `Lexical scanner matched characters at L${tok.span.startLine}:${tok.span.startCol} as ${tok.type}.`,
      span: tok.span,
      tokenIndex: tok.index,
    });
  }
  if (s1.status === 'error' && s1.diagnostics[0]) {
    const d = s1.diagnostics[0];
    frames.push({
      id: 'f-lex-err',
      stage: 'lexical_analysis',
      title: 'Lexical Error Detected',
      inputText: d.rawDiagnostic,
      outputText: d.message,
      explanation: d.beginnerExplanation,
      span: d.span,
      isError: true,
    });
    return frames;
  }

  // Stage 2: Syntax AST
  const s2 = pipeline.stages.syntax_analysis;
  if (s2.status === 'completed' && s2.artifacts.ast) {
    for (const node of flattenAst(s2.artifacts.ast, 50)) {
      frames.push({
        id: `f-ast-${node.id}`,
        stage: 'syntax_analysis',
        title: `AST Node: ${node.label}`,
        inputText: node.detail || node.type,
        outputText: `${node.type} (${node.children.length} children)`,
        explanation: `Parser constructed ${node.label}${node.span ? ` covering lines ${node.span.startLine}–${node.span.endLine}` : ''}.`,
        span: node.span,
        astNodeId: node.id,
      });
    }
  } else if (s2.status === 'error' && s2.diagnostics[0]) {
    const d = s2.diagnostics[0];
    frames.push({
      id: 'f-syn-err',
      stage: 'syntax_analysis',
      title: 'Syntax Error Detected',
      inputText: d.rawDiagnostic,
      outputText: d.message,
      explanation: d.beginnerExplanation,
      span: d.span,
      isError: true,
    });
    return frames;
  }

  // Stage 3: Semantic symbols
  const s3 = pipeline.stages.semantic_analysis;
  if (s3.status === 'completed') {
    if (s3.artifacts.symbols.length === 0) {
      frames.push({
        id: 'f-sem-empty',
        stage: 'semantic_analysis',
        title: 'Semantic Scope Check',
        inputText: 'AST scopes',
        outputText: '0 user-declared symbols',
        explanation: s3.explanation,
        span: null,
      });
    } else {
      for (const sym of s3.artifacts.symbols.slice(0, 40)) {
        const span: SourceSpan | null = sym.line
          ? {
              startLine: sym.line,
              startCol: 1,
              endLine: sym.line,
              endCol: Math.max(2, sym.name.length + 1),
            }
          : null;
        frames.push({
          id: `f-sym-${sym.id}`,
          stage: 'semantic_analysis',
          title: `Symbol: ${sym.name}`,
          inputText: `${sym.kind} in scope "${sym.scope}"`,
          outputText: `${sym.dataType || sym.kind} [${sym.flags.join(', ') || 'scoped'}]`,
          explanation: `Resolved "${sym.name}" in ${sym.scopeType} scope "${sym.scope}"${sym.line ? ` (declared line ${sym.line})` : ''}.`,
          span,
          symbolId: sym.id,
        });
      }
    }
  } else if (s3.status === 'error' && s3.diagnostics[0]) {
    const d = s3.diagnostics[0];
    frames.push({
      id: 'f-sem-err',
      stage: 'semantic_analysis',
      title: 'Semantic Error Detected',
      inputText: d.rawDiagnostic,
      outputText: d.message,
      explanation: d.beginnerExplanation,
      span: d.span,
      isError: true,
    });
    return frames;
  }

  // Stage 4: IR
  const s4 = pipeline.stages.intermediate_representation;
  if (s4.status === 'completed') {
    for (const ir of s4.artifacts.intermediateRepresentation.slice(0, 50)) {
      frames.push({
        id: `f-ir-${ir.id}`,
        stage: 'intermediate_representation',
        title: `IR #${ir.index}: ${ir.opcode}`,
        inputText: ir.block,
        outputText: ir.text,
        explanation:
          ir.provenance === 'native-compiler'
            ? `Compiler lowered source into ${ir.text} inside ${ir.block}.`
            : `Educational IR lowering: ${ir.text} in ${ir.block}.`,
        span: ir.span,
        irId: ir.id,
      });
    }
  } else if (s4.status === 'error' && s4.diagnostics[0]) {
    const d = s4.diagnostics[0];
    frames.push({
      id: 'f-ir-err',
      stage: 'intermediate_representation',
      title: 'Compilation Error in IR Generation',
      inputText: d.rawDiagnostic,
      outputText: d.message,
      explanation: d.beginnerExplanation,
      span: d.span,
      isError: true,
    });
    return frames;
  }

  // Stage 5: Optimizations
  const s5 = pipeline.stages.code_optimization;
  if (s5.status === 'completed') {
    for (const opt of s5.artifacts.optimizations.slice(0, 30)) {
      frames.push({
        id: `f-opt-${opt.id}`,
        stage: 'code_optimization',
        title: opt.passName,
        inputText: opt.originalText,
        outputText: opt.optimizedText,
        explanation: opt.explanation,
        span: opt.span,
        optId: opt.id,
      });
    }
  }

  // Stage 6: Target Code
  const s6 = pipeline.stages.target_code_generation;
  if (s6.status === 'completed') {
    for (const tgt of s6.artifacts.targetCode.slice(0, 50)) {
      frames.push({
        id: `f-tgt-${tgt.id}`,
        stage: 'target_code_generation',
        title: `Target ${tgt.offset.trim()}: ${tgt.opcode}`,
        inputText: `${tgt.section} @ ${tgt.offset.trim()}`,
        outputText: tgt.text,
        explanation:
          tgt.provenance === 'native-compiler'
            ? `Target instruction "${tgt.text}" generated in ${tgt.section}.`
            : `Educational target instruction "${tgt.text}" in ${tgt.section}.`,
        span: tgt.span,
        targetId: tgt.id,
      });
    }
  } else if (s6.status === 'error' && s6.diagnostics[0]) {
    const d = s6.diagnostics[0];
    frames.push({
      id: 'f-tgt-err',
      stage: 'target_code_generation',
      title: 'Target Generation Error',
      inputText: d.rawDiagnostic,
      outputText: d.message,
      explanation: d.beginnerExplanation,
      span: d.span,
      isError: true,
    });
  }

  return frames;
}

function renderSourceWithHighlight(
  sourceCode: string,
  span: SourceSpan | null,
  isError?: boolean
) {
  const lines = sourceCode.replace(/\r\n/g, '\n').split('\n');
  const hlBg = isError
    ? 'bg-rose-500/35 ring-1 ring-rose-400 text-rose-100 rounded-[3px]'
    : 'bg-sky-500/35 ring-1 ring-sky-400 text-white rounded-[3px]';
  const lineTint = isError ? 'bg-rose-950/35' : 'bg-sky-950/30';

  return (
    <div className="font-mono text-[11.5px] leading-5 text-slate-200">
      {lines.map((lineText, idx) => {
        const lineNum = idx + 1;
        const active =
          span !== null && lineNum >= span.startLine && lineNum <= span.endLine;

        let content: React.ReactNode = lineText || ' ';
        if (active && span) {
          const sCol = lineNum === span.startLine ? Math.max(0, span.startCol - 1) : 0;
          const eCol =
            lineNum === span.endLine
              ? Math.min(lineText.length, Math.max(sCol + 1, span.endCol - 1))
              : lineText.length;

          if (lineText.length > 0 && sCol < lineText.length) {
            content = (
              <>
                <span>{lineText.slice(0, sCol)}</span>
                <mark className={`px-0.5 ${hlBg}`}>{lineText.slice(sCol, eCol)}</mark>
                <span>{lineText.slice(eCol)}</span>
              </>
            );
          } else {
            content = <mark className={`px-1 ${hlBg}`}>{lineText || ' '}</mark>;
          }
        }

        return (
          <div
            key={lineNum}
            className={`flex gap-2.5 px-2 py-0.5 ${active ? lineTint : ''}`}
          >
            <span className="w-6 shrink-0 select-none text-right text-[10px] text-slate-500">
              {lineNum}
            </span>
            <span className="min-w-0 whitespace-pre-wrap break-all">{content}</span>
          </div>
        );
      })}
    </div>
  );
}

export function CompilerPipelineBackface({
  pipeline,
  loading,
  error,
  sourceCode,
  languageLabel,
  onHighlightLine,
  onDoubleClickMousepad,
}: {
  pipeline: CompilerPipelineResult | null;
  loading: boolean;
  error: string | null;
  sourceCode: string;
  languageLabel: string;
  onHighlightLine?: (line: number | null) => void;
  onDoubleClickMousepad: () => void;
}) {
  const frames = useMemo(() => (pipeline ? buildDynamicFrames(pipeline) : []), [pipeline]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(650);
  const [manualStage, setManualStage] = useState<CompilerStageId | null>(null);
  const [manualSpan, setManualSpan] = useState<SourceSpan | null>(null);
  const [manualDetail, setManualDetail] = useState<{
    title: string;
    input: string;
    output: string;
    explanation: string;
  } | null>(null);
  const [selectedAstId, setSelectedAstId] = useState<string | null>(null);

  // Reset cursor whenever a genuinely new executionId / sourceHash completes
  useEffect(() => {
    setFrameIndex(0);
    setPlaying(false);
    setManualStage(null);
    setManualSpan(null);
    setManualDetail(null);
    setSelectedAstId(null);
  }, [pipeline?.executionId, pipeline?.sourceHash]);

  useEffect(() => {
    if (!playing || frames.length === 0) return;
    if (frameIndex >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setFrameIndex((i) => Math.min(frames.length - 1, i + 1));
      setManualStage(null);
      setManualSpan(null);
      setManualDetail(null);
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, frameIndex, frames.length, speedMs]);

  const activeFrame = frames[frameIndex] ?? null;
  const activeStageId: CompilerStageId =
    manualStage ?? activeFrame?.stage ?? 'lexical_analysis';
  const activeStageEvent = pipeline?.stages[activeStageId] ?? null;
  const activeSpan = manualSpan ?? activeFrame?.span ?? null;

  useEffect(() => {
    if (!onHighlightLine) return;
    onHighlightLine(activeSpan ? activeSpan.startLine : null);
  }, [activeSpan, onHighlightLine]);

  const completedStages = pipeline
    ? COMPILER_STAGES.filter((s) => pipeline.stages[s.id]?.status === 'completed').length
    : 0;

  const jumpToStage = (stageId: CompilerStageId) => {
    setPlaying(false);
    setManualStage(stageId);
    setManualSpan(null);
    setManualDetail(null);
    const firstIdx = frames.findIndex((f) => f.stage === stageId);
    if (firstIdx >= 0) {
      setFrameIndex(firstIdx);
    }
  };

  const stepStage = (dir: -1 | 1) => {
    const idx = COMPILER_STAGES.findIndex((s) => s.id === activeStageId);
    const next = Math.min(COMPILER_STAGES.length - 1, Math.max(0, idx + dir));
    jumpToStage(COMPILER_STAGES[next].id);
  };

  const selectArtifact = (params: {
    stage: CompilerStageId;
    title: string;
    input: string;
    output: string;
    explanation: string;
    span: SourceSpan | null;
    astId?: string;
  }) => {
    setPlaying(false);
    setManualStage(params.stage);
    setManualSpan(params.span);
    setManualDetail({
      title: params.title,
      input: params.input,
      output: params.output,
      explanation: params.explanation,
    });
    if (params.astId) setSelectedAstId(params.astId);
  };

  const detailTitle =
    manualDetail?.title ?? activeFrame?.title ?? activeStageId.replace(/_/g, ' ');
  const detailInput = manualDetail?.input ?? activeFrame?.inputText ?? 'Submitted source';
  const detailOutput =
    manualDetail?.output ??
    activeFrame?.outputText ??
    (activeStageEvent ? `${activeStageEvent.status.toUpperCase()}` : 'Pending');
  const detailExplanation =
    manualDetail?.explanation ??
    activeFrame?.explanation ??
    activeStageEvent?.explanation ??
    'Inspect any stage or press Play to step through real compilation artifacts.';

  const renderDiagnosticBanner = (diags: CompilerDiagnostic[]) => {
    if (diags.length === 0) return null;
    return (
      <div className="mb-3 space-y-2">
        {diags.map((d, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-100"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-rose-200">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                {d.category.replace('_', ' ').toUpperCase()} — {d.message}
              </span>
              {d.span && (
                <span className="rounded bg-rose-900/80 px-1.5 py-0.5 font-mono text-[10px]">
                  Line {d.span.startLine}, Col {d.span.startCol}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-rose-100/90">
              {d.beginnerExplanation}
            </p>
            <pre className="mt-1.5 overflow-x-auto rounded bg-black/40 px-2 py-1 font-mono text-[10px] text-rose-300">
              {d.rawDiagnostic}
            </pre>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0C1220] text-slate-100">
      {/* TOP SECTION: Progress, Language, Status, 6 Connected Stages */}
      <div className="shrink-0 border-b border-white/10 bg-[#10192D] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-white">
              <Cpu className="h-3 w-3" />
              {languageLabel}
            </span>
            <span className="font-semibold text-white">
              6-Stage Compilation Pipeline
            </span>
            {pipeline && (
              <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {pipeline.compilerVersion} • #{pipeline.sourceHash.slice(0, 8)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {loading ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                <Loader2 className="h-3 w-3 animate-spin" />
                Analyzing source...
              </span>
            ) : pipeline ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  pipeline.overallStatus === 'completed'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {pipeline.overallStatus === 'completed' ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {completedStages}/6 Stages •{' '}
                {pipeline.overallStatus === 'completed' ? 'Compiled' : 'Error Caught'}
              </span>
            ) : null}
          </div>
        </div>

        {/* Connected 6-Stage Stepper */}
        <div className="mt-2.5 flex items-center gap-1 overflow-x-auto pb-1">
          {COMPILER_STAGES.map((stage, i) => {
            const st = pipeline?.stages[stage.id]?.status ?? 'completed';
            const isSelected = activeStageId === stage.id;

            let pillStyle = 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10';
            if (st === 'error') {
              pillStyle = isSelected
                ? 'border-rose-400 bg-rose-600/35 text-white ring-1 ring-rose-400'
                : 'border-rose-500/40 bg-rose-950/50 text-rose-200';
            } else if (st === 'blocked' || st === 'skipped') {
              pillStyle = isSelected
                ? 'border-slate-500 bg-slate-800 text-slate-300'
                : 'border-white/10 bg-white/[0.02] text-slate-500';
            } else if (isSelected) {
              pillStyle = 'border-sky-400 bg-[#1D4ED8] text-white ring-1 ring-sky-400';
            } else {
              pillStyle =
                'border-emerald-500/35 bg-emerald-950/30 text-emerald-200 hover:bg-emerald-900/40';
            }

            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => jumpToStage(stage.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${pillStyle}`}
                >
                  <span className="font-mono text-[10px] opacity-80">0{stage.order}</span>
                  <span>{stage.shortTitle}</span>
                  {st === 'error' && <AlertTriangle className="h-3 w-3 text-rose-300" />}
                  {(st === 'blocked' || st === 'skipped') && (
                    <Ban className="h-3 w-3 text-slate-500" />
                  )}
                  {st === 'completed' && pipeline && (
                    <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                  )}
                </button>
                {i < COMPILER_STAGES.length - 1 && (
                  <ArrowRight
                    className={`h-3 w-3 shrink-0 transition ${
                      isSelected ? 'animate-pulse text-sky-400' : 'text-slate-600'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Animation & Navigation Controls */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={frames.length === 0}
              onClick={() => {
                setManualStage(null);
                setManualSpan(null);
                setManualDetail(null);
                if (frameIndex >= frames.length - 1) setFrameIndex(0);
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 font-semibold text-white transition hover:bg-sky-500 disabled:opacity-40"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              disabled={frames.length === 0}
              onClick={() => {
                setFrameIndex(0);
                setManualStage(null);
                setManualSpan(null);
                setManualDetail(null);
                setPlaying(true);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <RotateCcw className="h-3 w-3" />
              Replay
            </button>
            <button
              type="button"
              disabled={frameIndex <= 0}
              onClick={() => {
                setPlaying(false);
                setManualStage(null);
                setManualSpan(null);
                setManualDetail(null);
                setFrameIndex((i) => Math.max(0, i - 1));
              }}
              className="inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <ChevronLeft className="h-3 w-3" />
              Prev Op
            </button>
            <button
              type="button"
              disabled={frameIndex >= frames.length - 1}
              onClick={() => {
                setPlaying(false);
                setManualStage(null);
                setManualSpan(null);
                setManualDetail(null);
                setFrameIndex((i) => Math.min(frames.length - 1, i + 1));
              }}
              className="inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              Next Op
              <ChevronRight className="h-3 w-3" />
            </button>
            <span className="ml-1 font-mono text-[10px] text-slate-400">
              Op {frames.length > 0 ? frameIndex + 1 : 0}/{frames.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {([
              { label: '0.5x', ms: 1200 },
              { label: '1x', ms: 650 },
              { label: '2x', ms: 280 },
            ] as const).map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => setSpeedMs(sp.ms)}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  speedMs === sp.ms
                    ? 'bg-sky-600 text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {sp.label}
              </button>
            ))}
            <span className="mx-1 h-3 w-px bg-white/15" />
            <button
              type="button"
              onClick={() => stepStage(-1)}
              disabled={activeStageId === 'lexical_analysis'}
              className="rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              Prev Stage
            </button>
            <button
              type="button"
              onClick={() => stepStage(1)}
              disabled={activeStageId === 'target_code_generation'}
              className="rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              Next Stage
            </button>
          </div>
        </div>
      </div>

      {/* MAIN SECTION: Synchronized Source Panel (Left) + Dynamic Stage Artifacts (Right) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-12">
        {/* Source Echo with Exact Character Highlight */}
        <div className="flex min-h-[140px] flex-col border-b border-white/10 bg-[#090E1A] md:col-span-5 md:border-b-0 md:border-r">
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-300">
            <span>Submitted Source Code</span>
            {activeSpan && (
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                L{activeSpan.startLine}:{activeSpan.startCol}
              </span>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-auto py-2">
            {renderSourceWithHighlight(sourceCode, activeSpan, activeFrame?.isError)}
          </div>
        </div>

        {/* Dynamic Stage Visualizer */}
        <div className="flex min-h-0 flex-col overflow-hidden md:col-span-7">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0F172A] px-3 py-1.5 text-xs">
            <span className="font-display font-bold text-white">
              {COMPILER_STAGES.find((s) => s.id === activeStageId)?.title}
            </span>
            {activeStageEvent && (
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  activeStageEvent.provenance === 'native-compiler'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : activeStageEvent.provenance === 'parser-analyzer'
                      ? 'bg-sky-500/15 text-sky-300'
                      : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {activeStageEvent.provenance === 'native-compiler'
                  ? 'Genuine Compiler Output'
                  : activeStageEvent.provenance === 'parser-analyzer'
                    ? 'Real Parser / Analyzer'
                    : 'Educational Abstraction'}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            {!error && !pipeline && loading && (
              <div className="flex h-full items-center justify-center py-8 text-xs text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-sky-400" />
                Running static compiler analysis on your code...
              </div>
            )}

            {pipeline && activeStageEvent && (
              <>
                {renderDiagnosticBanner(activeStageEvent.diagnostics)}

                {activeStageEvent.status === 'blocked' ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 text-center text-xs text-slate-400">
                    <Ban className="mx-auto mb-2 h-6 w-6 text-slate-500" />
                    <p className="font-semibold text-slate-200">Stage Blocked</p>
                    <p className="mt-1">{activeStageEvent.explanation}</p>
                  </div>
                ) : activeStageId === 'lexical_analysis' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {activeStageEvent.artifacts.tokens.map((tok) => {
                      const active = activeFrame?.tokenIndex === tok.index;
                      return (
                        <button
                          key={tok.index}
                          type="button"
                          onClick={() =>
                            selectArtifact({
                              stage: 'lexical_analysis',
                              title: `Token #${tok.index + 1}: ${tok.type}`,
                              input: JSON.stringify(tok.raw),
                              output: `<${tok.type}, ${tok.value}>`,
                              explanation: `Recognized ${tok.type} token "${tok.value}" at line ${tok.span.startLine}, column ${tok.span.startCol}.`,
                              span: tok.span,
                            })
                          }
                          className={`flex flex-col items-start rounded-lg border px-2 py-1 text-left font-mono text-[11px] transition ${
                            active
                              ? 'scale-[1.03] border-sky-400 bg-sky-600/35 text-white ring-1 ring-sky-400'
                              : tok.isKeyword
                                ? 'border-indigo-400/35 bg-indigo-950/50 text-indigo-200 hover:border-indigo-300'
                                : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/30'
                          }`}
                        >
                          <span className="text-[9px] font-bold uppercase text-sky-300">
                            {tok.type}
                          </span>
                          <span className="max-w-[160px] truncate">{tok.value}</span>
                          <span className="text-[9px] text-slate-400">
                            L{tok.span.startLine}:{tok.span.startCol}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : activeStageId === 'syntax_analysis' && activeStageEvent.artifacts.ast ? (
                  <AstTreeView
                    root={activeStageEvent.artifacts.ast}
                    selectedId={selectedAstId ?? activeFrame?.astNodeId ?? null}
                    onSelectNode={(node, span) =>
                      selectArtifact({
                        stage: 'syntax_analysis',
                        title: `AST Node: ${node.label}`,
                        input: node.detail || node.type,
                        output: `${node.type} (${node.children.length} children)`,
                        explanation: `AST node "${node.label}" parsed from source${span ? ` at line ${span.startLine}, col ${span.startCol}` : ''}.`,
                        span,
                        astId: node.id,
                      })
                    }
                  />
                ) : activeStageId === 'semantic_analysis' ? (
                  activeStageEvent.artifacts.symbols.length === 0 ? (
                    <p className="text-xs text-slate-400">{activeStageEvent.explanation}</p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="py-1.5 pr-2">Identifier</th>
                          <th className="py-1.5 pr-2">Kind</th>
                          <th className="py-1.5 pr-2">Scope</th>
                          <th className="py-1.5 pr-2">Type / Flags</th>
                          <th className="py-1.5">Line</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                        {activeStageEvent.artifacts.symbols.map((sym) => {
                          const active = activeFrame?.symbolId === sym.id;
                          return (
                            <tr
                              key={sym.id}
                              onClick={() =>
                                selectArtifact({
                                  stage: 'semantic_analysis',
                                  title: `Symbol: ${sym.name}`,
                                  input: `${sym.kind} in ${sym.scope}`,
                                  output: `${sym.dataType || sym.kind} [${sym.flags.join(', ')}]`,
                                  explanation: `Symbol "${sym.name}" in ${sym.scopeType} scope "${sym.scope}". Referenced lines: ${sym.referencedLines.join(', ') || 'none'}.`,
                                  span: sym.line
                                    ? {
                                        startLine: sym.line,
                                        startCol: 1,
                                        endLine: sym.line,
                                        endCol: sym.name.length + 1,
                                      }
                                    : null,
                                })
                              }
                              className={`cursor-pointer transition ${
                                active ? 'bg-sky-600/30 text-white' : 'hover:bg-white/5'
                              }`}
                            >
                              <td className="py-1.5 pr-2 font-semibold text-sky-300">{sym.name}</td>
                              <td className="py-1.5 pr-2 text-slate-300">{sym.kind}</td>
                              <td className="py-1.5 pr-2 text-slate-300">{sym.scope}</td>
                              <td className="py-1.5 pr-2 text-slate-400">
                                {sym.dataType ? `${sym.dataType} • ` : ''}
                                {sym.flags.join(', ') || '—'}
                              </td>
                              <td className="py-1.5 text-slate-400">{sym.line ?? '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )
                ) : activeStageId === 'intermediate_representation' ? (
                  <div className="space-y-1 font-mono text-[11px]">
                    {activeStageEvent.artifacts.intermediateRepresentation.map((ir) => {
                      const active = activeFrame?.irId === ir.id;
                      return (
                        <button
                          key={ir.id}
                          type="button"
                          onClick={() =>
                            selectArtifact({
                              stage: 'intermediate_representation',
                              title: `IR #${ir.index}: ${ir.opcode}`,
                              input: ir.block,
                              output: ir.text,
                              explanation: `Intermediate instruction "${ir.text}" in block ${ir.block}.`,
                              span: ir.span,
                            })
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1 text-left transition ${
                            active
                              ? 'border-sky-400 bg-sky-600/30 text-white'
                              : 'border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/5'
                          }`}
                        >
                          <span className="text-slate-400">[{ir.block}]</span>
                          <span className="flex-1 truncate text-sky-200">{ir.text}</span>
                          {ir.span && (
                            <span className="text-[10px] text-slate-400">
                              L{ir.span.startLine}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : activeStageId === 'code_optimization' ? (
                  <div className="space-y-2">
                    {activeStageEvent.artifacts.optimizations.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          selectArtifact({
                            stage: 'code_optimization',
                            title: opt.passName,
                            input: opt.originalText,
                            output: opt.optimizedText,
                            explanation: opt.explanation,
                            span: opt.span,
                          })
                        }
                        className="block w-full rounded-xl border border-white/15 bg-white/[0.04] p-3 text-left text-xs transition hover:border-sky-400/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{opt.passName}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                              opt.status === 'modified'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : opt.status === 'removed'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {opt.status}
                          </span>
                        </div>
                        <div className="mt-2 grid gap-2 font-mono text-[11px] sm:grid-cols-2">
                          <div className="rounded bg-rose-950/30 p-2 text-rose-200">
                            <span className="block text-[9px] uppercase text-rose-400">Original</span>
                            {opt.originalText}
                          </div>
                          <div className="rounded bg-emerald-950/30 p-2 text-emerald-200">
                            <span className="block text-[9px] uppercase text-emerald-400">
                              Optimized
                            </span>
                            {opt.optimizedText}
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] text-slate-300">{opt.explanation}</p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1 font-mono text-[11px]">
                    {activeStageEvent.artifacts.targetCode.map((tgt) => {
                      const active = activeFrame?.targetId === tgt.id;
                      return (
                        <button
                          key={tgt.id}
                          type="button"
                          onClick={() =>
                            selectArtifact({
                              stage: 'target_code_generation',
                              title: `Target ${tgt.offset.trim()}: ${tgt.opcode}`,
                              input: `${tgt.section} @ ${tgt.offset.trim()}`,
                              output: tgt.text,
                              explanation: activeStageEvent.explanation,
                              span: tgt.span,
                            })
                          }
                          className={`flex w-full items-center gap-2 rounded-md border px-2.5 py-1 text-left transition ${
                            active
                              ? 'border-sky-400 bg-sky-600/30 text-white'
                              : 'border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/5'
                          }`}
                        >
                          <span className="w-10 shrink-0 text-right text-slate-500">
                            {tgt.offset.trim()}
                          </span>
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">
                            {tgt.section}
                          </span>
                          <span className="flex-1 truncate text-emerald-200">{tgt.text}</span>
                          {tgt.span && (
                            <span className="text-[10px] text-slate-400">
                              L{tgt.span.startLine}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* DETAIL SECTION: Input / Output / Explanation / Source Mapping */}
      <div className="shrink-0 border-t border-white/10 bg-[#10192D] px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-sky-300">{detailTitle}</span>
          {activeSpan && (
            <span className="font-mono text-[10px] text-slate-400">
              Source Map: L{activeSpan.startLine}:{activeSpan.startCol} &rarr; L
              {activeSpan.endLine}:{activeSpan.endCol}
            </span>
          )}
        </div>
        <div className="mt-1 grid gap-2 font-mono text-[10.5px] sm:grid-cols-2">
          <div className="truncate rounded bg-black/30 px-2 py-1 text-slate-300">
            <span className="text-slate-500">Input: </span>
            {detailInput}
          </div>
          <div className="truncate rounded bg-black/30 px-2 py-1 text-emerald-300">
            <span className="text-slate-500">Output: </span>
            {detailOutput}
          </div>
        </div>
        <p className="mt-1 text-[11px] text-slate-300">{detailExplanation}</p>
      </div>

      {/* MOUSEPAD STRIP (Double-click to flip back to editor) */}
      <div
        role="button"
        tabIndex={0}
        onDoubleClick={onDoubleClickMousepad}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onDoubleClickMousepad();
        }}
        title="Double-click mousepad to return to compiler editor"
        className="flex shrink-0 cursor-pointer select-none items-center justify-between border-t border-sky-500/30 bg-[#0B1528] px-3 py-1.5 text-[11px] text-sky-200 transition hover:bg-[#11203B]"
      >
        <span className="font-mono font-semibold">Compiler Mousepad</span>
        <span className="text-[10.5px] text-slate-300">
          Double-click mousepad to flip back to code editor
        </span>
      </div>
    </div>
  );
}
