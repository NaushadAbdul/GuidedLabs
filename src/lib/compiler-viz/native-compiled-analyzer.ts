import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseCLikeAstAndSymbols, tokenizeCLike } from './clike-parser';
import { buildCompilerPipelineResult } from './pipeline-builder';
import type {
  ArtifactProvenance,
  CompilerDiagnostic,
  CompilerLanguage,
  CompilerPipelineResult,
  CompilerStageId,
  IrInstructionArtifact,
  TargetInstructionArtifact,
} from './types';

type CLikeLang = Extract<CompilerLanguage, 'c' | 'cpp' | 'java'>;

function execTool(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs = 5000
): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`${cmd} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on('data', (d: Buffer) => {
      stdout += d.toString('utf8');
    });
    child.stderr.on('data', (d: Buffer) => {
      stderr += d.toString('utf8');
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

function parseGccDiagnostics(stderr: string, filename: string): CompilerDiagnostic[] {
  const diags: CompilerDiagnostic[] = [];
  const escaped = filename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lineRe = new RegExp(`(?:^|\\n)(?:.*${escaped}:)?(\\d+):(\\d+):\\s*(fatal error|error):\\s*(.+)`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(stderr)) !== null) {
    const line = Math.max(1, Number(m[1]));
    const col = Math.max(1, Number(m[2]));
    const msg = m[4].trim();
    const isSyntax = /expected|before|parse|stray|unterminated/i.test(msg);
    diags.push({
      category: isSyntax ? 'syntax_error' : 'semantic_error',
      stage: isSyntax ? 'syntax_analysis' : 'semantic_analysis',
      message: msg,
      beginnerExplanation: isSyntax
        ? `Check syntax near line ${line}, column ${col}: ${msg}`
        : `Compiler semantic check flagged line ${line}, column ${col}: ${msg}`,
      span: { startLine: line, startCol: col, endLine: line, endCol: col + 1 },
      rawDiagnostic: m[0].trim(),
    });
  }
  return diags;
}

function parseAssemblyLines(asmText: string, maxLines = 120): TargetInstructionArtifact[] {
  const lines = asmText.replace(/\r\n/g, '\n').split('\n');
  const out: TargetInstructionArtifact[] = [];
  let section = '.text';
  let currentLine: number | null = null;

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // DWARF .loc directive: .loc <fileNo> <lineNo> <col>
    const locMatch = trimmed.match(/^\.loc\s+\d+\s+(\d+)/);
    if (locMatch) {
      currentLine = Number(locMatch[1]);
      continue;
    }

    if (trimmed.startsWith('.')) {
      if (/^\.(text|data|rodata)/.test(trimmed)) section = trimmed.split(/\s+/)[0];
      continue;
    }
    if (trimmed.endsWith(':')) {
      section = trimmed.slice(0, -1);
      continue;
    }

    const clean = trimmed.split('#')[0].split('//')[0].trim();
    if (!clean) continue;
    const spaceIdx = clean.search(/\s/);
    const opcode = spaceIdx === -1 ? clean : clean.slice(0, spaceIdx);
    const operand = spaceIdx === -1 ? '' : clean.slice(spaceIdx + 1).trim();

    out.push({
      id: `asm-${out.length + 1}`,
      offset: String(out.length * 4).padStart(4, '0'),
      section,
      opcode,
      operand,
      text: clean,
      span: currentLine
        ? { startLine: currentLine, startCol: 1, endLine: currentLine, endCol: 1 }
        : null,
      provenance: 'native-compiler',
    });

    if (out.length >= maxLines) break;
  }
  return out;
}

function parseJavacDiagnostics(stderr: string, filename: string): CompilerDiagnostic[] {
  const diags: CompilerDiagnostic[] = [];
  const escaped = filename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|\\n).*${escaped}:(\\d+):\\s*error:\\s*(.+)`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(stderr)) !== null) {
    const line = Math.max(1, Number(m[1]));
    const msg = m[2].trim();
    const isSyntax = /';' expected|illegal start|reached end of file|unclosed/i.test(msg);
    diags.push({
      category: isSyntax ? 'syntax_error' : 'semantic_error',
      stage: isSyntax ? 'syntax_analysis' : 'semantic_analysis',
      message: msg,
      beginnerExplanation: `javac reported on line ${line}: ${msg}`,
      span: { startLine: line, startCol: 1, endLine: line, endCol: 2 },
      rawDiagnostic: m[0].trim(),
    });
  }
  return diags;
}

