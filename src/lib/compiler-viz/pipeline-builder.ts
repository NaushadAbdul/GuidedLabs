import {
  COMPILER_STAGES,
  computeSourceHash,
  type ArtifactProvenance,
  type AstNodeArtifact,
  type CompilerDiagnostic,
  type CompilerLanguage,
  type CompilerPipelineResult,
  type CompilerStageId,
  type CompilerVizArtifacts,
  type CompilerVizEvent,
  type IrInstructionArtifact,
  type OptimizationDiffArtifact,
  type SourceMapping,
  type StageStatus,
  type SymbolArtifact,
  type TargetInstructionArtifact,
  type TokenArtifact,
} from './types';

export interface RawPipelineInput {
  executionId: string;
  language: CompilerLanguage;
  sourceCode: string;
  compilerVersion: string;
  tokens: TokenArtifact[];
  ast: AstNodeArtifact | null;
  symbols: SymbolArtifact[];
  ir: IrInstructionArtifact[];
  optimizations: OptimizationDiffArtifact[];
  targetCode: TargetInstructionArtifact[];
  failedStage: CompilerStageId | null;
  diagnostics: CompilerDiagnostic[];
  durationsMs?: Partial<Record<CompilerStageId, number>>;
  stageProvenance?: Partial<Record<CompilerStageId, ArtifactProvenance>>;
  stageExplanations?: Partial<Record<CompilerStageId, string>>;
}

function collectAstMappings(node: AstNodeArtifact | null, out: SourceMapping[]): void {
  if (!node) return;
  if (node.span) {
    out.push({
      artifactId: node.id,
      stage: 'syntax_analysis',
      span: node.span,
      label: node.label,
    });
  }
  for (const child of node.children) {
    collectAstMappings(child, out);
  }
}

