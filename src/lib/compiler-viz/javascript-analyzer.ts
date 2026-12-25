import * as acorn from 'acorn';
import { buildCompilerPipelineResult } from './pipeline-builder';
import type {
  AstNodeArtifact,
  CompilerDiagnostic,
  CompilerPipelineResult,
  IrInstructionArtifact,
  OptimizationDiffArtifact,
  SourceSpan,
  SymbolArtifact,
  TargetInstructionArtifact,
  TokenArtifact,
} from './types';

function locToSpan(loc?: acorn.SourceLocation | null): SourceSpan | null {
  if (!loc) return null;
  return {
    startLine: Math.max(1, loc.start.line),
    startCol: Math.max(1, loc.start.column + 1),
    endLine: Math.max(1, loc.end.line),
    endCol: Math.max(1, loc.end.column + 1),
  };
}

function astNodeLabel(node: acorn.AnyNode): string {
  const rec = node as unknown as Record<string, unknown>;
  if (node.type === 'Identifier' && typeof rec.name === 'string') {
    return `Identifier(${rec.name})`;
  }
  if (node.type === 'Literal') {
    return `Literal(${JSON.stringify(rec.value)})`;
  }
  if (node.type === 'FunctionDeclaration') {
    const id = rec.id as { name?: string } | null;
    return `FunctionDeclaration(${id?.name || 'anonymous'})`;
  }
  if (node.type === 'ClassDeclaration') {
    const id = rec.id as { name?: string } | null;
    return `ClassDeclaration(${id?.name || 'anonymous'})`;
  }
  if (node.type === 'VariableDeclaration' && typeof rec.kind === 'string') {
    return `VariableDeclaration(${rec.kind})`;
  }
  if (node.type === 'BinaryExpression' && typeof rec.operator === 'string') {
    return `BinaryExpression(${rec.operator})`;
  }
  if (node.type === 'UpdateExpression' && typeof rec.operator === 'string') {
    return `UpdateExpression(${rec.operator})`;
  }
  return node.type;
}