function parseJavapBytecode(javapOutput: string): {
  ir: IrInstructionArtifact[];
  target: TargetInstructionArtifact[];
} {
  const lines = javapOutput.replace(/\r\n/g, '\n').split('\n');
  const ir: IrInstructionArtifact[] = [];
  const target: TargetInstructionArtifact[] = [];
  let section = 'Main';
  let inCode = false;
  let lineMap: Record<number, number> = {};

  // First pass maps bytecode offset -> source line from LineNumberTable blocks
  const parsedInstrs: {
    section: string;
    bcOffset: number;
    opcode: string;
    operand: string;
    text: string;
  }[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed === 'Code:') {
      inCode = true;
      continue;
    }
    if (trimmed === 'LineNumberTable:') {
      inCode = false;
      lineMap = {};
      for (let j = idx + 1; j < lines.length; j++) {
        const lMatch = lines[j].trim().match(/^line\s+(\d+):\s*(\d+)/);
        if (!lMatch) break;
        lineMap[Number(lMatch[2])] = Number(lMatch[1]);
        idx = j;
      }
      // Attach source lines retroactively to instructions in this method section
      let activeSrcLine: number | null = null;
      for (const item of target) {
        if (item.section !== section) continue;
        const offNum = Number(item.offset.trim());
        if (lineMap[offNum] !== undefined) activeSrcLine = lineMap[offNum];
        if (activeSrcLine !== null) {
          item.span = {
            startLine: activeSrcLine,
            startCol: 1,
            endLine: activeSrcLine,
            endCol: 1,
          };
        }
      }
      for (const item of ir) {
        if (item.block !== section) continue;
        const matchingTarget = target.find((t) => t.id === item.id.replace('ir-', 'tgt-'));
        if (matchingTarget?.span) item.span = matchingTarget.span;
      }
      continue;
    }

    if (!trimmed.startsWith('stack=') && !/^\d+:/.test(trimmed) && /\(.*\);?$/.test(trimmed)) {
      inCode = false;
      section = trimmed.replace(/\s*\{$/, '').replace(/;$/, '');
      continue;
    }

    if (inCode) {
      const m = trimmed.match(/^(\d+):\s+([a-zA-Z0-9_]+)(?:\s+(.*))?$/);
      if (m) {
        const off = Number(m[1]);
        const opcode = m[2];
        const operand = (m[3] || '').trim();
        const text = `${opcode} ${operand}`.trim();
        const n = parsedInstrs.length + 1;
        parsedInstrs.push({ section, bcOffset: off, opcode, operand, text });
        ir.push({
          id: `ir-${n}`,
          index: n,
          block: section,
          opcode,
          operands: operand,
          text,
          span: null,
          provenance: 'native-compiler',
        });
        target.push({
          id: `tgt-${n}`,
          offset: String(off).padStart(4, ' '),
          section,
          opcode,
          operand,
          text,
          span: null,
          provenance: 'native-compiler',
        });
      }
    }
  }

  return { ir, target };
}

