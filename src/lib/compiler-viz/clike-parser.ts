import type {
  AstNodeArtifact,
  CompilerDiagnostic,
  CompilerLanguage,
  IrInstructionArtifact,
  OptimizationDiffArtifact,
  SourceSpan,
  SymbolArtifact,
  TargetInstructionArtifact,
  TokenArtifact,
} from './types';

type CLikeLang = Extract<CompilerLanguage, 'c' | 'cpp' | 'java'>;

const KEYWORDS: Record<CLikeLang, Set<string>> = {
  c: new Set([
    'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do',
    'double', 'else', 'enum', 'extern', 'float', 'for', 'goto', 'if',
    'int', 'long', 'register', 'return', 'short', 'signed', 'sizeof', 'static',
    'struct', 'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while',
  ]),
  cpp: new Set([
    'auto', 'bool', 'break', 'case', 'catch', 'char', 'class', 'const', 'continue',
    'default', 'delete', 'do', 'double', 'else', 'enum', 'false', 'float', 'for',
    'if', 'inline', 'int', 'long', 'namespace', 'new', 'nullptr', 'private',
    'protected', 'public', 'return', 'short', 'signed', 'sizeof', 'static', 'std',
    'string', 'struct', 'switch', 'template', 'this', 'throw', 'true', 'try',
    'typedef', 'typename', 'unsigned', 'using', 'vector', 'virtual', 'void', 'while',
  ]),
  java: new Set([
    'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class',
    'continue', 'default', 'do', 'double', 'else', 'extends', 'false', 'final',
    'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof', 'int',
    'interface', 'long', 'new', 'null', 'package', 'private', 'protected', 'public',
    'return', 'short', 'static', 'String', 'super', 'switch', 'this', 'throw',
    'throws', 'true', 'try', 'void', 'while',
  ]),
};

const TYPE_KEYWORDS = new Set([
  'void', 'int', 'long', 'short', 'char', 'float', 'double', 'bool', 'boolean',
  'byte', 'unsigned', 'signed', 'size_t', 'String', 'auto', 'string', 'vector',
]);

