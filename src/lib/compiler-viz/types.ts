export type CompilerLanguage = 'python' | 'c' | 'cpp' | 'java' | 'javascript';

export type CompilerStageId =
  | 'lexical_analysis'
  | 'syntax_analysis'
  | 'semantic_analysis'
  | 'intermediate_representation'
  | 'code_optimization'
  | 'target_code_generation';

export const COMPILER_STAGES: readonly {
  id: CompilerStageId;
  order: number;
  shortTitle: string;
  title: string;
}[] = [
  {
    id: 'lexical_analysis',
    order: 1,
    shortTitle: 'Lexical',
    title: 'Stage 01 — Lexical Analysis',
  },
  {
    id: 'syntax_analysis',
    order: 2,
    shortTitle: 'Syntax / AST',
    title: 'Stage 02 — Syntax Analysis',
  },
  {
    id: 'semantic_analysis',
    order: 3,
    shortTitle: 'Semantic',
    title: 'Stage 03 — Semantic Analysis',
  },
  {
    id: 'intermediate_representation',
    order: 4,
    shortTitle: 'IR',
    title: 'Stage 04 — Intermediate Representation',
  },
  {
    id: 'code_optimization',
    order: 5,
    shortTitle: 'Optimize',
    title: 'Stage 05 — Code Optimization',
  },
  {
    id: 'target_code_generation',
    order: 6,
    shortTitle: 'Target Code',
    title: 'Stage 06 — Target Code Generation',
  },
] as const;

export type StageStatus = 'completed' | 'error' | 'blocked' | 'skipped';

export type ArtifactProvenance =
  | 'native-compiler'
  | 'parser-analyzer'
  | 'educational-abstraction';

export type CompilerErrorCategory =
  | 'lexical_error'
  | 'syntax_error'
  | 'semantic_error'
  | 'compilation_error'
  | 'runtime_error';

export interface SourceSpan {
  startLine: number;
  startCol: number;
  endLine: number;
  endCol: number;
}

export interface TokenArtifact {
  index: number;
  type: string;
  value: string;
  raw: string;
  span: SourceSpan;
  isKeyword?: boolean;
}

export interface AstNodeArtifact {
  id: string;
  type: string;
  label: string;
  detail?: string;
  span: SourceSpan | null;
  attributes: Record<string, string | number | boolean | null>;
  children: AstNodeArtifact[];
}

export interface SymbolArtifact {
  id: string;
  name: string;
  kind: 'variable' | 'parameter' | 'function' | 'class' | 'import' | 'constant';
  scope: string;
  scopeType: string;
  dataType?: string;
  flags: string[];
  line: number | null;
  referencedLines: number[];
}

export interface IrInstructionArtifact {
  id: string;
  index: number;
  block: string;
  opcode: string;
  operands: string;
  result?: string;
  text: string;
  span: SourceSpan | null;
  provenance: ArtifactProvenance;
}

export interface OptimizationDiffArtifact {
  id: string;
  passName: string;
  kind: 'constant_folding' | 'dead_code_elimination' | 'cse' | 'control_flow' | 'compiler_pass' | 'none';
  originalText: string;
  optimizedText: string;
  status: 'modified' | 'removed' | 'added' | 'unchanged';
  explanation: string;
  span: SourceSpan | null;
}

export interface TargetInstructionArtifact {
  id: string;
  offset: string;
  section: string;
  opcode: string;
  operand: string;
  text: string;
  span: SourceSpan | null;
  provenance: ArtifactProvenance;
}

export interface SourceMapping {
  artifactId: string;
  stage: CompilerStageId;
  span: SourceSpan;
  label: string;
}

export interface CompilerDiagnostic {
  category: CompilerErrorCategory;
  stage: CompilerStageId;
  message: string;
  beginnerExplanation: string;
  span: SourceSpan | null;
  rawDiagnostic: string;
}

export interface CompilerVizArtifacts {
  tokens: TokenArtifact[];
  ast: AstNodeArtifact | null;
  symbols: SymbolArtifact[];
  intermediateRepresentation: IrInstructionArtifact[];
  optimizations: OptimizationDiffArtifact[];
  targetCode: TargetInstructionArtifact[];
}

export interface CompilerVizEvent {
  executionId: string;
  language: CompilerLanguage;
  sourceHash: string;
  compilerVersion: string;
  stage: CompilerStageId;
  status: StageStatus;
  provenance: ArtifactProvenance;
  artifacts: CompilerVizArtifacts;
  sourceMappings: SourceMapping[];
  diagnostics: CompilerDiagnostic[];
  explanation: string;
  durationMs: number;
}

export interface CompilerPipelineResult {
  executionId: string;
  language: CompilerLanguage;
  sourceCode: string;
  sourceHash: string;
  compilerVersion: string;
  overallStatus: 'completed' | 'error';
  failedStage: CompilerStageId | null;
  stages: Record<CompilerStageId, CompilerVizEvent>;
  events: CompilerVizEvent[];
  diagnostics: CompilerDiagnostic[];
  totalDurationMs: number;
}

export function isCompilableLanguage(lang: string): lang is CompilerLanguage {
  return (
    lang === 'python' ||
    lang === 'c' ||
    lang === 'cpp' ||
    lang === 'java' ||
    lang === 'javascript'
  );
}

export function computeSourceHash(language: string, sourceCode: string): string {
  // Fast deterministic FNV-1a 64-bit hex fingerprint usable synchronously on both client & server
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${language}\n${sourceCode}`;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