export async function analyzeNativeCompiledSource(
  language: CLikeLang,
  sourceCode: string,
  executionId?: string
): Promise<CompilerPipelineResult> {
  const id = executionId || `exec_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const t0 = performance.now();
  const lex = tokenizeCLike(sourceCode, language);
  const tLex = Math.round((performance.now() - t0) * 100) / 100;

  if (lex.error) {
    return buildCompilerPipelineResult({
      executionId: id,
      language,
      sourceCode,
      compilerVersion: `${language.toUpperCase()} Lexer`,
      tokens: lex.tokens,
      ast: null,
      symbols: [],
      ir: [],
      optimizations: [],
      targetCode: [],
      failedStage: 'lexical_analysis',
      diagnostics: [lex.error],
      durationsMs: { lexical_analysis: tLex },
      stageProvenance: { lexical_analysis: 'parser-analyzer' },
    });
  }

  const t1 = performance.now();
  const parsed = parseCLikeAstAndSymbols(lex.tokens, language);
  const tSyn = Math.round((performance.now() - t1) * 100) / 100;

  if (parsed.syntaxError) {
    return buildCompilerPipelineResult({
      executionId: id,
      language,
      sourceCode,
      compilerVersion: `${language.toUpperCase()} Parser`,
      tokens: lex.tokens,
      ast: null,
      symbols: parsed.symbols,
      ir: [],
      optimizations: [],
      targetCode: [],
      failedStage: 'syntax_analysis',
      diagnostics: [parsed.syntaxError],
      durationsMs: { lexical_analysis: tLex, syntax_analysis: tSyn },
      stageProvenance: {
        lexical_analysis: 'parser-analyzer',
        syntax_analysis: 'parser-analyzer',
      },
    });
  }

  // Attempt native compiler verification (GCC/G++ for C/C++, javac/javap for Java) in isolated temp dir
  let compilerVersion = `${language.toUpperCase()} Parser (Serverless Fallback)`;
  let nativeFailedStage: CompilerStageId | null = null;
  let nativeDiags: CompilerDiagnostic[] = [];
  let ir = parsed.ir;
  let optimizations = parsed.optimizations;
  let targetCode = parsed.target;
  const provenance: Partial<Record<CompilerStageId, ArtifactProvenance>> = {
    lexical_analysis: 'parser-analyzer',
    syntax_analysis: 'parser-analyzer',
    semantic_analysis: 'parser-analyzer',
    intermediate_representation: 'educational-abstraction',
    code_optimization: 'educational-abstraction',
    target_code_generation: 'educational-abstraction',
  };

  let tmpDir: string | null = null;
  try {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codequest-cviz-'));

    if (language === 'c' || language === 'cpp') {
      const bin = language === 'cpp' ? 'g++' : 'gcc';
      const file = language === 'cpp' ? 'main.cpp' : 'main.c';
      await fs.writeFile(path.join(tmpDir, file), sourceCode, 'utf8');

      const ver = await execTool(bin, ['--version'], tmpDir, 2500).catch(() => null);
      if (ver && ver.code === 0) {
        compilerVersion = ver.stdout.split(/\r?\n/)[0]?.trim() || bin.toUpperCase();
        const check = await execTool(bin, ['-fsyntax-only', '-Wall', file], tmpDir, 4500);
        if (check.code !== 0) {
          const diags = parseGccDiagnostics(check.stderr, file);
          nativeDiags =
            diags.length > 0
              ? diags
              : [
                  {
                    category: 'compilation_error',
                    stage: 'semantic_analysis',
                    message: check.stderr.split(/\r?\n/)[0] || `${bin} compilation failed.`,
                    beginnerExplanation: check.stderr.trim().slice(0, 400),
                    span: null,
                    rawDiagnostic: check.stderr.trim(),
                  },
                ];
          nativeFailedStage = nativeDiags[0].stage;
          provenance.semantic_analysis = 'native-compiler';
        } else {
          provenance.semantic_analysis = 'native-compiler';
          const [asmO0, asmO2] = await Promise.all([
            execTool(bin, ['-S', '-O0', '-g', '-masm=intel', file, '-o', 'out_o0.s'], tmpDir, 4500),
            execTool(bin, ['-S', '-O2', '-masm=intel', file, '-o', 'out_o2.s'], tmpDir, 4500),
          ]);

          if (asmO0.code === 0) {
            const rawO0 = await fs.readFile(path.join(tmpDir, 'out_o0.s'), 'utf8');
            const parsedO0 = parseAssemblyLines(rawO0, 120);
            if (parsedO0.length > 0) {
              targetCode = parsedO0;
              provenance.target_code_generation = 'native-compiler';
            }

            if (asmO2.code === 0) {
              const rawO2 = await fs.readFile(path.join(tmpDir, 'out_o2.s'), 'utf8');
              const parsedO2 = parseAssemblyLines(rawO2, 120);
              const textO0 = parsedO0.map((a) => a.text).join('\n');
              const textO2 = parsedO2.map((a) => a.text).join('\n');

              if (textO0 !== textO2) {
                optimizations = [
                  {
                    id: 'gcc-opt-diff',
                    passName: `${bin.toUpperCase()} -O0 vs -O2 Optimization`,
                    kind: 'compiler_pass',
                    originalText: `${parsedO0.length} assembly instructions (-O0 unoptimized)`,
                    optimizedText: `${parsedO2.length} assembly instructions (-O2 optimized)`,
                    status: 'modified',
                    explanation: `${bin.toUpperCase()} optimized the generated assembly under -O2 (reducing/reordering instructions from ${parsedO0.length} to ${parsedO2.length}).`,
                    span: null,
                  },
                ];
                targetCode = parsedO2;
              } else {
                optimizations = [
                  {
                    id: 'gcc-opt-same',
                    passName: `${bin.toUpperCase()} -O0 vs -O2 Comparison`,
                    kind: 'none',
                    originalText: `${parsedO0.length} instructions (-O0)`,
                    optimizedText: `${parsedO2.length} instructions (-O2)`,
                    status: 'unchanged',
                    explanation: `${bin.toUpperCase()} emitted identical instructions under -O0 and -O2.`,
                    span: null,
                  },
                ];
              }
              provenance.code_optimization = 'native-compiler';
            }
          }
        }
      }
    } else if (language === 'java') {
      const classMatch = sourceCode.match(/(?:public\s+)?class\s+([A-Za-z_][A-Za-z0-9_]*)/);
      const clsName = classMatch?.[1] || 'Main';
      const javaFile = `${clsName}.java`;
      await fs.writeFile(path.join(tmpDir, javaFile), sourceCode, 'utf8');

      const ver = await execTool('javac', ['-version'], tmpDir, 2500).catch(() => null);
      if (ver && ver.code === 0) {
        compilerVersion = (ver.stdout || ver.stderr).split(/\r?\n/)[0]?.trim() || 'javac';
        const comp = await execTool('javac', ['-g', javaFile], tmpDir, 5000);
        if (comp.code !== 0) {
          const diags = parseJavacDiagnostics(comp.stderr, javaFile);
          nativeDiags =
            diags.length > 0
              ? diags
              : [
                  {
                    category: 'compilation_error',
                    stage: 'semantic_analysis',
                    message: comp.stderr.split(/\r?\n/)[0] || 'javac compilation failed.',
                    beginnerExplanation: comp.stderr.trim().slice(0, 400),
                    span: null,
                    rawDiagnostic: comp.stderr.trim(),
                  },
                ];
          nativeFailedStage = nativeDiags[0].stage;
          provenance.semantic_analysis = 'native-compiler';
        } else {
          provenance.semantic_analysis = 'native-compiler';
          const dis = await execTool('javap', ['-c', '-p', '-l', clsName], tmpDir, 4000).catch(
            () => null
          );
          if (dis && dis.code === 0) {
            const jv = parseJavapBytecode(dis.stdout);
            if (jv.target.length > 0) {
              ir = jv.ir;
              targetCode = jv.target;
              provenance.intermediate_representation = 'native-compiler';
              provenance.target_code_generation = 'native-compiler';
            }
          }
        }
      }
    }
  } catch {
    // Fallback cleanly to parser + explicitly labeled educational IR/target if toolchain unavailable
  } finally {
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  return buildCompilerPipelineResult({
    executionId: id,
    language,
    sourceCode,
    compilerVersion,
    tokens: lex.tokens,
    ast: parsed.ast,
    symbols: parsed.symbols,
    ir,
    optimizations,
    targetCode,
    failedStage: nativeFailedStage,
    diagnostics: nativeDiags,
    durationsMs: { lexical_analysis: tLex, syntax_analysis: tSyn },
    stageProvenance: provenance,
    stageExplanations: {
      intermediate_representation:
        provenance.intermediate_representation === 'native-compiler'
          ? 'Real JVM bytecode instructions emitted by javac and disassembled with javap.'
          : 'Educational Three-Address IR lowered directly from the parsed AST.',
      target_code_generation:
        provenance.target_code_generation === 'native-compiler'
          ? language === 'java'
            ? 'Genuine JVM bytecode (.class) disassembled with javap -c -p -l (executed by the JVM).'
            : `Genuine assembly output generated by ${compilerVersion}.`
          : 'Educational low-level instruction listing derived from the parsed AST (native compiler binary unavailable in serverless runtime).',
    },
  });
}