export function buildCompilerPipelineResult(raw: RawPipelineInput): CompilerPipelineResult {
  const sourceHash = computeSourceHash(raw.language, raw.sourceCode);
  const failedOrder = raw.failedStage
    ? COMPILER_STAGES.find((s) => s.id === raw.failedStage)?.order ?? 99
    : 99;

  const emptyArtifacts = (): CompilerVizArtifacts => ({
    tokens: [],
    ast: null,
    symbols: [],
    intermediateRepresentation: [],
    optimizations: [],
    targetCode: [],
  });

  const events: CompilerVizEvent[] = [];
  const stageMap = {} as Record<CompilerStageId, CompilerVizEvent>;
  let totalDurationMs = 0;

  for (const stageSpec of COMPILER_STAGES) {
    const isFailed = stageSpec.id === raw.failedStage;
    const isBlocked = stageSpec.order > failedOrder;
    const status: StageStatus = isFailed ? 'error' : isBlocked ? 'blocked' : 'completed';
    const stageDiags = raw.diagnostics.filter((d) => d.stage === stageSpec.id);
    const durationMs = raw.durationsMs?.[stageSpec.id] ?? 0;
    totalDurationMs += durationMs;

    const artifacts = emptyArtifacts();
    const sourceMappings: SourceMapping[] = [];
    const provenance: ArtifactProvenance =
      raw.stageProvenance?.[stageSpec.id] ?? 'native-compiler';

    if (!isBlocked) {
      if (stageSpec.id === 'lexical_analysis') {
        artifacts.tokens = raw.tokens;
        for (const tok of raw.tokens) {
          sourceMappings.push({
            artifactId: `tok-${tok.index}`,
            stage: 'lexical_analysis',
            span: tok.span,
            label: `${tok.type}: ${tok.value}`,
          });
        }
      } else if (stageSpec.id === 'syntax_analysis') {
        artifacts.ast = raw.ast;
        collectAstMappings(raw.ast, sourceMappings);
      } else if (stageSpec.id === 'semantic_analysis') {
        artifacts.symbols = raw.symbols;
        for (const sym of raw.symbols) {
          if (sym.line) {
            sourceMappings.push({
              artifactId: sym.id,
              stage: 'semantic_analysis',
              span: {
                startLine: sym.line,
                startCol: 1,
                endLine: sym.line,
                endCol: Math.max(2, sym.name.length + 1),
              },
              label: `${sym.kind} ${sym.name} (${sym.scope})`,
            });
          }
        }
      } else if (stageSpec.id === 'intermediate_representation') {
        artifacts.intermediateRepresentation = raw.ir;
        for (const ir of raw.ir) {
          if (ir.span) {
            sourceMappings.push({
              artifactId: ir.id,
              stage: 'intermediate_representation',
              span: ir.span,
              label: ir.text,
            });
          }
        }
      } else if (stageSpec.id === 'code_optimization') {
        artifacts.optimizations = raw.optimizations;
        for (const opt of raw.optimizations) {
          if (opt.span) {
            sourceMappings.push({
              artifactId: opt.id,
              stage: 'code_optimization',
              span: opt.span,
              label: opt.passName,
            });
          }
        }
      } else if (stageSpec.id === 'target_code_generation') {
        artifacts.targetCode = raw.targetCode;
        for (const tgt of raw.targetCode) {
          if (tgt.span) {
            sourceMappings.push({
              artifactId: tgt.id,
              stage: 'target_code_generation',
              span: tgt.span,
              label: `${tgt.offset}: ${tgt.text}`,
            });
          }
        }
      }
    }

    let explanation = raw.stageExplanations?.[stageSpec.id] ?? '';
    if (!explanation) {
      if (isFailed) {
        explanation =
          stageDiags[0]?.beginnerExplanation ||
          stageDiags[0]?.message ||
          `${stageSpec.shortTitle} detected an error in your source code.`;
      } else if (isBlocked) {
        const failedTitle =
          COMPILER_STAGES.find((s) => s.id === raw.failedStage)?.shortTitle ?? 'an earlier stage';
        explanation = `Blocked because ${failedTitle} failed. Fix the error above and re-run to inspect this stage.`;
      } else {
        explanation = defaultStageExplanation(stageSpec.id, raw.language, artifacts);
      }
    }

    const evt: CompilerVizEvent = {
      executionId: raw.executionId,
      language: raw.language,
      sourceHash,
      compilerVersion: raw.compilerVersion,
      stage: stageSpec.id,
      status,
      provenance,
      artifacts,
      sourceMappings,
      diagnostics: stageDiags,
      explanation,
      durationMs,
    };

    events.push(evt);
    stageMap[stageSpec.id] = evt;
  }

  return {
    executionId: raw.executionId,
    language: raw.language,
    sourceCode: raw.sourceCode,
    sourceHash,
    compilerVersion: raw.compilerVersion,
    overallStatus: raw.failedStage ? 'error' : 'completed',
    failedStage: raw.failedStage,
    stages: stageMap,
    events,
    diagnostics: raw.diagnostics,
    totalDurationMs: Math.round(totalDurationMs * 100) / 100,
  };
}

function defaultStageExplanation(
  stage: CompilerStageId,
  language: CompilerLanguage,
  artifacts: CompilerVizArtifacts
): string {
  switch (stage) {
    case 'lexical_analysis':
      return `Tokenized source into ${artifacts.tokens.length} real lexical token(s).`;
    case 'syntax_analysis':
      return `Parsed token stream into a genuine ${language.toUpperCase()} Abstract Syntax Tree.`;
    case 'semantic_analysis':
      return `Extracted ${artifacts.symbols.length} symbol entry(ies) across program scopes.`;
    case 'intermediate_representation':
      return `Generated ${artifacts.intermediateRepresentation.length} intermediate instruction(s).`;
    case 'code_optimization': {
      const changed = artifacts.optimizations.filter((o) => o.status !== 'unchanged').length;
      return changed > 0
        ? `Observed ${changed} compiler optimization transformation(s).`
        : 'No applicable compile-time optimization transformation occurred for this source.';
    }
    case 'target_code_generation':
      return `Produced ${artifacts.targetCode.length} target instruction(s) for ${language.toUpperCase()}.`;
  }
}