function convertEstreeNode(node: unknown, counter: { count: number }): AstNodeArtifact | null {
  if (!node || typeof node !== 'object' || !('type' in node)) return null;
  const n = node as acorn.AnyNode & Record<string, unknown>;
  counter.count += 1;
  const id = `js-ast-${counter.count}`;

  const attrs: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(n)) {
    if (['type', 'start', 'end', 'loc', 'range'].includes(k)) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null) {
      attrs[k] = v;
    }
  }

  const children: AstNodeArtifact[] = [];
  for (const [k, v] of Object.entries(n)) {
    if (['type', 'start', 'end', 'loc', 'range'].includes(k)) continue;
    if (Array.isArray(v)) {
      for (const item of v) {
        const converted = convertEstreeNode(item, counter);
        if (converted) children.push(converted);
      }
    } else if (v && typeof v === 'object' && 'type' in v) {
      const converted = convertEstreeNode(v, counter);
      if (converted) children.push(converted);
    }
  }

  const detailParts = Object.entries(attrs)
    .slice(0, 3)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`);

  return {
    id,
    type: n.type,
    label: astNodeLabel(n),
    detail: detailParts.join(', '),
    span: locToSpan(n.loc),
    attributes: attrs,
    children,
  };
}

function inferJsLiteralType(node: unknown): string | undefined {
  if (!node || typeof node !== 'object' || !('type' in node)) return undefined;
  const n = node as Record<string, unknown>;
  if (n.type === 'Literal') return typeof n.value;
  if (n.type === 'ArrayExpression') return 'Array';
  if (n.type === 'ObjectExpression') return 'Object';
  if (n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression') return 'function';
  return undefined;
}

function collectJsSymbols(
  program: acorn.Program,
  semanticDiags: CompilerDiagnostic[]
): SymbolArtifact[] {
  const symbols: SymbolArtifact[] = [];
  const scopeStack: { name: string; type: string; declared: Map<string, string> }[] = [
    { name: 'global', type: 'module', declared: new Map() },
  ];
  const refMap = new Map<string, Set<number>>();
  let symIdx = 0;

  const pushSymbol = (entry: Omit<SymbolArtifact, 'id' | 'referencedLines'>) => {
    symIdx += 1;
    const currentScope = scopeStack[scopeStack.length - 1];
    const prevKind = currentScope.declared.get(entry.name);
    if (prevKind && (prevKind === 'let' || prevKind === 'const' || entry.flags.includes('let') || entry.flags.includes('const'))) {
      semanticDiags.push({
        category: 'semantic_error',
        stage: 'semantic_analysis',
        message: `Identifier '${entry.name}' has already been declared in scope '${entry.scope}'.`,
        beginnerExplanation: `You already declared '${entry.name}' with let/const in the same block. Rename one variable or assign without re-declaring.`,
        span: entry.line
          ? { startLine: entry.line, startCol: 1, endLine: entry.line, endCol: entry.name.length + 1 }
          : null,
        rawDiagnostic: `SyntaxError: Identifier '${entry.name}' has already been declared`,
      });
    } else {
      currentScope.declared.set(entry.name, entry.flags[0] || entry.kind);
    }
    symbols.push({
      ...entry,
      id: `js-sym-${symIdx}`,
      referencedLines: [],
    });
  };

  const walk = (node: unknown, inDecl = false): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((c) => walk(c, inDecl));
      return;
    }
    const n = node as acorn.AnyNode & Record<string, unknown>;
    const cur = scopeStack[scopeStack.length - 1];
    const ln = n.loc?.start.line ?? null;

    if (n.type === 'FunctionDeclaration') {
      const id = n.id as { name?: string; loc?: acorn.SourceLocation } | null;
      if (id?.name) {
        pushSymbol({
          name: id.name,
          kind: 'function',
          scope: cur.name,
          scopeType: cur.type,
          dataType: 'function',
          flags: ['function'],
          line: id.loc?.start.line ?? ln,
        });
      }
      scopeStack.push({ name: id?.name || 'anonymous', type: 'function', declared: new Map() });
      const params = (n.params as unknown[]) ?? [];
      for (const p of params) {
        const pn = p as { type?: string; name?: string; loc?: acorn.SourceLocation };
        if (pn?.type === 'Identifier' && pn.name) {
          pushSymbol({
            name: pn.name,
            kind: 'parameter',
            scope: id?.name || 'anonymous',
            scopeType: 'function',
            flags: ['parameter'],
            line: pn.loc?.start.line ?? ln,
          });
        }
      }
      walk(n.body);
      scopeStack.pop();
      return;
    }

    if (n.type === 'ClassDeclaration') {
      const id = n.id as { name?: string; loc?: acorn.SourceLocation } | null;
      if (id?.name) {
        pushSymbol({
          name: id.name,
          kind: 'class',
          scope: cur.name,
          scopeType: cur.type,
          dataType: 'class',
          flags: ['class'],
          line: id.loc?.start.line ?? ln,
        });
      }
      scopeStack.push({ name: id?.name || 'class', type: 'class', declared: new Map() });
      walk(n.body);
      scopeStack.pop();
      return;
    }

    if (n.type === 'MethodDefinition') {
      const key = n.key as { name?: string; loc?: acorn.SourceLocation } | null;
      const val = n.value as { params?: unknown[]; body?: unknown } | null;
      const mName = key?.name || 'method';
      pushSymbol({
        name: mName,
        kind: 'function',
        scope: cur.name,
        scopeType: 'class',
        dataType: 'method',
        flags: ['method'],
        line: key?.loc?.start.line ?? ln,
      });
      scopeStack.push({ name: mName, type: 'method', declared: new Map() });
      for (const p of val?.params ?? []) {
        const pn = p as { type?: string; name?: string; loc?: acorn.SourceLocation };
        if (pn?.type === 'Identifier' && pn.name) {
          pushSymbol({
            name: pn.name,
            kind: 'parameter',
            scope: mName,
            scopeType: 'method',
            flags: ['parameter'],
            line: pn.loc?.start.line ?? ln,
          });
        }
      }
      walk(val?.body);
      scopeStack.pop();
      return;
    }

    if (n.type === 'VariableDeclaration') {
      const declKind = String(n.kind || 'var');
      for (const d of (n.declarations as unknown as Record<string, unknown>[]) ?? []) {
        const id = d.id as { type?: string; name?: string; loc?: acorn.SourceLocation } | null;
        if (id?.type === 'Identifier' && id.name) {
          pushSymbol({
            name: id.name,
            kind: declKind === 'const' ? 'constant' : 'variable',
            scope: cur.name,
            scopeType: cur.type,
            dataType: inferJsLiteralType(d.init),
            flags: [declKind],
            line: id.loc?.start.line ?? ln,
          });
        }
        walk(d.init);
      }
      return;
    }

    if (n.type === 'AssignmentExpression') {
      const left = n.left as { type?: string; name?: string; loc?: acorn.SourceLocation } | null;
      if (left?.type === 'Identifier' && left.name) {
        const declScope = [...scopeStack]
          .reverse()
          .find((sc) => sc.declared.has(left.name!));
        if (declScope?.declared.get(left.name) === 'const') {
          semanticDiags.push({
            category: 'semantic_error',
            stage: 'semantic_analysis',
            message: `Assignment to constant variable '${left.name}'.`,
            beginnerExplanation: `'${left.name}' was declared with 'const' and cannot be reassigned. Use 'let' if its value needs to change.`,
            span: locToSpan(left.loc),
            rawDiagnostic: `TypeError: Assignment to constant variable '${left.name}'.`,
          });
        }
      }
      walk(n.left, true);
      walk(n.right, false);
      return;
    }

    if (n.type === 'Identifier' && typeof n.name === 'string' && !inDecl && ln) {
      if (!refMap.has(n.name)) refMap.set(n.name, new Set());
      refMap.get(n.name)!.add(ln);
      return;
    }

    for (const [k, v] of Object.entries(n)) {
      if (['type', 'start', 'end', 'loc', 'range'].includes(k)) continue;
      walk(v);
    }
  };

  walk(program);
  for (const sym of symbols) {
    sym.referencedLines = Array.from(refMap.get(sym.name) ?? []).sort((a, b) => a - b);
  }
  return symbols;
}

function tryEvalConstExpr(node: unknown): { value: number | string | boolean; ok: true } | { ok: false } {
  if (!node || typeof node !== 'object') return { ok: false };
  const n = node as Record<string, unknown>;
  if (n.type === 'Literal' && (typeof n.value === 'number' || typeof n.value === 'string' || typeof n.value === 'boolean')) {
    return { ok: true, value: n.value };
  }
  if (n.type === 'UnaryExpression') {
    const inner = tryEvalConstExpr(n.argument);
    if (!inner.ok) return { ok: false };
    if (n.operator === '-' && typeof inner.value === 'number') return { ok: true, value: -inner.value };
    if (n.operator === '+' && typeof inner.value === 'number') return { ok: true, value: +inner.value };
    if (n.operator === '!') return { ok: true, value: !inner.value };
  }
  if (n.type === 'BinaryExpression') {
    const l = tryEvalConstExpr(n.left);
    const r = tryEvalConstExpr(n.right);
    if (!l.ok || !r.ok) return { ok: false };
    if (n.operator === '+') {
      if (typeof l.value === 'number' && typeof r.value === 'number') return { ok: true, value: l.value + r.value };
      if (typeof l.value === 'string' && typeof r.value === 'string') return { ok: true, value: l.value + r.value };
    }
    if (typeof l.value === 'number' && typeof r.value === 'number') {
      switch (n.operator) {
        case '-': return { ok: true, value: l.value - r.value };
        case '*': return { ok: true, value: l.value * r.value };
        case '/': return r.value !== 0 ? { ok: true, value: l.value / r.value } : { ok: false };
        case '%': return r.value !== 0 ? { ok: true, value: l.value % r.value } : { ok: false };
      }
    }
  }
  return { ok: false };
}

function buildEducationalJsIrAndTarget(
  sourceCode: string,
  program: acorn.Program
): {
  ir: IrInstructionArtifact[];
  optimizations: OptimizationDiffArtifact[];
  target: TargetInstructionArtifact[];
} {
  const ir: IrInstructionArtifact[] = [];
  const optimizations: OptimizationDiffArtifact[] = [];
  const target: TargetInstructionArtifact[] = [];
  let tempCounter = 0;
  let labelCounter = 0;

  const emitIr = (block: string, opcode: string, operands: string, span: SourceSpan | null) => {
    const idx = ir.length + 1;
    const text = `${opcode} ${operands}`.trim();
    ir.push({
      id: `js-ir-${idx}`,
      index: idx,
      block,
      opcode,
      operands,
      text,
      span,
      provenance: 'educational-abstraction',
    });
  };

  const emitTgt = (section: string, opcode: string, operand: string, span: SourceSpan | null) => {
    const idx = target.length + 1;
    const text = `${opcode} ${operand}`.trim();
    target.push({
      id: `js-tgt-${idx}`,
      offset: String((idx - 1) * 4).padStart(4, '0'),
      section,
      opcode,
      operand,
      text,
      span,
      provenance: 'educational-abstraction',
    });
  };

  const lowerExpr = (expr: unknown, section: string): string => {
    if (!expr || typeof expr !== 'object') return 'undefined';
    const e = expr as Record<string, unknown> & { loc?: acorn.SourceLocation; start?: number; end?: number };
    const span = locToSpan(e.loc);

    if (e.type === 'Literal') {
      const lit = JSON.stringify(e.value);
      emitTgt(section, 'LdaConst', lit, span);
      return lit;
    }
    if (e.type === 'Identifier') {
      const nm = String(e.name);
      emitTgt(section, 'LdaVar', nm, span);
      return nm;
    }
    if (e.type === 'BinaryExpression') {
      const fold = tryEvalConstExpr(e);
      if (fold.ok && typeof e.start === 'number' && typeof e.end === 'number') {
        const rawSeg = sourceCode.slice(e.start, e.end);
        optimizations.push({
          id: `js-opt-${optimizations.length + 1}`,
          passName: 'AST Constant Folding',
          kind: 'constant_folding',
          originalText: rawSeg,
          optimizedText: JSON.stringify(fold.value),
          status: 'modified',
          explanation: `Constant expression '${rawSeg}' evaluates statically to ${JSON.stringify(fold.value)}.`,
          span,
        });
      }
      const l = lowerExpr(e.left, section);
      const r = lowerExpr(e.right, section);
      const t = `t${++tempCounter}`;
      emitIr(section, 'BINOP', `${t} = ${l} ${e.operator} ${r}`, span);
      emitTgt(section, `BinOp(${e.operator})`, `${l}, ${r} -> ${t}`, span);
      return t;
    }
    if (e.type === 'CallExpression') {
      const calleeNode = e.callee as Record<string, unknown>;
      const calleeName =
        calleeNode?.type === 'Identifier'
          ? String(calleeNode.name)
          : calleeNode?.type === 'MemberExpression'
            ? `${lowerExpr(calleeNode.object, section)}.${String((calleeNode.property as Record<string, unknown>)?.name || '')}`
            : 'fn';
      const args = ((e.arguments as unknown[]) ?? []).map((a) => lowerExpr(a, section));
      const t = `t${++tempCounter}`;
      emitIr(section, 'CALL', `${t} = ${calleeName}(${args.join(', ')})`, span);
      emitTgt(section, 'Call', `${calleeName} (${args.length} args)`, span);
      return t;
    }
    if (e.type === 'AssignmentExpression') {
      const rhs = lowerExpr(e.right, section);
      const lhsName = String((e.left as Record<string, unknown>)?.name || 'target');
      emitIr(section, 'STORE', `${lhsName} = ${rhs}`, span);
      emitTgt(section, 'StaVar', lhsName, span);
      return lhsName;
    }
    return String(e.type);
  };

  const lowerStmt = (stmt: unknown, section: string): void => {
    if (!stmt || typeof stmt !== 'object') return;
    const s = stmt as Record<string, unknown> & { loc?: acorn.SourceLocation };
    const span = locToSpan(s.loc);

    if (s.type === 'BlockStatement') {
      for (const item of (s.body as unknown[]) ?? []) lowerStmt(item, section);
      return;
    }
    if (s.type === 'VariableDeclaration') {
      for (const decl of (s.declarations as Record<string, unknown>[]) ?? []) {
        const nm = String((decl.id as Record<string, unknown>)?.name || 'var');
        const rhs = decl.init ? lowerExpr(decl.init, section) : 'undefined';
        emitIr(section, 'DECLARE', `${nm} = ${rhs}`, span);
        emitTgt(section, 'StaVar', nm, span);
      }
      return;
    }
    if (s.type === 'ExpressionStatement') {
      lowerExpr(s.expression, section);
      return;
    }
    if (s.type === 'ReturnStatement') {
      const arg = s.argument ? lowerExpr(s.argument, section) : 'undefined';
      emitIr(section, 'RETURN', arg, span);
      emitTgt(section, 'Return', arg, span);
      return;
    }
    if (s.type === 'IfStatement') {
      const foldTest = tryEvalConstExpr(s.test);
      if (foldTest.ok && !foldTest.value) {
        optimizations.push({
          id: `js-opt-${optimizations.length + 1}`,
          passName: 'Dead-Branch Elimination',
          kind: 'dead_code_elimination',
          originalText: 'if (false) { ... }',
          optimizedText: s.alternate ? 'Lowered only else branch' : 'Branch eliminated',
          status: 'removed',
          explanation: 'Constant false condition makes the then-branch unreachable.',
          span,
        });
      }
      const cond = lowerExpr(s.test, section);
      const elseLbl = `L_ELSE_${++labelCounter}`;
      const endLbl = `L_END_${labelCounter}`;
      emitIr(section, 'JMP_FALSE', `${cond} -> ${elseLbl}`, span);
      emitTgt(section, 'JumpIfFalse', elseLbl, span);
      lowerStmt(s.consequent, section);
      emitIr(section, 'LABEL', elseLbl, span);
      if (s.alternate) lowerStmt(s.alternate, section);
      emitIr(section, 'LABEL', endLbl, span);
      return;
    }
    if (s.type === 'ForStatement' || s.type === 'WhileStatement') {
      const loopLbl = `L_LOOP_${++labelCounter}`;
      const exitLbl = `L_EXIT_${labelCounter}`;
      if (s.init) lowerStmt(s.init, section);
      emitIr(section, 'LABEL', loopLbl, span);
      if (s.test) {
        const cond = lowerExpr(s.test, section);
        emitIr(section, 'JMP_FALSE', `${cond} -> ${exitLbl}`, span);
        emitTgt(section, 'JumpIfFalse', exitLbl, span);
      }
      lowerStmt(s.body, section);
      if (s.update) lowerExpr(s.update, section);
      emitIr(section, 'JMP', loopLbl, span);
      emitTgt(section, 'JumpLoop', loopLbl, span);
      emitIr(section, 'LABEL', exitLbl, span);
      return;
    }
    if (s.type === 'FunctionDeclaration') {
      const fnName = String((s.id as Record<string, unknown>)?.name || 'anonymous');
      emitIr(fnName, 'FUNC_BEGIN', fnName, span);
      lowerStmt(s.body, fnName);
      emitIr(fnName, 'FUNC_END', fnName, span);
      return;
    }
    if (s.type === 'ClassDeclaration') {
      const clsName = String((s.id as Record<string, unknown>)?.name || 'Class');
      emitIr(clsName, 'CLASS_DEF', clsName, span);
      const clsBody = (s.body as { body?: unknown[] })?.body ?? [];
      for (const member of clsBody) {
        const m = member as { key?: { name?: string }; value?: { body?: unknown } };
        lowerStmt(m.value?.body, `${clsName}.${m.key?.name || 'method'}`);
      }
    }
  };

  for (const top of program.body) {
    lowerStmt(top, '<global>');
  }

  if (optimizations.length === 0) {
    optimizations.push({
      id: 'js-opt-none',
      passName: 'AST Constant & Branch Pass',
      kind: 'none',
      originalText: 'No constant-folding or unreachable-branch transformations detected',
      optimizedText: 'Unchanged',
      status: 'unchanged',
      explanation: 'No applicable static AST folding or dead-branch elimination applied.',
      span: null,
    });
  }

  return { ir, optimizations, target };
}

export function analyzeJavaScriptSource(
  sourceCode: string,
  executionId: string
): CompilerPipelineResult {
  const tokens: TokenArtifact[] = [];
  const t0 = performance.now();

  try {
    const tokenizer = acorn.tokenizer(sourceCode, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      locations: true,
      onComment: (isBlock, text, _start, _end, startLoc, endLoc) => {
        tokens.push({
          index: tokens.length,
          type: 'COMMENT',
          value: isBlock ? `/*${text}*/` : `//${text}`,
          raw: isBlock ? `/*${text}*/` : `//${text}`,
          span: locToSpan({ start: startLoc!, end: endLoc! }) || {
            startLine: 1,
            startCol: 1,
            endLine: 1,
            endCol: 1,
          },
        });
      },
    });

    for (const tok of tokenizer) {
      if (tok.type.label === 'eof') break;
      const isKw = Boolean(tok.type.keyword);
      const rawVal = sourceCode.slice(tok.start, tok.end);
      tokens.push({
        index: tokens.length,
        type: isKw
          ? 'KEYWORD'
          : tok.type.label === 'name'
            ? 'IDENTIFIER'
            : tok.type.label === 'num'
              ? 'NUMBER'
              : tok.type.label === 'string'
                ? 'STRING'
                : 'PUNCTUATOR',
        value: rawVal,
        raw: rawVal,
        isKeyword: isKw,
        span: locToSpan(tok.loc) || { startLine: 1, startCol: 1, endLine: 1, endCol: 1 },
      });
    }
  } catch (err) {
    const e = err as Error & { loc?: { line: number; column: number } };
    const line = e.loc?.line ?? 1;
    const col = (e.loc?.column ?? 0) + 1;
    return buildCompilerPipelineResult({
      executionId,
      language: 'javascript',
      sourceCode,
      compilerVersion: `Acorn ${acorn.version} (ESTree)`,
      tokens,
      ast: null,
      symbols: [],
      ir: [],
      optimizations: [],
      targetCode: [],
      failedStage: 'lexical_analysis',
      diagnostics: [
        {
          category: 'lexical_error',
          stage: 'lexical_analysis',
          message: e.message,
          beginnerExplanation: 'JavaScript hit an invalid or unterminated token (check quotes, comments, or unexpected characters).',
          span: { startLine: line, startCol: col, endLine: line, endCol: col + 1 },
          rawDiagnostic: e.message,
        },
      ],
      durationsMs: { lexical_analysis: Math.round((performance.now() - t0) * 100) / 100 },
    });
  }
  const tLex = Math.round((performance.now() - t0) * 100) / 100;

  // Stage 2: Acorn Parse
  const t1 = performance.now();
  let program: acorn.Program;
  let ast: AstNodeArtifact | null = null;
  try {
    program = acorn.parse(sourceCode, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
    ast = convertEstreeNode(program, { count: 0 });
  } catch (err) {
    const e = err as Error & { loc?: { line: number; column: number } };
    const line = e.loc?.line ?? 1;
    const col = (e.loc?.column ?? 0) + 1;
    return buildCompilerPipelineResult({
      executionId,
      language: 'javascript',
      sourceCode,
      compilerVersion: `Acorn ${acorn.version} (ESTree)`,
      tokens,
      ast: null,
      symbols: [],
      ir: [],
      optimizations: [],
      targetCode: [],
      failedStage: 'syntax_analysis',
      diagnostics: [
        {
          category: 'syntax_error',
          stage: 'syntax_analysis',
          message: e.message,
          beginnerExplanation: 'JavaScript could not parse this statement. Check parentheses, braces, or statement syntax near the highlighted position.',
          span: { startLine: line, startCol: col, endLine: line, endCol: col + 1 },
          rawDiagnostic: e.message,
        },
      ],
      durationsMs: {
        lexical_analysis: tLex,
        syntax_analysis: Math.round((performance.now() - t1) * 100) / 100,
      },
      stageProvenance: {
        lexical_analysis: 'parser-analyzer',
        syntax_analysis: 'parser-analyzer',
      },
    });
  }
  const tSyn = Math.round((performance.now() - t1) * 100) / 100;

  // Stage 3: Lexical Scope & Redeclaration Analysis
  const t2 = performance.now();
  const semanticDiags: CompilerDiagnostic[] = [];
  const symbols = collectJsSymbols(program, semanticDiags);
  const tSem = Math.round((performance.now() - t2) * 100) / 100;

  if (semanticDiags.length > 0) {
    return buildCompilerPipelineResult({
      executionId,
      language: 'javascript',
      sourceCode,
      compilerVersion: `Acorn ${acorn.version} (ESTree)`,
      tokens,
      ast,
      symbols,
      ir: [],
      optimizations: [],
      targetCode: [],
      failedStage: 'semantic_analysis',
      diagnostics: semanticDiags,
      durationsMs: { lexical_analysis: tLex, syntax_analysis: tSyn, semantic_analysis: tSem },
      stageProvenance: {
        lexical_analysis: 'parser-analyzer',
        syntax_analysis: 'parser-analyzer',
        semantic_analysis: 'parser-analyzer',
      },
    });
  }

  // Stage 4–6: Lowered Educational IR, AST Constant Folding, Educational Bytecode
  const t3 = performance.now();
  const { ir, optimizations, target } = buildEducationalJsIrAndTarget(sourceCode, program);
  const tGen = Math.round((performance.now() - t3) * 100) / 100;

  return buildCompilerPipelineResult({
    executionId,
    language: 'javascript',
    sourceCode,
    compilerVersion: `Acorn ${acorn.version} (ESTree)`,
    tokens,
    ast,
    symbols,
    ir,
    optimizations,
    targetCode: target,
    failedStage: null,
    diagnostics: [],
    durationsMs: {
      lexical_analysis: tLex,
      syntax_analysis: tSyn,
      semantic_analysis: tSem,
      intermediate_representation: tGen,
      code_optimization: tGen,
      target_code_generation: tGen,
    },
    stageProvenance: {
      lexical_analysis: 'parser-analyzer',
      syntax_analysis: 'parser-analyzer',
      semantic_analysis: 'parser-analyzer',
      intermediate_representation: 'educational-abstraction',
      code_optimization: 'parser-analyzer',
      target_code_generation: 'educational-abstraction',
    },
    stageExplanations: {
      intermediate_representation:
        'Educational Three-Address IR lowered directly from the verified Acorn ESTree AST.',
      target_code_generation:
        'Educational accumulator-VM bytecode representation (browsers/Node execute via V8 Ignition & TurboFan JIT internally).',
    },
  });
}