export function tokenizeCLike(
  source: string,
  lang: CLikeLang
): { tokens: TokenArtifact[]; error: CompilerDiagnostic | null } {
  const tokens: TokenArtifact[] = [];
  const n = source.length;
  let i = 0;
  let line = 1;
  let col = 1;

  const pushTok = (
    type: string,
    raw: string,
    sLine: number,
    sCol: number,
    eLine: number,
    eCol: number,
    isKeyword = false
  ) => {
    tokens.push({
      index: tokens.length,
      type,
      value: raw,
      raw,
      isKeyword,
      span: { startLine: sLine, startCol: sCol, endLine: eLine, endCol: eCol },
    });
  };

  while (i < n) {
    const ch = source[i];
    if (ch === '\r') {
      i++;
      continue;
    }
    if (ch === '\n') {
      line++;
      col = 1;
      i++;
      continue;
    }
    if (ch === ' ' || ch === '\t') {
      col++;
      i++;
      continue;
    }

    const sLine = line;
    const sCol = col;

    // Preprocessor directive (#include, #define)
    if (ch === '#' && (lang === 'c' || lang === 'cpp')) {
      let raw = '';
      while (i < n && source[i] !== '\n' && source[i] !== '\r') {
        raw += source[i++];
        col++;
      }
      pushTok('PREPROCESSOR', raw, sLine, sCol, line, col);
      continue;
    }

    // Line comment
    if (ch === '/' && source[i + 1] === '/') {
      let raw = '';
      while (i < n && source[i] !== '\n' && source[i] !== '\r') {
        raw += source[i++];
        col++;
      }
      pushTok('COMMENT', raw, sLine, sCol, line, col);
      continue;
    }

    // Block comment
    if (ch === '/' && source[i + 1] === '*') {
      let raw = '/*';
      i += 2;
      col += 2;
      let closed = false;
      while (i < n) {
        if (source[i] === '*' && source[i + 1] === '/') {
          raw += '*/';
          i += 2;
          col += 2;
          closed = true;
          break;
        }
        if (source[i] === '\n') {
          raw += '\n';
          line++;
          col = 1;
          i++;
        } else {
          raw += source[i++];
          col++;
        }
      }
      if (!closed) {
        return {
          tokens,
          error: {
            category: 'lexical_error',
            stage: 'lexical_analysis',
            message: 'Unterminated block comment /* ... */',
            beginnerExplanation: 'You opened a /* block comment without closing it with */.',
            span: { startLine: sLine, startCol: sCol, endLine: sLine, endCol: sCol + 2 },
            rawDiagnostic: `lexical error: unterminated /* comment at line ${sLine}, col ${sCol}`,
          },
        };
      }
      pushTok('COMMENT', raw, sLine, sCol, line, col);
      continue;
    }

    // String or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let raw = quote;
      i++;
      col++;
      let closed = false;
      while (i < n && source[i] !== '\n' && source[i] !== '\r') {
        const c = source[i];
        raw += c;
        i++;
        col++;
        if (c === '\\' && i < n) {
          raw += source[i];
          i++;
          col++;
          continue;
        }
        if (c === quote) {
          closed = true;
          break;
        }
      }
      if (!closed) {
        return {
          tokens,
          error: {
            category: 'lexical_error',
            stage: 'lexical_analysis',
            message: `Unterminated ${quote === '"' ? 'string' : 'character'} literal`,
            beginnerExplanation: `You opened a ${quote} quote on line ${sLine} without closing it before the end of the line.`,
            span: { startLine: sLine, startCol: sCol, endLine: sLine, endCol: col },
            rawDiagnostic: `lexical error: unterminated literal at line ${sLine}:${sCol}`,
          },
        };
      }
      pushTok(quote === '"' ? 'STRING' : 'CHAR_LITERAL', raw, sLine, sCol, line, col);
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let raw = '';
      while (i < n && /[0-9a-fA-FxX._]/.test(source[i])) {
        raw += source[i++];
        col++;
      }
      pushTok('NUMBER', raw, sLine, sCol, line, col);
      continue;
    }

    // Identifiers & Keywords
    if (/[a-zA-Z_]/.test(ch)) {
      let raw = '';
      while (i < n && /[a-zA-Z0-9_]/.test(source[i])) {
        raw += source[i++];
        col++;
      }
      const isKw = KEYWORDS[lang].has(raw);
      pushTok(isKw ? 'KEYWORD' : 'IDENTIFIER', raw, sLine, sCol, line, col, isKw);
      continue;
    }

    // Multi-char operators
    const two = source.slice(i, i + 2);
    if (
      ['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '<<', '>>', '->', '::'].includes(
        two
      )
    ) {
      i += 2;
      col += 2;
      pushTok('OPERATOR', two, sLine, sCol, line, col);
      continue;
    }

    if ('+-*/%=<>!&|^~?:'.includes(ch)) {
      i++;
      col++;
      pushTok('OPERATOR', ch, sLine, sCol, line, col);
      continue;
    }

    if ('(){}[];,.'.includes(ch)) {
      i++;
      col++;
      pushTok('PUNCTUATOR', ch, sLine, sCol, line, col);
      continue;
    }

    return {
      tokens,
      error: {
        category: 'lexical_error',
        stage: 'lexical_analysis',
        message: `Unexpected character '${ch}'`,
        beginnerExplanation: `Unrecognized character '${ch}' at line ${sLine}, column ${sCol}.`,
        span: { startLine: sLine, startCol: sCol, endLine: sLine, endCol: sCol + 1 },
        rawDiagnostic: `lexical error: unexpected character '${ch}' at ${sLine}:${sCol}`,
      },
    };
  }

  return { tokens, error: null };
}

export function parseCLikeAstAndSymbols(
  allTokens: TokenArtifact[],
  lang: CLikeLang
): {
  ast: AstNodeArtifact | null;
  symbols: SymbolArtifact[];
  ir: IrInstructionArtifact[];
  optimizations: OptimizationDiffArtifact[];
  target: TargetInstructionArtifact[];
  syntaxError: CompilerDiagnostic | null;
} {
  const toks = allTokens.filter((t) => t.type !== 'COMMENT');
  let pos = 0;
  let astCounter = 0;
  let symCounter = 0;
  const symbols: SymbolArtifact[] = [];
  const ir: IrInstructionArtifact[] = [];
  const optimizations: OptimizationDiffArtifact[] = [];
  const target: TargetInstructionArtifact[] = [];

  const peek = (offset = 0) => toks[pos + offset];
  const next = () => toks[pos++];
  const makeAst = (
    type: string,
    label: string,
    span: SourceSpan | null,
    children: AstNodeArtifact[] = [],
    attributes: Record<string, string | number | boolean | null> = {}
  ): AstNodeArtifact => ({
    id: `clike-ast-${++astCounter}`,
    type,
    label,
    detail: Object.entries(attributes)
      .slice(0, 3)
      .map(([k, v]) => `${k}=${String(v)}`)
      .join(', '),
    span,
    attributes,
    children,
  });

  const addSym = (
    name: string,
    kind: SymbolArtifact['kind'],
    scope: string,
    dataType: string | undefined,
    flags: string[],
    line: number
  ) => {
    symbols.push({
      id: `clike-sym-${++symCounter}`,
      name,
      kind,
      scope,
      scopeType: scope === 'global' ? 'translation_unit' : 'block',
      dataType,
      flags,
      line,
      referencedLines: [line],
    });
  };

  const syntaxErr = (tok: TokenArtifact | undefined, message: string, hint: string): CompilerDiagnostic => ({
    category: 'syntax_error',
    stage: 'syntax_analysis',
    message,
    beginnerExplanation: hint,
    span: tok?.span ?? toks[toks.length - 1]?.span ?? { startLine: 1, startCol: 1, endLine: 1, endCol: 2 },
    rawDiagnostic: `syntax error: ${message}${tok ? ` near '${tok.value}' (line ${tok.span.startLine}:${tok.span.startCol})` : ''}`,
  });

  // Quick structural brace/paren balance check first so unclosed blocks catch exact span cleanly
  const delimStack: { open: string; tok: TokenArtifact }[] = [];
  const pairs: Record<string, string> = { '(': ')', '{': '}', '[': ']' };
  const closeToOpen: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  for (const t of toks) {
    if (t.value in pairs) delimStack.push({ open: t.value, tok: t });
    else if (t.value in closeToOpen) {
      const top = delimStack.pop();
      if (!top || top.open !== closeToOpen[t.value]) {
        return {
          ast: null,
          symbols,
          ir,
          optimizations,
          target,
          syntaxError: syntaxErr(
            t,
            `Unmatched closing '${t.value}'`,
            `Found '${t.value}' at line ${t.span.startLine}:${t.span.startCol} without a matching opening '${closeToOpen[t.value]}'.`
          ),
        };
      }
    }
  }
  if (delimStack.length > 0) {
    const unclosed = delimStack[delimStack.length - 1].tok;
    return {
      ast: null,
      symbols,
      ir,
      optimizations,
      target,
      syntaxError: syntaxErr(
        unclosed,
        `Unclosed '${unclosed.value}'`,
        `Opened '${unclosed.value}' at line ${unclosed.span.startLine}:${unclosed.span.startCol} without a matching '${pairs[unclosed.value]}'.`
      ),
    };
  }

  let irCount = 0;
  let tgtCount = 0;
  const emit = (block: string, opcode: string, operands: string, span: SourceSpan | null) => {
    const text = `${opcode} ${operands}`.trim();
    ir.push({
      id: `clike-ir-${++irCount}`,
      index: irCount,
      block,
      opcode,
      operands,
      text,
      span,
      provenance: 'educational-abstraction',
    });
    target.push({
      id: `clike-tgt-${++tgtCount}`,
      offset: String((tgtCount - 1) * 4).padStart(4, '0'),
      section: block,
      opcode,
      operand: operands,
      text,
      span,
      provenance: 'educational-abstraction',
    });
  };

  const parseStatementOrDecl = (scope: string): { node: AstNodeArtifact; error?: CompilerDiagnostic } => {
    const cur = peek();
    if (!cur) {
      return { node: makeAst('Empty', 'Empty', null) };
    }

    if (cur.type === 'PREPROCESSOR') {
      const t = next();
      return { node: makeAst('PreprocessorDirective', t.value, t.span) };
    }

    if (lang === 'java' && (cur.value === 'package' || cur.value === 'import')) {
      const start = next();
      const parts: string[] = [];
      while (peek() && peek()!.value !== ';') {
        parts.push(next()!.value);
      }
      if (!peek() || peek()!.value !== ';') {
        return {
          node: makeAst('Error', 'Error', start.span),
          error: syntaxErr(peek() || start, "Expected ';' after import/package statement", "Java package and import lines must end with ';'."),
        };
      }
      next();
      return {
        node: makeAst(
          start.value === 'import' ? 'ImportDecl' : 'PackageDecl',
          `${start.value} ${parts.join('')}`,
          start.span
        ),
      };
    }

    if (cur.value === '{') {
      const open = next();
      const children: AstNodeArtifact[] = [];
      while (peek() && peek()!.value !== '}') {
        const res = parseStatementOrDecl(scope);
        if (res.error) return res;
        children.push(res.node);
      }
      if (peek()?.value === '}') next();
      return { node: makeAst('CompoundStmt', 'Block { ... }', open.span, children) };
    }

    // Class / Struct definition
    if (
      cur.value === 'class' ||
      cur.value === 'struct' ||
      (lang === 'java' && ['public', 'private', 'protected'].includes(cur.value) && (peek(1)?.value === 'class' || peek(2)?.value === 'class'))
    ) {
      const start = cur;
      const modifiers: string[] = [];
      while (peek() && !['class', 'struct'].includes(peek()!.value)) {
        modifiers.push(next()!.value);
      }
      const kw = next()!;
      const nameTok = next();
      if (!nameTok || nameTok.type !== 'IDENTIFIER') {
        return {
          node: makeAst('Error', 'Error', kw.span),
          error: syntaxErr(nameTok, `Expected name after '${kw.value}'`, `Provide a valid class/struct name after '${kw.value}'.`),
        };
      }
      addSym(nameTok.value, 'class', scope, kw.value, modifiers, nameTok.span.startLine);
      while (peek() && peek()!.value !== '{' && peek()!.value !== ';') next();
      if (peek()?.value === '{') {
        const bodyRes = parseStatementOrDecl(nameTok.value);
        if (bodyRes.error) return bodyRes;
        return {
          node: makeAst('ClassDecl', `${kw.value} ${nameTok.value}`, start.span, [bodyRes.node], { name: nameTok.value }),
        };
      }
      if (peek()?.value === ';') next();
      return { node: makeAst('ClassDecl', `${kw.value} ${nameTok.value}`, start.span) };
    }

    // Control flow: if / for / while
    if (cur.value === 'if' || cur.value === 'while' || cur.value === 'for') {
      const kw = next()!;
      if (peek()?.value !== '(') {
        return {
          node: makeAst('Error', 'Error', kw.span),
          error: syntaxErr(peek() || kw, `Expected '(' after '${kw.value}'`, `C/C++/Java '${kw.value}' conditions must be wrapped in parentheses: ${kw.value} (...)`),
        };
      }
      next();
      const condTokens: TokenArtifact[] = [];
      let depth = 1;
      while (peek() && depth > 0) {
        const tk = next()!;
        if (tk.value === '(') depth++;
        else if (tk.value === ')') {
          depth--;
          if (depth === 0) break;
        }
        condTokens.push(tk);
      }
      const condText = condTokens.map((t) => t.value).join(' ');
      emit(scope, kw.value === 'if' ? 'BRANCH' : 'LOOP_HEAD', condText, kw.span);
      const bodyRes = parseStatementOrDecl(scope);
      if (bodyRes.error) return bodyRes;
      const children = [makeAst('Condition', condText || 'true', kw.span), bodyRes.node];
      if (kw.value === 'if' && peek()?.value === 'else') {
        next();
        const elseRes = parseStatementOrDecl(scope);
        if (elseRes.error) return elseRes;
        children.push(makeAst('ElseBranch', 'else', elseRes.node.span, [elseRes.node]));
      }
      return {
        node: makeAst(
          kw.value === 'if' ? 'IfStmt' : kw.value === 'for' ? 'ForStmt' : 'WhileStmt',
          `${kw.value} (${condText})`,
          kw.span,
          children
        ),
      };
    }

    if (cur.value === 'return') {
      const kw = next()!;
      const exprToks: string[] = [];
      while (peek() && peek()!.value !== ';') {
        exprToks.push(next()!.value);
      }
      if (peek()?.value !== ';') {
        return {
          node: makeAst('Error', 'Error', kw.span),
          error: syntaxErr(peek() || kw, "Missing ';' after return statement", `End the return statement on line ${kw.span.startLine} with a semicolon ';'.`),
        };
      }
      next();
      emit(scope, 'RETURN', exprToks.join(' ') || 'void', kw.span);
      return {
        node: makeAst('ReturnStmt', `return ${exprToks.join(' ')}`.trim(), kw.span),
      };
    }

    // Declaration or function header starting with modifier / type keyword
    if (
      TYPE_KEYWORDS.has(cur.value) ||
      ['public', 'private', 'protected', 'static', 'final', 'const', 'unsigned', 'long', 'short'].includes(cur.value)
    ) {
      const start = cur;
      const mods: string[] = [];
      while (
        peek() &&
        ['public', 'private', 'protected', 'static', 'final', 'const', 'inline', 'virtual', 'unsigned', 'long', 'short'].includes(
          peek()!.value
        )
      ) {
        mods.push(next()!.value);
      }
      const typeTok = peek();
      const nameTok = peek(1);
      if (typeTok && nameTok && nameTok.type === 'IDENTIFIER') {
        // Check function declaration: type name ( params ) { ... }
        if (peek(2)?.value === '(') {
          next(); // type
          next(); // name
          next(); // '('
          const params: AstNodeArtifact[] = [];
          const fnScope = nameTok.value;
          addSym(fnScope, 'function', scope, typeTok.value, mods, nameTok.span.startLine);
          emit(fnScope, 'FUNC_BEGIN', `${typeTok.value} ${fnScope}(...)`, start.span);
          while (peek() && peek()!.value !== ')') {
            const pParts: TokenArtifact[] = [];
            while (peek() && peek()!.value !== ',' && peek()!.value !== ')') {
              pParts.push(next()!);
            }
            if (pParts.length > 0) {
              const pName = pParts[pParts.length - 1];
              const pType = pParts.slice(0, -1).map((t) => t.value).join(' ') || 'var';
              if (pName.type === 'IDENTIFIER') {
                addSym(pName.value, 'parameter', fnScope, pType, ['param'], pName.span.startLine);
              }
              params.push(makeAst('ParamDecl', pParts.map((t) => t.value).join(' '), pName.span));
            }
            if (peek()?.value === ',') next();
          }
          if (peek()?.value === ')') next();
          if (peek()?.value === '{') {
            const bodyRes = parseStatementOrDecl(fnScope);
            if (bodyRes.error) return bodyRes;
            emit(fnScope, 'FUNC_END', fnScope, bodyRes.node.span);
            return {
              node: makeAst(
                'FunctionDecl',
                `${typeTok.value} ${fnScope}(...)`,
                start.span,
                [...params, bodyRes.node],
                { returnType: typeTok.value, name: fnScope }
              ),
            };
          }
          if (peek()?.value === ';') next();
          return {
            node: makeAst('FunctionPrototype', `${typeTok.value} ${fnScope}(...)`, start.span, params),
          };
        }

        // Variable declaration
        next(); // type
        next(); // name
        const initParts: TokenArtifact[] = [];
        while (peek() && peek()!.value !== ';') {
          initParts.push(next()!);
        }
        if (peek()?.value !== ';') {
          return {
            node: makeAst('Error', 'Error', nameTok.span),
            error: syntaxErr(peek() || nameTok, `Expected ';' after declaration of '${nameTok.value}'`, `Add a semicolon ';' at the end of line ${nameTok.span.startLine}.`),
          };
        }
        next();
        addSym(nameTok.value, 'variable', scope, typeTok.value, mods, nameTok.span.startLine);
        const initExpr = initParts.filter((t) => t.value !== '=').map((t) => t.value).join(' ');
        emit(scope, 'DECLARE', `${typeTok.value} ${nameTok.value}${initExpr ? ` = ${initExpr}` : ''}`, start.span);
        return {
          node: makeAst('VarDecl', `${typeTok.value} ${nameTok.value}`, start.span, [], {
            type: typeTok.value,
            name: nameTok.value,
            ...(initExpr ? { init: initExpr } : {}),
          }),
        };
      }
    }

    // Fallback expression / using namespace statement ending in ';'
    const exprStart = cur;
    const exprToks: TokenArtifact[] = [];
    while (peek() && peek()!.value !== ';' && peek()!.value !== '}') {
      exprToks.push(next()!);
    }
    if (peek()?.value !== ';') {
      return {
        node: makeAst('Error', 'Error', exprStart.span),
        error: syntaxErr(
          peek() || exprStart,
          "Expected ';' at end of statement",
          `Statements in ${lang.toUpperCase()} must terminate with ';'. Check line ${exprStart.span.startLine}.`
        ),
      };
    }
    next();
    const exprText = exprToks.map((t) => t.value).join(' ');
    emit(scope, 'EVAL', exprText, exprStart.span);
    return {
      node: makeAst('ExprStmt', exprText || ';', exprStart.span),
    };
  };

  const rootChildren: AstNodeArtifact[] = [];
  while (pos < toks.length) {
    const res = parseStatementOrDecl('global');
    if (res.error) {
      return { ast: null, symbols, ir, optimizations, target, syntaxError: res.error };
    }
    rootChildren.push(res.node);
  }

  // Track symbol references across tokens
  const refLines = new Map<string, Set<number>>();
  for (const t of toks) {
    if (t.type === 'IDENTIFIER') {
      if (!refLines.has(t.value)) refLines.set(t.value, new Set());
      refLines.get(t.value)!.add(t.span.startLine);
    }
  }
  for (const sym of symbols) {
    sym.referencedLines = Array.from(refLines.get(sym.name) ?? []).sort((a, b) => a - b);
  }

  // Simple honest constant-expression scan on tokens (e.g. "2 + 3") for fallback optimization reporting
  for (let idx = 0; idx < toks.length - 2; idx++) {
    const a = toks[idx];
    const op = toks[idx + 1];
    const b = toks[idx + 2];
    if (
      a.type === 'NUMBER' &&
      b.type === 'NUMBER' &&
      ['+', '-', '*', '/'].includes(op.value)
    ) {
      const av = Number(a.value);
      const bv = Number(b.value);
      if (Number.isFinite(av) && Number.isFinite(bv) && !(op.value === '/' && bv === 0)) {
        const val =
          op.value === '+' ? av + bv : op.value === '-' ? av - bv : op.value === '*' ? av * bv : av / bv;
        optimizations.push({
          id: `clike-opt-${optimizations.length + 1}`,
          passName: 'Constant Folding Candidate',
          kind: 'constant_folding',
          originalText: `${a.value} ${op.value} ${b.value}`,
          optimizedText: String(val),
          status: 'modified',
          explanation: `Constant arithmetic '${a.value} ${op.value} ${b.value}' folds at compile time to ${val}.`,
          span: a.span,
        });
      }
    }
  }

  if (optimizations.length === 0) {
    optimizations.push({
      id: 'clike-opt-none',
      passName: 'Compile-Time Optimization Scan',
      kind: 'none',
      originalText: 'No constant folding or compiler optimization transformation detected',
      optimizedText: 'Unchanged',
      status: 'unchanged',
      explanation: 'No constant-folding transformations applied in parser preview.',
      span: null,
    });
  }

  const root = makeAst(
    lang === 'java' ? 'CompilationUnit' : 'TranslationUnit',
    lang === 'java' ? 'CompilationUnit' : 'TranslationUnit',
    rootChildren[0]?.span ?? null,
    rootChildren
  );

  return { ast: root, symbols, ir, optimizations, target, syntaxError: null };
}
