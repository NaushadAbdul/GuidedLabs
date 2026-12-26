import { tokenizeCLike } from '@/lib/compiler-viz/clike-parser';
import type { TokenArtifact } from '@/lib/compiler-viz/types';
import type {
  CallStackFrame,
  ConceptualMemoryCell,
  ExecutionStep,
  VariableSnapshot,
} from './types';

export type CLikeTraceLanguage = 'c' | 'cpp' | 'java';

export interface CLikeTraceOptions {
  stdin?: string;
  stdinLines?: string[];
}

export interface CLikeTraceResult {
  steps: ExecutionStep[];
  stdout: string;
  stderr: string;
  needsInput?: boolean;
  inputPrompt?: string;
  truncated?: boolean;
  errorKind?: 'syntax' | 'runtime' | 'unsupported';
  notice?: string;
}

const MAX_STEPS = 120;
const MAX_LOOP_ITERATIONS = 60;
const MAX_CALL_DEPTH = 24;

// ---------- Type & AST definitions ----------

const BASE_TYPE_KEYWORDS = new Set([
  'void',
  'int',
  'long',
  'short',
  'byte',
  'char',
  'float',
  'double',
  'bool',
  'boolean',
  'string',
  'String',
  'auto',
  'size_t',
  'unsigned',
  'signed',
  'Scanner',
  'vector',
]);

const QUALIFIER_KEYWORDS = new Set([
  'const',
  'final',
  'static',
  'public',
  'private',
  'protected',
]);

type PrimitiveKind =
  | 'int'
  | 'float'
  | 'double'
  | 'char'
  | 'bool'
  | 'string'
  | 'void'
  | 'scanner';

type RuntimeVal =
  | { kind: 'int'; value: number }
  | { kind: 'float' | 'double'; value: number }
  | { kind: 'char'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'string'; value: string }
  | { kind: 'void'; value: undefined }
  | { kind: 'scanner'; value: 'System.in' }
  | { kind: 'array'; elemType: string; items: RuntimeVal[]; addr: string }
  | {
      kind: 'ptr';
      targetFrameIdx: number;
      targetScopeIdx: number;
      targetName: string;
      addr: string;
      baseType: string;
    };

interface VarDeclItem {
  name: string;
  isPtr: boolean;
  isArray: boolean;
  arraySize?: Expr;
  init?: Expr;
  initArray?: Expr[];
  vectorArgs?: Expr[];
}

type Stmt =
  | { kind: 'block'; line: number; body: Stmt[] }
  | { kind: 'empty'; line: number }
  | { kind: 'var_decl'; line: number; typeName: string; items: VarDeclItem[] }
  | { kind: 'if'; line: number; cond: Expr; thenBranch: Stmt; elseBranch?: Stmt }
  | { kind: 'while'; line: number; cond: Expr; body: Stmt }
  | { kind: 'do_while'; line: number; cond: Expr; body: Stmt }
  | { kind: 'for'; line: number; init?: Stmt; cond?: Expr; update?: Expr; body: Stmt }
  | { kind: 'for_each'; line: number; typeName: string; varName: string; iterable: Expr; body: Stmt }
  | {
      kind: 'switch';
      line: number;
      expr: Expr;
      cases: { value?: Expr; body: Stmt[] }[];
    }
  | { kind: 'return'; line: number; expr?: Expr }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'cout'; line: number; items: Expr[] }
  | { kind: 'cin'; line: number; targets: Expr[] }
  | { kind: 'getline'; line: number; target: Expr }
  | { kind: 'scanf'; line: number; fmt: string; targets: Expr[] }
  | { kind: 'printf'; line: number; fmt: Expr; args: Expr[] }
  | { kind: 'sysout'; line: number; args: Expr[]; newline: boolean }
  | { kind: 'puts'; line: number; arg: Expr; newline: boolean }
  | { kind: 'expr'; line: number; expr: Expr };

type Expr =
  | { kind: 'literal'; line: number; litType: PrimitiveKind; value: number | string | boolean }
  | { kind: 'ident'; line: number; name: string }
  | { kind: 'unary'; line: number; op: string; arg: Expr }
  | { kind: 'postfix'; line: number; op: '++' | '--'; arg: Expr }
  | { kind: 'cast'; line: number; targetType: string; arg: Expr }
  | { kind: 'binary'; line: number; op: string; left: Expr; right: Expr }
  | { kind: 'ternary'; line: number; cond: Expr; thenExpr: Expr; elseExpr: Expr }
  | { kind: 'assign'; line: number; op: string; target: Expr; value: Expr }
  | { kind: 'index'; line: number; obj: Expr; index: Expr }
  | { kind: 'member'; line: number; obj: Expr; prop: string }
  | { kind: 'call'; line: number; callee: Expr; args: Expr[] }
  | { kind: 'new_array'; line: number; elemType: string; size?: Expr; items?: Expr[] }
  | { kind: 'new_scanner'; line: number };

interface FuncDef {
  name: string;
  returnType: string;
  params: { typeName: string; name: string; isArray: boolean; isPtr: boolean }[];
  body: Stmt;
  line: number;
}

class ParseError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

class PauseForInputSignal {
  prompt: string;
  line: number;
  constructor(prompt: string, line: number) {
    this.prompt = prompt;
    this.line = line;
  }
}

class ReturnSignal {
  val: RuntimeVal;
  constructor(val: RuntimeVal) {
    this.val = val;
  }
}

class BreakSignal {}
class ContinueSignal {}

class RuntimeStopError extends Error {
  kind: 'runtime' | 'unsupported';
  line: number;
  constructor(message: string, line: number, kind: 'runtime' | 'unsupported' = 'runtime') {
    super(message);
    this.line = line;
    this.kind = kind;
  }
}

// ---------- Token Preprocessing ----------

function preprocessTokens(
  rawTokens: TokenArtifact[],
  language: CLikeTraceLanguage
): { tokens: TokenArtifact[]; defines: Map<string, TokenArtifact[]> } {
  const defines = new Map<string, TokenArtifact[]>();
  const filtered: TokenArtifact[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const tk = rawTokens[i];
    if (tk.type === 'COMMENT') continue;

    if (tk.type === 'PREPROCESSOR') {
      // Parse simple #define NAME VALUE
      const m = tk.raw.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/);
      if (m) {
        const rhsLex = tokenizeCLike(m[2].trim(), language === 'java' ? 'c' : language);
        if (!rhsLex.error && rhsLex.tokens.length > 0) {
          defines.set(
            m[1],
            rhsLex.tokens.map((t) => ({
              ...t,
              span: tk.span,
            }))
          );
        }
      }
      continue;
    }

    // Collapse `std :: ident` -> `ident`
    if (
      language === 'cpp' &&
      tk.value === 'std' &&
      rawTokens[i + 1]?.value === '::' &&
      rawTokens[i + 2]
    ) {
      i += 1; // skip `std` and `::`; next iteration pushes the resolved identifier
      continue;
    }

    const macro = tk.type === 'IDENTIFIER' ? defines.get(tk.value) : undefined;
    if (macro) {
      for (const mt of macro) {
        filtered.push({ ...mt, span: tk.span });
      }
      continue;
    }

    filtered.push(tk);
  }

  return { tokens: filtered, defines };
}

// ---------- Recursive-Descent Parser ----------

class CLikeParser {
  private tokens: TokenArtifact[];
  private pos = 0;
  private lang: CLikeTraceLanguage;

  constructor(tokens: TokenArtifact[], lang: CLikeTraceLanguage) {
    this.tokens = tokens;
    this.lang = lang;
  }

  private atEnd(): boolean {
    return this.pos >= this.tokens.length;
  }

  private peek(offset = 0): TokenArtifact | undefined {
    return this.tokens[this.pos + offset];
  }

  private curLine(): number {
    return this.peek()?.span.startLine ?? this.tokens[this.tokens.length - 1]?.span.startLine ?? 1;
  }

  private advance(): TokenArtifact {
    return this.tokens[this.pos++];
  }

  private check(value: string, offset = 0): boolean {
    return this.peek(offset)?.value === value;
  }

  private match(...values: string[]): TokenArtifact | null {
    const t = this.peek();
    if (t && values.includes(t.value)) {
      this.pos++;
      return t;
    }
    return null;
  }

  private expect(value: string, errMsg?: string): TokenArtifact {
    const t = this.peek();
    if (!t || t.value !== value) {
      throw new ParseError(
        errMsg || `Expected '${value}' near '${t?.value ?? 'end of file'}' (line ${this.curLine()}).`,
        this.curLine()
      );
    }
    this.pos++;
    return t;
  }

  private isTypeStart(offset = 0): boolean {
    const t = this.peek(offset);
    if (!t) return false;
    if (QUALIFIER_KEYWORDS.has(t.value)) {
      const next = this.peek(offset + 1);
      if (!next) return false;
      return QUALIFIER_KEYWORDS.has(next.value) || BASE_TYPE_KEYWORDS.has(next.value);
    }
    return BASE_TYPE_KEYWORDS.has(t.value);
  }

  private parseTypeSpec(): { typeName: string; isArraySuffixHint: boolean } {
    while (this.peek() && QUALIFIER_KEYWORDS.has(this.peek()!.value)) {
      this.advance();
    }
    const parts: string[] = [];
    while (this.peek() && BASE_TYPE_KEYWORDS.has(this.peek()!.value)) {
      const tok = this.advance();
      parts.push(tok.value);
      if (tok.value === 'vector' && this.check('<')) {
        this.advance(); // <
        let inner = '';
        let depth = 1;
        while (!this.atEnd() && depth > 0) {
          const gt = this.advance();
          if (gt.value === '<') depth++;
          else if (gt.value === '>') depth--;
          if (depth > 0) inner += gt.value;
        }
        parts[parts.length - 1] = `vector<${inner || 'int'}>`;
        break;
      }
      // Don't swallow variable names if two type tokens don't pair
      if (!['unsigned', 'signed', 'long', 'short'].includes(tok.value)) break;
    }

    let isArraySuffixHint = false;
    if (this.check('[') && this.peek(1)?.value === ']') {
      this.advance();
      this.advance();
      isArraySuffixHint = true;
    }

    return { typeName: parts.join(' ') || 'int', isArraySuffixHint };
  }

  parseProgram(): { functions: Map<string, FuncDef>; globals: Stmt[]; mainClassFound: boolean } {
    const functions = new Map<string, FuncDef>();
    const globals: Stmt[] = [];
    let mainClassFound = this.lang !== 'java';

    while (!this.atEnd()) {
      const cur = this.peek()!;

      // C++ using namespace std;
      if (cur.value === 'using') {
        while (!this.atEnd() && !this.check(';')) this.advance();
        this.match(';');
        continue;
      }

      // Java package / import
      if (cur.value === 'package' || cur.value === 'import') {
        while (!this.atEnd() && !this.check(';')) this.advance();
        this.match(';');
        continue;
      }

      // Java class wrapper: [public|final] class Name { ... }
      if (
        this.lang === 'java' &&
        (cur.value === 'class' ||
          (['public', 'private', 'protected', 'final', 'abstract'].includes(cur.value) &&
            (this.peek(1)?.value === 'class' || this.peek(2)?.value === 'class')))
      ) {
        mainClassFound = true;
        while (!this.atEnd() && !this.check('{')) this.advance();
        this.expect('{', 'Expected `{` to open Java class body.');
        while (!this.atEnd() && !this.check('}')) {
          this.parseTopLevelMember(functions, globals);
        }
        this.expect('}', 'Expected `}` to close Java class body.');
        continue;
      }

      this.parseTopLevelMember(functions, globals);
    }

    return { functions, globals, mainClassFound };
  }

  private parseTopLevelMember(functions: Map<string, FuncDef>, globals: Stmt[]) {
    if (this.check(';')) {
      this.advance();
      return;
    }

    const startLine = this.curLine();

    if (this.isTypeStart()) {
      const savedPos = this.pos;
      const { typeName, isArraySuffixHint } = this.parseTypeSpec();
      // Skip pointer stars on return type
      while (this.check('*')) this.advance();

      const nameTok = this.peek();
      if (nameTok && (nameTok.type === 'IDENTIFIER' || nameTok.value === 'main')) {
        const afterName = this.peek(1);
        // Function definition: type name(...) { ... }
        if (afterName?.value === '(') {
          this.advance(); // consume function name
          this.expect('(');
          const params: FuncDef['params'] = [];
          if (!this.check(')')) {
            // Handle C `int main(void)`
            if (this.check('void') && this.peek(1)?.value === ')') {
              this.advance();
            } else {
              do {
                const pType = this.parseTypeSpec();
                let isPtr = false;
                if (this.match('*')) isPtr = true;
                if (this.match('&')) {
                  // C++ reference parameter treated gracefully
                }
                const pNameTok = this.peek();
                const pName =
                  pNameTok && (pNameTok.type === 'IDENTIFIER' || pNameTok.type === 'KEYWORD')
                    ? this.advance().value
                    : `arg${params.length}`;
                let pIsArr = pType.isArraySuffixHint;
                if (this.check('[')) {
                  pIsArr = true;
                  this.advance();
                  while (!this.atEnd() && !this.check(']')) this.advance();
                  this.match(']');
                }
                params.push({
                  typeName: pType.typeName,
                  name: pName,
                  isArray: pIsArr,
                  isPtr,
                });
              } while (this.match(','));
            }
          }
          this.expect(')');
          // Java `throws ...`
          if (this.match('throws')) {
            while (!this.atEnd() && !this.check('{') && !this.check(';')) this.advance();
          }
          if (this.match(';')) {
            // Forward prototype declaration
            return;
          }
          const body = this.parseBlock();
          functions.set(nameTok.value, {
            name: nameTok.value,
            returnType: typeName,
            params,
            body,
            line: startLine,
          });
          return;
        }
      }

      // Restore and parse global variable declaration
      this.pos = savedPos;
      void isArraySuffixHint;
      globals.push(this.parseVarDecl(true));
      return;
    }

    // Unexpected top-level construct -> skip safely up to `;` or block
    const stmt = this.parseStmt();
    globals.push(stmt);
  }

  private parseBlock(): Stmt {
    const line = this.curLine();
    this.expect('{');
    const body: Stmt[] = [];
    while (!this.atEnd() && !this.check('}')) {
      body.push(this.parseStmt());
    }
    this.expect('}', 'Missing closing `}` for code block.');
    return { kind: 'block', line, body };
  }

  private parseStmt(): Stmt {
    const line = this.curLine();

    if (this.check(';')) {
      this.advance();
      return { kind: 'empty', line };
    }
    if (this.check('{')) {
      return this.parseBlock();
    }
    if (this.match('if')) {
      this.expect('(');
      const cond = this.parseExpr();
      this.expect(')');
      const thenBranch = this.parseStmt();
      let elseBranch: Stmt | undefined;
      if (this.match('else')) {
        elseBranch = this.parseStmt();
      }
      return { kind: 'if', line, cond, thenBranch, elseBranch };
    }
    if (this.match('while')) {
      this.expect('(');
      const cond = this.parseExpr();
      this.expect(')');
      const body = this.parseStmt();
      return { kind: 'while', line, cond, body };
    }
    if (this.match('do')) {
      const body = this.parseStmt();
      this.expect('while');
      this.expect('(');
      const cond = this.parseExpr();
      this.expect(')');
      this.expect(';');
      return { kind: 'do_while', line, cond, body };
    }
    if (this.match('for')) {
      this.expect('(');
      // Detect enhanced/range-based for: `for (type name : iterable)`
      if (this.isRangeForLoop()) {
        const { typeName } = this.parseTypeSpec();
        const varTok = this.advance();
        this.expect(':');
        const iterable = this.parseExpr();
        this.expect(')');
        const body = this.parseStmt();
        return { kind: 'for_each', line, typeName, varName: varTok.value, iterable, body };
      }

      let init: Stmt | undefined;
      if (!this.check(';')) {
        if (this.isTypeStart()) {
          init = this.parseVarDecl(true);
        } else {
          init = { kind: 'expr', line: this.curLine(), expr: this.parseExpr() };
          this.expect(';');
        }
      } else {
        this.advance();
      }

      let cond: Expr | undefined;
      if (!this.check(';')) {
        cond = this.parseExpr();
      }
      this.expect(';');

      let update: Expr | undefined;
      if (!this.check(')')) {
        update = this.parseExpr();
      }
      this.expect(')');
      const body = this.parseStmt();
      return { kind: 'for', line, init, cond, update, body };
    }
    if (this.match('switch')) {
      this.expect('(');
      const expr = this.parseExpr();
      this.expect(')');
      this.expect('{');
      const cases: { value?: Expr; body: Stmt[] }[] = [];
      while (!this.atEnd() && !this.check('}')) {
        if (this.match('case')) {
          const val = this.parseExpr();
          this.expect(':');
          const body: Stmt[] = [];
          while (!this.atEnd() && !this.check('case') && !this.check('default') && !this.check('}')) {
            body.push(this.parseStmt());
          }
          cases.push({ value: val, body });
        } else if (this.match('default')) {
          this.expect(':');
          const body: Stmt[] = [];
          while (!this.atEnd() && !this.check('case') && !this.check('default') && !this.check('}')) {
            body.push(this.parseStmt());
          }
          cases.push({ body });
        } else {
          this.advance();
        }
      }
      this.expect('}');
      return { kind: 'switch', line, expr, cases };
    }
    if (this.match('return')) {
      let expr: Expr | undefined;
      if (!this.check(';')) {
        expr = this.parseExpr();
      }
      this.expect(';');
      return { kind: 'return', line, expr };
    }
    if (this.match('break')) {
      this.expect(';');
      return { kind: 'break', line };
    }
    if (this.match('continue')) {
      this.expect(';');
      return { kind: 'continue', line };
    }

    // C++ `cout << ...`
    if (this.lang === 'cpp' && this.check('cout') && this.peek(1)?.value === '<<') {
      this.advance();
      const items: Expr[] = [];
      while (this.match('<<')) {
        items.push(this.parseCoutSegmentExpr());
      }
      this.expect(';');
      return { kind: 'cout', line, items };
    }

    // C++ `cin >> ...`
    if (this.lang === 'cpp' && this.check('cin') && this.peek(1)?.value === '>>') {
      this.advance();
      const targets: Expr[] = [];
      while (this.match('>>')) {
        targets.push(this.parsePostfix());
      }
      this.expect(';');
      return { kind: 'cin', line, targets };
    }

    // C++ `getline(cin, str);`
    if (this.lang === 'cpp' && this.check('getline') && this.peek(1)?.value === '(') {
      this.advance();
      this.expect('(');
      this.parseExpr(); // cin
      this.expect(',');
      const target = this.parseExpr();
      this.expect(')');
      this.expect(';');
      return { kind: 'getline', line, target };
    }

    // C / C++ `scanf("...", &x, ...)`
    if (this.check('scanf') && this.peek(1)?.value === '(') {
      this.advance();
      this.expect('(');
      const fmtTok = this.peek();
      const fmt = fmtTok?.type === 'STRING' ? unescapeLiteral(this.advance().raw) : '';
      const targets: Expr[] = [];
      while (this.match(',')) {
        targets.push(this.parseExpr());
      }
      this.expect(')');
      this.expect(';');
      return { kind: 'scanf', line, fmt, targets };
    }

    // C / C++ `printf(fmt, ...)`
    if (this.check('printf') && this.peek(1)?.value === '(') {
      this.advance();
      this.expect('(');
      const fmt = this.parseExpr();
      const args: Expr[] = [];
      while (this.match(',')) {
        args.push(this.parseExpr());
      }
      this.expect(')');
      this.expect(';');
      return { kind: 'printf', line, fmt, args };
    }

    // C `puts(str)` / `putchar(ch)`
    if ((this.check('puts') || this.check('putchar')) && this.peek(1)?.value === '(') {
      const isPuts = this.advance().value === 'puts';
      this.expect('(');
      const arg = this.parseExpr();
      this.expect(')');
      this.expect(';');
      return { kind: 'puts', line, arg, newline: isPuts };
    }

    // Java `System.out.println(...)` / `System.out.print(...)` / `System.out.printf(...)`
    if (
      this.lang === 'java' &&
      this.check('System') &&
      this.peek(1)?.value === '.' &&
      this.peek(2)?.value === 'out' &&
      this.peek(3)?.value === '.' &&
      ['println', 'print', 'printf'].includes(this.peek(4)?.value ?? '')
    ) {
      this.pos += 4;
      const method = this.advance().value;
      this.expect('(');
      const args: Expr[] = [];
      if (!this.check(')')) {
        do {
          args.push(this.parseExpr());
        } while (this.match(','));
      }
      this.expect(')');
      this.expect(';');
      if (method === 'printf' && args.length >= 1) {
        return { kind: 'printf', line, fmt: args[0], args: args.slice(1) };
      }
      return { kind: 'sysout', line, args, newline: method === 'println' };
    }

    if (this.isTypeStart()) {
      return this.parseVarDecl(true);
    }

    const expr = this.parseExpr();
    this.expect(';', `Missing semicolon ';' on line ${line}.`);
    return { kind: 'expr', line, expr };
  }

  private isRangeForLoop(): boolean {
    if (!this.isTypeStart()) return false;
    let i = 0;
    while (this.peek(i) && (QUALIFIER_KEYWORDS.has(this.peek(i)!.value) || BASE_TYPE_KEYWORDS.has(this.peek(i)!.value))) {
      i++;
    }
    if (this.peek(i)?.value === '[' && this.peek(i + 1)?.value === ']') i += 2;
    if (this.peek(i)?.value === '&') i++;
    const name = this.peek(i);
    const colon = this.peek(i + 1);
    return Boolean(name && colon?.value === ':');
  }

  private parseVarDecl(expectSemi: boolean): Stmt {
    const line = this.curLine();
    const { typeName, isArraySuffixHint } = this.parseTypeSpec();
    const items: VarDeclItem[] = [];

    do {
      const isPtr = Boolean(this.match('*'));
      const nameTok = this.peek();
      if (!nameTok || (nameTok.type !== 'IDENTIFIER' && nameTok.type !== 'KEYWORD')) {
        throw new ParseError(`Expected variable name after type '${typeName}' on line ${line}.`, line);
      }
      const name = this.advance().value;

      let isArray = isArraySuffixHint;
      let arraySize: Expr | undefined;
      if (this.match('[')) {
        isArray = true;
        if (!this.check(']')) {
          arraySize = this.parseExpr();
        }
        this.expect(']');
      }

      let init: Expr | undefined;
      let initArray: Expr[] | undefined;
      let vectorArgs: Expr[] | undefined;

      if (typeName.startsWith('vector<') && this.match('(')) {
        isArray = true;
        vectorArgs = [];
        if (!this.check(')')) {
          do {
            vectorArgs.push(this.parseExpr());
          } while (this.match(','));
        }
        this.expect(')');
      } else if (this.match('=')) {
        if (this.match('{')) {
          isArray = true;
          initArray = [];
          if (!this.check('}')) {
            do {
              initArray.push(this.parseExpr());
            } while (this.match(','));
          }
          this.expect('}');
        } else {
          init = this.parseExpr();
          if (init.kind === 'new_array') isArray = true;
        }
      }

      items.push({ name, isPtr, isArray, arraySize, init, initArray, vectorArgs });
    } while (this.match(','));

    if (expectSemi) {
      this.expect(';', `Missing semicolon ';' after declaration on line ${line}.`);
    }
    return { kind: 'var_decl', line, typeName, items };
  }

  // In `cout << a << b`, stop before top-level `<<` or `;`
  private parseCoutSegmentExpr(): Expr {
    return this.parseShiftBounded(true);
  }

  private parseExpr(): Expr {
    return this.parseAssign();
  }

  private parseAssign(): Expr {
    const left = this.parseTernary();
    const opTok = this.match('=', '+=', '-=', '*=', '/=', '%=');
    if (opTok) {
      const value = this.parseAssign();
      return { kind: 'assign', line: left.line, op: opTok.value, target: left, value };
    }
    return left;
  }

  private parseTernary(): Expr {
    const cond = this.parseOr();
    if (this.match('?')) {
      const thenExpr = this.parseExpr();
      this.expect(':');
      const elseExpr = this.parseTernary();
      return { kind: 'ternary', line: cond.line, cond, thenExpr, elseExpr };
    }
    return cond;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('||')) {
      const right = this.parseAnd();
      left = { kind: 'binary', line: left.line, op: '||', left, right };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseBitOr();
    while (this.match('&&')) {
      const right = this.parseBitOr();
      left = { kind: 'binary', line: left.line, op: '&&', left, right };
    }
    return left;
  }

  private parseBitOr(): Expr {
    let left = this.parseBitXor();
    while (this.match('|')) {
      const right = this.parseBitXor();
      left = { kind: 'binary', line: left.line, op: '|', left, right };
    }
    return left;
  }

  private parseBitXor(): Expr {
    let left = this.parseBitAnd();
    while (this.match('^')) {
      const right = this.parseBitAnd();
      left = { kind: 'binary', line: left.line, op: '^', left, right };
    }
    return left;
  }

  private parseBitAnd(): Expr {
    let left = this.parseEquality();
    while (this.match('&')) {
      const right = this.parseEquality();
      left = { kind: 'binary', line: left.line, op: '&', left, right };
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseRelational();
    let op: TokenArtifact | null;
    while ((op = this.match('==', '!='))) {
      const right = this.parseRelational();
      left = { kind: 'binary', line: left.line, op: op.value, left, right };
    }
    return left;
  }

  private parseRelational(): Expr {
    let left = this.parseShiftBounded(false);
    let op: TokenArtifact | null;
    while ((op = this.match('<', '<=', '>', '>='))) {
      const right = this.parseShiftBounded(false);
      left = { kind: 'binary', line: left.line, op: op.value, left, right };
    }
    return left;
  }

  private parseShiftBounded(stopAtStreamOp: boolean): Expr {
    let left = this.parseAdd();
    while (!stopAtStreamOp && (this.check('<<') || this.check('>>'))) {
      const op = this.advance().value;
      const right = this.parseAdd();
      left = { kind: 'binary', line: left.line, op, left, right };
    }
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    let op: TokenArtifact | null;
    while ((op = this.match('+', '-'))) {
      const right = this.parseMul();
      left = { kind: 'binary', line: left.line, op: op.value, left, right };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    let op: TokenArtifact | null;
    while ((op = this.match('*', '/', '%'))) {
      const right = this.parseUnary();
      left = { kind: 'binary', line: left.line, op: op.value, left, right };
    }
    return left;
  }

  private parseUnary(): Expr {
    const line = this.curLine();

    // Cast `(type)expr`
    if (this.check('(') && this.peek(1) && BASE_TYPE_KEYWORDS.has(this.peek(1)!.value) && this.peek(2)?.value === ')') {
      this.advance(); // (
      const targetType = this.advance().value;
      this.advance(); // )
      const arg = this.parseUnary();
      return { kind: 'cast', line, targetType, arg };
    }

    const opTok = this.match('!', '-', '+', '++', '--', '*', '&', '~');
    if (opTok) {
      const arg = this.parseUnary();
      return { kind: 'unary', line, op: opTok.value, arg };
    }

    if (this.match('sizeof')) {
      this.expect('(');
      const inner = this.parseUnary();
      this.expect(')');
      return { kind: 'call', line, callee: { kind: 'ident', line, name: 'sizeof' }, args: [inner] };
    }

    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('++')) {
        expr = { kind: 'postfix', line: expr.line, op: '++', arg: expr };
      } else if (this.match('--')) {
        expr = { kind: 'postfix', line: expr.line, op: '--', arg: expr };
      } else if (this.match('[')) {
        const index = this.parseExpr();
        this.expect(']');
        expr = { kind: 'index', line: expr.line, obj: expr, index };
      } else if (this.match('.')) {
        const prop = this.advance().value;
        expr = { kind: 'member', line: expr.line, obj: expr, prop };
      } else if (this.match('(')) {
        const args: Expr[] = [];
        if (!this.check(')')) {
          do {
            args.push(this.parseExpr());
          } while (this.match(','));
        }
        this.expect(')');
        expr = { kind: 'call', line: expr.line, callee: expr, args };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (!t) {
      throw new ParseError('Unexpected end of expression.', this.curLine());
    }
    const line = t.span.startLine;

    if (this.match('(')) {
      const expr = this.parseExpr();
      this.expect(')');
      return expr;
    }

    // Java `new Scanner(System.in)` or `new int[5]` / `new int[]{...}`
    if (this.match('new')) {
      if (this.check('Scanner')) {
        this.advance();
        this.expect('(');
        while (!this.atEnd() && !this.check(')')) this.advance();
        this.expect(')');
        return { kind: 'new_scanner', line };
      }
      const { typeName } = this.parseTypeSpec();
      if (this.match('[')) {
        let size: Expr | undefined;
        if (!this.check(']')) {
          size = this.parseExpr();
        }
        this.expect(']');
        let items: Expr[] | undefined;
        if (this.match('{')) {
          items = [];
          if (!this.check('}')) {
            do {
              items.push(this.parseExpr());
            } while (this.match(','));
          }
          this.expect('}');
        }
        return { kind: 'new_array', line, elemType: typeName, size, items };
      }
      return { kind: 'literal', line, litType: 'void', value: 0 };
    }

    if (t.type === 'NUMBER') {
      this.advance();
      const raw = t.value.replace(/[uUlLfFdD]+$/, '');
      if (raw.includes('.') || /[eE]/.test(t.value)) {
        return { kind: 'literal', line, litType: 'double', value: Number(raw) };
      }
      return { kind: 'literal', line, litType: 'int', value: Number.parseInt(raw, 0) || 0 };
    }

    if (t.type === 'STRING') {
      this.advance();
      return { kind: 'literal', line, litType: 'string', value: unescapeLiteral(t.raw) };
    }

    if (t.type === 'CHAR_LITERAL') {
      this.advance();
      const ch = unescapeLiteral(t.raw);
      return { kind: 'literal', line, litType: 'char', value: ch[0] ?? '\0' };
    }

    if (t.value === 'true' || t.value === 'false') {
      this.advance();
      return { kind: 'literal', line, litType: 'bool', value: t.value === 'true' };
    }

    if (t.value === 'null' || t.value === 'nullptr' || t.value === 'NULL') {
      this.advance();
      return { kind: 'literal', line, litType: 'int', value: 0 };
    }

    if (t.type === 'IDENTIFIER' || t.type === 'KEYWORD') {
      this.advance();
      return { kind: 'ident', line, name: t.value };
    }

    throw new ParseError(`Unexpected token '${t.value}' on line ${line}.`, line);
  }
}

function unescapeLiteral(rawWithQuotes: string): string {
  const inner = rawWithQuotes.slice(1, -1);
  return inner
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\r/g, '\r')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\');
}

// ---------- Stdin Cursor ----------

class StdinCursor {
  private lines: string[];
  private lineIdx = 0;
  private colIdx = 0;

  constructor(options?: CLikeTraceOptions) {
    if (options?.stdinLines && options.stdinLines.length > 0) {
      this.lines = options.stdinLines.map((l) => String(l));
    } else if (options?.stdin && options.stdin.length > 0) {
      this.lines = options.stdin.replace(/\r\n/g, '\n').split('\n');
    } else {
      this.lines = [];
    }
  }

  private skipWhitespace(): void {
    while (this.lineIdx < this.lines.length) {
      const line = this.lines[this.lineIdx];
      while (this.colIdx < line.length && /\s/.test(line[this.colIdx])) {
        this.colIdx++;
      }
      if (this.colIdx < line.length) return;
      this.lineIdx++;
      this.colIdx = 0;
    }
  }

  readToken(promptHint: string, lineNum: number): string {
    this.skipWhitespace();
    if (this.lineIdx >= this.lines.length) {
      throw new PauseForInputSignal(promptHint, lineNum);
    }
    const line = this.lines[this.lineIdx];
    let end = this.colIdx;
    while (end < line.length && !/\s/.test(line[end])) {
      end++;
    }
    const token = line.slice(this.colIdx, end);
    this.colIdx = end;
    if (this.colIdx >= line.length) {
      this.lineIdx++;
      this.colIdx = 0;
    }
    return token;
  }

  readChar(promptHint: string, lineNum: number, skipWs = false): string {
    if (skipWs) this.skipWhitespace();
    if (this.lineIdx >= this.lines.length) {
      throw new PauseForInputSignal(promptHint, lineNum);
    }
    const line = this.lines[this.lineIdx];
    if (this.colIdx >= line.length) {
      this.lineIdx++;
      this.colIdx = 0;
      return '\n';
    }
    const ch = line[this.colIdx++];
    if (this.colIdx >= line.length) {
      this.lineIdx++;
      this.colIdx = 0;
    }
    return ch;
  }

  readLine(promptHint: string, lineNum: number): string {
    if (this.lineIdx >= this.lines.length) {
      throw new PauseForInputSignal(promptHint, lineNum);
    }
    const line = this.lines[this.lineIdx];
    const rest = line.slice(this.colIdx);
    this.lineIdx++;
    this.colIdx = 0;
    return rest;
  }
}

// ---------- Runtime Interpreter ----------

interface Slot {
  name: string;
  typeName: string;
  val: RuntimeVal;
  initialized: boolean;
  addr: string;
}

interface ExecFrame {
  fnName: string;
  argsSummary: string;
  scopes: Map<string, Slot>[];
  returnValue?: string;
}

class CLikeRuntime {
  private lang: CLikeTraceLanguage;
  private functions: Map<string, FuncDef>;
  private stdin: StdinCursor;
  private frames: ExecFrame[] = [];
  private globalScope = new Map<string, Slot>();
  private nextAddr = 0x1000;

  steps: ExecutionStep[] = [];
  output = '';
  truncated = false;
  private prevVarMap: Record<string, string> = {};
  private pendingArrayHighlight:
    | { name: string; items: (string | number)[]; activeIndex?: number }
    | undefined;

  constructor(
    lang: CLikeTraceLanguage,
    functions: Map<string, FuncDef>,
    options?: CLikeTraceOptions
  ) {
    this.lang = lang;
    this.functions = functions;
    this.stdin = new StdinCursor(options);
  }

  private allocAddr(): string {
    const a = `0x${this.nextAddr.toString(16)}`;
    this.nextAddr += 4;
    return a;
  }

  private currentScope(): Map<string, Slot> {
    const top = this.frames[this.frames.length - 1];
    return top ? top.scopes[top.scopes.length - 1] : this.globalScope;
  }

  private findSlot(name: string): { slot: Slot; scopeIdx: number } | undefined {
    const top = this.frames[this.frames.length - 1];
    if (top) {
      for (let i = top.scopes.length - 1; i >= 0; i--) {
        const s = top.scopes[i].get(name);
        if (s) return { slot: s, scopeIdx: i };
      }
    }
    const g = this.globalScope.get(name);
    if (g) return { slot: g, scopeIdx: -1 };
    return undefined;
  }

  private formatVal(val: RuntimeVal, initialized = true): string {
    if (!initialized) return '(uninitialized)';
    switch (val.kind) {
      case 'int':
      case 'float':
      case 'double':
        return String(val.value);
      case 'bool':
        return val.value ? 'true' : 'false';
      case 'char':
        return `'${val.value}'`;
      case 'string':
        return `"${val.value}"`;
      case 'scanner':
        return 'Scanner(System.in)';
      case 'void':
        return 'void';
      case 'array': {
        const inner = val.items.map((it) => this.formatArrayElem(it)).join(', ');
        return this.lang === 'java' ? `[${inner}]` : `{${inner}}`;
      }
      case 'ptr':
        return this.resolvePtrAddr(val);
    }
  }

  private formatArrayElem(val: RuntimeVal): string {
    return this.formatVal(val, true);
  }

  private resolvePtrSlot(ptr: Extract<RuntimeVal, { kind: 'ptr' }>): Slot | undefined {
    const frame = ptr.targetFrameIdx >= 0 ? this.frames[ptr.targetFrameIdx] : undefined;
    return ptr.targetScopeIdx >= 0 && frame
      ? frame.scopes[ptr.targetScopeIdx]?.get(ptr.targetName)
      : this.globalScope.get(ptr.targetName);
  }

  private resolvePtrAddr(ptr: Extract<RuntimeVal, { kind: 'ptr' }>): string {
    return this.resolvePtrSlot(ptr)?.addr ?? 'NULL';
  }

  private buildVars(): VariableSnapshot[] {
    const seen = new Set<string>();
    const list: VariableSnapshot[] = [];
    const top = this.frames[this.frames.length - 1];

    const collectFrom = (map: Map<string, Slot>) => {
      for (const [name, slot] of map) {
        if (seen.has(name) || slot.val.kind === 'scanner') continue;
        seen.add(name);
        const valStr = this.formatVal(slot.val, slot.initialized);
        const prev = this.prevVarMap[name];
        const typeStr =
          slot.val.kind === 'array'
            ? `${slot.val.elemType}[${slot.val.items.length}]`
            : slot.typeName;
        list.push({
          name,
          type: typeStr,
          value: valStr,
          changed: prev !== valStr,
          previousValue: prev !== undefined && prev !== valStr ? prev : undefined,
        });
      }
    };

    if (top) {
      for (const scope of top.scopes) collectFrom(scope);
    }
    collectFrom(this.globalScope);
    return list;
  }

  private buildMemory(): ConceptualMemoryCell[] | undefined {
    const top = this.frames[this.frames.length - 1];
    if (!top) return undefined;

    const allSlots: Slot[] = [];
    let hasPointers = false;
    for (const scope of top.scopes) {
      for (const slot of scope.values()) {
        if (slot.val.kind === 'scanner') continue;
        allSlots.push(slot);
        if (slot.val.kind === 'ptr') hasPointers = true;
      }
    }
    if (!hasPointers) return undefined;

    return allSlots.map((slot) => {
      if (slot.val.kind === 'ptr') {
        const tAddr = this.resolvePtrAddr(slot.val);
        return {
          address: slot.addr,
          label: slot.name,
          value: tAddr,
          pointsTo: tAddr,
          highlight: true,
        };
      }
      return {
        address: slot.addr,
        label: slot.name,
        value: this.formatVal(slot.val, slot.initialized),
      };
    });
  }

  private buildCallStack(): CallStackFrame[] | undefined {
    if (this.frames.length <= 1) return undefined;
    return this.frames.map((frame, idx) => {
      const locals: { name: string; value: string }[] = [];
      for (const scope of frame.scopes) {
        for (const slot of scope.values()) {
          if (slot.val.kind === 'scanner') continue;
          locals.push({ name: slot.name, value: this.formatVal(slot.val, slot.initialized) });
        }
      }
      return {
        fnName: frame.fnName,
        args: frame.argsSummary,
        locals,
        returnValue: frame.returnValue,
        active: idx === this.frames.length - 1,
      };
    });
  }

  recordStep(
    line: number,
    label: string,
    explanation: string,
    conditionResult?: 'True' | 'False',
    status: 'running' | 'completed' = 'running'
  ) {
    if (this.steps.length >= MAX_STEPS) {
      this.truncated = true;
      return;
    }
    const vars = this.buildVars();
    const nextPrev: Record<string, string> = {};
    for (const v of vars) nextPrev[v.name] = v.value;
    this.prevVarMap = nextPrev;

    const hl = this.pendingArrayHighlight;
    this.pendingArrayHighlight = undefined;

    this.steps.push({
      stepNumber: this.steps.length + 1,
      label,
      line,
      explanation,
      conditionResult,
      variables: vars,
      output: this.output,
      callStack: this.buildCallStack(),
      memory: this.buildMemory(),
      highlightArray: hl,
      status,
    });
  }

  private lastPromptLine(fallback: string): string {
    const tail = this.output.split('\n').pop()?.trim();
    if (tail && tail.length > 0 && tail.length <= 80) {
      return tail;
    }
    return fallback;
  }

  private toNumber(val: RuntimeVal): number {
    if (val.kind === 'int' || val.kind === 'float' || val.kind === 'double') return val.value;
    if (val.kind === 'bool') return val.value ? 1 : 0;
    if (val.kind === 'char') return val.value.charCodeAt(0);
    return 0;
  }

  private toBool(val: RuntimeVal): boolean {
    if (val.kind === 'bool') return val.value;
    if (val.kind === 'string') return val.value.length > 0;
    return this.toNumber(val) !== 0;
  }

  private toDisplayString(val: RuntimeVal): string {
    if (val.kind === 'string' || val.kind === 'char') return val.value;
    if (val.kind === 'bool') return val.value ? 'true' : 'false';
    if (val.kind === 'int' || val.kind === 'float' || val.kind === 'double') return String(val.value);
    if (val.kind === 'array') return this.formatVal(val, true);
    if (val.kind === 'ptr') return this.resolvePtrAddr(val);
    return '';
  }

  private coerceToType(typeName: string, val: RuntimeVal): RuntimeVal {
    const t = typeName.replace(/\b(const|final|static|unsigned|signed|long|short)\b/g, '').trim();
    if (t === 'bool' || t === 'boolean') {
      return { kind: 'bool', value: this.toBool(val) };
    }
    if (t === 'char') {
      if (val.kind === 'char') return val;
      if (val.kind === 'string') return { kind: 'char', value: val.value[0] ?? '\0' };
      return { kind: 'char', value: String.fromCharCode(Math.trunc(this.toNumber(val))) };
    }
    if (t === 'float' || t === 'double') {
      return { kind: t, value: this.toNumber(val) };
    }
    if (t === 'string' || t === 'String') {
      return { kind: 'string', value: this.toDisplayString(val) };
    }
    if (val.kind === 'array' || val.kind === 'ptr' || val.kind === 'scanner') {
      return val;
    }
    return { kind: 'int', value: Math.trunc(this.toNumber(val)) };
  }

  private defaultValForType(typeName: string): { val: RuntimeVal; initialized: boolean } {
    const t = typeName.replace(/\b(const|final|static|unsigned|signed|long|short)\b/g, '').trim();
    const javaInit = this.lang === 'java';
    if (t === 'float' || t === 'double') return { val: { kind: t, value: 0 }, initialized: javaInit };
    if (t === 'bool' || t === 'boolean') return { val: { kind: 'bool', value: false }, initialized: javaInit };
    if (t === 'char') return { val: { kind: 'char', value: '\0' }, initialized: javaInit };
    if (t === 'string' || t === 'String') return { val: { kind: 'string', value: '' }, initialized: true };
    if (t === 'Scanner') return { val: { kind: 'scanner', value: 'System.in' }, initialized: true };
    return { val: { kind: 'int', value: 0 }, initialized: javaInit };
  }

  run(globals: Stmt[]): void {
    for (const g of globals) {
      this.execStmt(g);
    }
    const mainFn = this.functions.get('main');
    if (!mainFn) {
      const target = this.lang === 'java' ? 'public static void main(String[] args)' : 'int main()';
      throw new ParseError(`Could not find \`${target}\` entry point.`, 1);
    }

    const mainScope = new Map<string, Slot>();
    this.frames.push({ fnName: 'main', argsSummary: '', scopes: [mainScope] });
    this.recordStep(mainFn.line, 'Enter main()', 'Program execution starts inside `main()`.');

    try {
      this.execStmt(mainFn.body);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        // normal exit from main
      } else {
        throw sig;
      }
    }

    if (this.steps.length > 0) {
      this.steps[this.steps.length - 1].status = 'completed';
    }
  }

  private execBlockStatements(stmts: Stmt[], createScope = false): void {
    const top = this.frames[this.frames.length - 1];
    if (createScope && top) top.scopes.push(new Map());
    try {
      for (const s of stmts) {
        if (this.steps.length >= MAX_STEPS) {
          this.truncated = true;
          return;
        }
        this.execStmt(s);
      }
    } finally {
      if (createScope && top) top.scopes.pop();
    }
  }

  private execStmt(stmt: Stmt): void {
    if (this.steps.length >= MAX_STEPS) {
      this.truncated = true;
      return;
    }

    switch (stmt.kind) {
      case 'empty':
        return;

      case 'block':
        this.execBlockStatements(stmt.body, true);
        return;

      case 'var_decl': {
        for (const item of stmt.items) {
          if (item.isPtr && item.init) {
            const initVal = this.evalExpr(item.init);
            if (initVal.kind === 'ptr') {
              const addr = this.allocAddr();
              const targetAddr = this.resolvePtrAddr(initVal);
              this.currentScope().set(item.name, {
                name: item.name,
                typeName: `${stmt.typeName}*`,
                val: { ...initVal, addr, baseType: stmt.typeName },
                initialized: true,
                addr,
              });
              this.recordStep(
                stmt.line,
                `Pointer ${item.name} = &${initVal.targetName}`,
                `Stores conceptual address of \`${initVal.targetName}\` (${targetAddr}) inside \`${item.name}\`.`
              );
              continue;
            }
          }

          if (item.isArray) {
            const elemType = stmt.typeName.replace(/^vector<(.+)>$/, '$1').trim();
            let items: RuntimeVal[] = [];
            if (item.initArray) {
              items = item.initArray.map((e) => this.coerceToType(elemType, this.evalExpr(e)));
            } else if (item.init) {
              const res = this.evalExpr(item.init);
              if (res.kind === 'array') {
                items = res.items;
              } else if (elemType === 'char' && res.kind === 'string') {
                const addr = this.allocAddr();
                this.currentScope().set(item.name, {
                  name: item.name,
                  typeName: 'char[]',
                  val: res,
                  initialized: true,
                  addr,
                });
                this.recordStep(stmt.line, `Declare ${item.name}`, `Initializes string \`${item.name}\` = "${res.value}".`);
                continue;
              }
            } else if (item.vectorArgs) {
              const count = Math.max(0, Math.min(24, Math.trunc(this.toNumber(this.evalExpr(item.vectorArgs[0])))));
              const fill = item.vectorArgs[1]
                ? this.coerceToType(elemType, this.evalExpr(item.vectorArgs[1]))
                : this.defaultValForType(elemType).val;
              items = Array.from({ length: count }, () => ({ ...fill }));
            } else if (item.arraySize) {
              const count = Math.max(0, Math.min(24, Math.trunc(this.toNumber(this.evalExpr(item.arraySize)))));
              const def = this.defaultValForType(elemType).val;
              items = Array.from({ length: count }, () => ({ ...def }));
            }
            const addr = this.allocAddr();
            const arrVal: RuntimeVal = { kind: 'array', elemType, items, addr };
            this.currentScope().set(item.name, {
              name: item.name,
              typeName: `${elemType}[]`,
              val: arrVal,
              initialized: true,
              addr,
            });
            this.pendingArrayHighlight = {
              name: item.name,
              items: items.map((x) => (x.kind === 'string' || x.kind === 'char' ? x.value : this.toNumber(x))),
            };
            this.recordStep(
              stmt.line,
              `Declare ${item.name}`,
              `Allocates \`${item.name}\` with ${items.length} element(s): ${this.formatVal(arrVal, true)}.`
            );
            continue;
          }

          if (item.init) {
            const evaluated = this.evalExpr(item.init);
            if (evaluated.kind === 'scanner') {
              this.currentScope().set(item.name, {
                name: item.name,
                typeName: 'Scanner',
                val: evaluated,
                initialized: true,
                addr: this.allocAddr(),
              });
              this.recordStep(
                stmt.line,
                `Scanner ${item.name}`,
                `Initializes \`Scanner ${item.name}\` to read from standard input.`
              );
              continue;
            }
            const coerced = this.coerceToType(stmt.typeName, evaluated);
            this.currentScope().set(item.name, {
              name: item.name,
              typeName: stmt.typeName,
              val: coerced,
              initialized: true,
              addr: this.allocAddr(),
            });
            this.recordStep(
              stmt.line,
              `Declare ${item.name}`,
              `Declares \`${stmt.typeName} ${item.name}\` and initializes it to ${this.formatVal(coerced, true)}.`
            );
          } else {
            const def = this.defaultValForType(stmt.typeName);
            this.currentScope().set(item.name, {
              name: item.name,
              typeName: stmt.typeName,
              val: def.val,
              initialized: def.initialized,
              addr: this.allocAddr(),
            });
            this.recordStep(
              stmt.line,
              `Declare ${item.name}`,
              `Declares \`${stmt.typeName} ${item.name}\`${def.initialized ? ` = ${this.formatVal(def.val, true)}` : ' (uninitialized)'}.`
            );
          }
        }
        return;
      }

      case 'if': {
        const condBool = this.toBool(this.evalExpr(stmt.cond));
        const resLabel = condBool ? 'True' : 'False';
        this.recordStep(
          stmt.line,
          condBool ? 'Condition True' : 'Condition False',
          `Condition evaluates to ${resLabel}.`,
          resLabel
        );
        if (condBool) {
          this.execStmt(stmt.thenBranch);
        } else if (stmt.elseBranch) {
          this.execStmt(stmt.elseBranch);
        }
        return;
      }

      case 'while': {
        let guard = 0;
        while (this.steps.length < MAX_STEPS && guard < MAX_LOOP_ITERATIONS) {
          const condBool = this.toBool(this.evalExpr(stmt.cond));
          if (!condBool) {
            this.recordStep(stmt.line, 'While exit (False)', 'While condition evaluates to False — exits loop.', 'False');
            break;
          }
          guard++;
          this.recordStep(stmt.line, 'While check (True)', 'While condition evaluates to True — enters loop body.', 'True');
          try {
            this.execStmt(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'do_while': {
        let guard = 0;
        do {
          guard++;
          try {
            this.execStmt(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) {
              // continue still checks condition
            } else {
              throw sig;
            }
          }
          const condBool = this.toBool(this.evalExpr(stmt.cond));
          this.recordStep(
            stmt.line,
            condBool ? 'Do-while True' : 'Do-while exit (False)',
            `do-while condition evaluates to ${condBool ? 'True' : 'False'}.`,
            condBool ? 'True' : 'False'
          );
          if (!condBool) break;
        } while (this.steps.length < MAX_STEPS && guard < MAX_LOOP_ITERATIONS);
        return;
      }

      case 'for': {
        const top = this.frames[this.frames.length - 1];
        if (top) top.scopes.push(new Map());
        try {
          if (stmt.init) this.execStmt(stmt.init);
          let guard = 0;
          while (this.steps.length < MAX_STEPS && guard < MAX_LOOP_ITERATIONS) {
            const condBool = stmt.cond ? this.toBool(this.evalExpr(stmt.cond)) : true;
            if (!condBool) {
              this.recordStep(stmt.line, 'Loop exit (False)', 'Loop condition evaluates to False — loop terminates.', 'False');
              break;
            }
            guard++;
            this.recordStep(stmt.line, 'Loop check (True)', 'Loop condition evaluates to True — enters loop body.', 'True');
            try {
              this.execStmt(stmt.body);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (!(sig instanceof ContinueSignal)) throw sig;
            }
            if (stmt.update) {
              this.evalExpr(stmt.update);
              this.recordStep(stmt.line, 'Loop update', 'Updates loop control variable for next iteration.');
            }
          }
        } finally {
          if (top) top.scopes.pop();
        }
        return;
      }

      case 'for_each': {
        const arrVal = this.evalExpr(stmt.iterable);
        if (arrVal.kind !== 'array') return;
        const top = this.frames[this.frames.length - 1];
        if (top) top.scopes.push(new Map());
        try {
          const addr = this.allocAddr();
          const loopSlot: Slot = {
            name: stmt.varName,
            typeName: stmt.typeName,
            val: this.defaultValForType(stmt.typeName).val,
            initialized: true,
            addr,
          };
          this.currentScope().set(stmt.varName, loopSlot);
          for (let idx = 0; idx < arrVal.items.length && idx < MAX_LOOP_ITERATIONS && this.steps.length < MAX_STEPS; idx++) {
            loopSlot.val = arrVal.items[idx];
            this.pendingArrayHighlight = {
              name: stmt.iterable.kind === 'ident' ? stmt.iterable.name : 'array',
              items: arrVal.items.map((x) => this.toNumber(x)),
              activeIndex: idx,
            };
            this.recordStep(stmt.line, `Iterate ${stmt.varName}`, `Sets \`${stmt.varName}\` = ${this.formatVal(loopSlot.val, true)}.`, 'True');
            try {
              this.execStmt(stmt.body);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (!(sig instanceof ContinueSignal)) throw sig;
            }
          }
          this.recordStep(stmt.line, 'Loop exit (False)', 'Finished iterating over collection.', 'False');
        } finally {
          if (top) top.scopes.pop();
        }
        return;
      }

      case 'switch': {
        const switchVal = this.evalExpr(stmt.expr);
        const switchNum = this.toDisplayString(switchVal);
        let matched = false;
        let defaultIdx = -1;
        for (let ci = 0; ci < stmt.cases.length; ci++) {
          const c = stmt.cases[ci];
          if (!c.value) {
            defaultIdx = ci;
            continue;
          }
          const caseVal = this.toDisplayString(this.evalExpr(c.value));
          if (caseVal === switchNum) {
            matched = true;
            this.recordStep(stmt.line, `Switch case ${caseVal}`, `Matches \`case ${caseVal}\`.`, 'True');
            try {
              for (let k = ci; k < stmt.cases.length; k++) {
                this.execBlockStatements(stmt.cases[k].body, false);
              }
            } catch (sig) {
              if (!(sig instanceof BreakSignal)) throw sig;
            }
            break;
          }
        }
        if (!matched && defaultIdx >= 0) {
          this.recordStep(stmt.line, 'Switch default', 'No case matched; enters `default` branch.');
          try {
            for (let k = defaultIdx; k < stmt.cases.length; k++) {
              this.execBlockStatements(stmt.cases[k].body, false);
            }
          } catch (sig) {
            if (!(sig instanceof BreakSignal)) throw sig;
          }
        }
        return;
      }

      case 'return': {
        const val: RuntimeVal = stmt.expr ? this.evalExpr(stmt.expr) : { kind: 'void', value: undefined };
        const top = this.frames[this.frames.length - 1];
        if (top) top.returnValue = this.formatVal(val, true);
        this.recordStep(
          stmt.line,
          'Return',
          stmt.expr ? `Returns ${this.formatVal(val, true)} from \`${top?.fnName ?? 'main'}()\`.` : `Exits \`${top?.fnName ?? 'main'}()\`.`,
          undefined,
          this.frames.length <= 1 ? 'completed' : 'running'
        );
        throw new ReturnSignal(val);
      }

      case 'break':
        this.recordStep(stmt.line, 'break', 'Exits enclosing loop or switch.');
        throw new BreakSignal();

      case 'continue':
        this.recordStep(stmt.line, 'continue', 'Jumps to next loop iteration.');
        throw new ContinueSignal();

      case 'cout': {
        let text = '';
        for (const item of stmt.items) {
          if (item.kind === 'ident' && item.name === 'endl') {
            text += '\n';
          } else {
            text += this.toDisplayString(this.evalExpr(item));
          }
        }
        this.output += text;
        this.recordStep(
          stmt.line,
          'cout output',
          `Prints "${text.replace(/\n/g, '\\n')}" to standard output.`
        );
        return;
      }

      case 'cin': {
        for (const tgt of stmt.targets) {
          const hint = `Enter value for ${this.describeTarget(tgt)} (cin >>):`;
          this.readIntoTarget(tgt, this.lastPromptLine(hint), stmt.line);
        }
        this.recordStep(stmt.line, 'cin input', 'Reads user input into variable(s) from standard input.');
        return;
      }

      case 'getline': {
        const hint = `Enter line for ${this.describeTarget(stmt.target)}:`;
        const lineText = this.stdin.readLine(this.lastPromptLine(hint), stmt.line);
        this.assignTarget(stmt.target, '=', { kind: 'string', value: lineText });
        this.recordStep(stmt.line, 'getline input', `Reads "${lineText}" into ${this.describeTarget(stmt.target)}.`);
        return;
      }

      case 'scanf': {
        const specs = Array.from(stmt.fmt.matchAll(/(\s*)%(?:l|ll)?([dfcsiu])/g));
        for (let i = 0; i < stmt.targets.length; i++) {
          let tgt = stmt.targets[i];
          if (tgt.kind === 'unary' && tgt.op === '&') {
            tgt = tgt.arg;
          }
          const spec = specs[i];
          const specType = spec?.[2] ?? 'd';
          const hint = `Enter value for ${this.describeTarget(tgt)} (scanf %${specType}):`;
          const prompt = this.lastPromptLine(hint);
          let val: RuntimeVal;
          if (specType === 'c') {
            const ch = this.stdin.readChar(prompt, stmt.line, Boolean(spec?.[1]));
            val = { kind: 'char', value: ch };
          } else {
            const tok = this.stdin.readToken(prompt, stmt.line);
            if (specType === 'f') {
              const num = Number.parseFloat(tok);
              val = { kind: 'double', value: Number.isNaN(num) ? 0 : num };
            } else if (specType === 's') {
              val = { kind: 'string', value: tok };
            } else {
              const num = Number.parseInt(tok, 10);
              val = { kind: 'int', value: Number.isNaN(num) ? 0 : num };
            }
          }
          this.assignTarget(tgt, '=', val);
        }
        this.recordStep(stmt.line, 'scanf input', 'Reads formatted input from standard input.');
        return;
      }

      case 'printf': {
        const fmt = this.toDisplayString(this.evalExpr(stmt.fmt));
        const argVals = stmt.args.map((a) => this.evalExpr(a));
        let argIdx = 0;
        const text = fmt.replace(/%%|%(?:\.(\d+))?(?:l|ll)?([dfcsiu])/g, (full, dec, spec) => {
          if (full === '%%') return '%';
          const v = argVals[argIdx++];
          if (!v) return '';
          if (spec === 'c' || spec === 's') return this.toDisplayString(v);
          const num = this.toNumber(v);
          if (spec === 'f') return num.toFixed(dec !== undefined ? Number(dec) : 6);
          return String(Math.trunc(num));
        });
        this.output += text;
        this.recordStep(
          stmt.line,
          'printf output',
          `Prints "${text.replace(/\n/g, '\\n')}" to standard output.`
        );
        return;
      }

      case 'sysout': {
        const joined = stmt.args.map((a) => this.toDisplayString(this.evalExpr(a))).join('');
        const text = stmt.newline ? `${joined}\n` : joined;
        this.output += text;
        this.recordStep(
          stmt.line,
          stmt.newline ? 'System.out.println' : 'System.out.print',
          `Prints "${text.replace(/\n/g, '\\n')}" to standard output.`
        );
        return;
      }

      case 'puts': {
        const raw = this.evalExpr(stmt.arg);
        const text = stmt.newline ? `${this.toDisplayString(raw)}\n` : this.toDisplayString(raw);
        this.output += text;
        this.recordStep(stmt.line, 'Output', `Prints "${text.replace(/\n/g, '\\n')}".`);
        return;
      }

      case 'expr': {
        const desc = this.describeExprStmt(stmt.expr);
        this.evalExpr(stmt.expr);
        this.recordStep(stmt.line, desc.label, desc.explanation);
        return;
      }
    }
  }

  private describeTarget(tgt: Expr): string {
    if (tgt.kind === 'ident') return tgt.name;
    if (tgt.kind === 'unary' && tgt.op === '&' && tgt.arg.kind === 'ident') return tgt.arg.name;
    if (tgt.kind === 'index' && tgt.obj.kind === 'ident') return `${tgt.obj.name}[...]`;
    return 'variable';
  }

  private describeExprStmt(expr: Expr): { label: string; explanation: string } {
    if (expr.kind === 'assign') {
      return {
        label: `Update ${this.describeTarget(expr.target)}`,
        explanation: `Evaluates assignment \`${this.describeTarget(expr.target)} ${expr.op} ...\`.`,
      };
    }
    if (expr.kind === 'postfix' || (expr.kind === 'unary' && (expr.op === '++' || expr.op === '--'))) {
      return {
        label: `Update ${this.describeTarget(expr.arg)}`,
        explanation: `Applies ${expr.op} on \`${this.describeTarget(expr.arg)}\`.`,
      };
    }
    return { label: 'Execute statement', explanation: 'Evaluates expression statement.' };
  }

  private readIntoTarget(tgt: Expr, prompt: string, lineNum: number) {
    const found = tgt.kind === 'ident' ? this.findSlot(tgt.name) : undefined;
    const tok = this.stdin.readToken(prompt, lineNum);
    const t = found?.slot.typeName ?? 'int';
    let parsed: RuntimeVal;
    if (t === 'float' || t === 'double') {
      const n = Number.parseFloat(tok);
      parsed = { kind: t, value: Number.isNaN(n) ? 0 : n };
    } else if (t === 'char') {
      parsed = { kind: 'char', value: tok[0] ?? '\0' };
    } else if (t === 'string' || t === 'String') {
      parsed = { kind: 'string', value: tok };
    } else if (t === 'bool' || t === 'boolean') {
      parsed = { kind: 'bool', value: tok === 'true' || tok === '1' };
    } else {
      const n = Number.parseInt(tok, 10);
      parsed = { kind: 'int', value: Number.isNaN(n) ? 0 : n };
    }
    this.assignTarget(tgt, '=', parsed);
  }

  private assignTarget(target: Expr, op: string, rhs: RuntimeVal): RuntimeVal {
    const applyOp = (cur: RuntimeVal): RuntimeVal => {
      if (op === '=') return rhs;
      if (cur.kind === 'string' && op === '+=') {
        return { kind: 'string', value: cur.value + this.toDisplayString(rhs) };
      }
      const a = this.toNumber(cur);
      const b = this.toNumber(rhs);
      const res =
        op === '+=' ? a + b : op === '-=' ? a - b : op === '*=' ? a * b : op === '/=' ? (b !== 0 ? a / b : 0) : b !== 0 ? a % b : 0;
      return cur.kind === 'int' ? { kind: 'int', value: Math.trunc(res) } : { kind: 'double', value: res };
    };

    if (target.kind === 'ident') {
      const found = this.findSlot(target.name);
      if (!found) {
        const val = rhs;
        this.currentScope().set(target.name, {
          name: target.name,
          typeName: val.kind,
          val,
          initialized: true,
          addr: this.allocAddr(),
        });
        return val;
      }
      const next = this.coerceToType(found.slot.typeName, applyOp(found.slot.val));
      found.slot.val = next;
      found.slot.initialized = true;
      return next;
    }

    if (target.kind === 'unary' && target.op === '*' && target.arg.kind === 'ident') {
      const ptrSlot = this.findSlot(target.arg.name)?.slot;
      if (ptrSlot?.val.kind === 'ptr') {
        const targetSlot = this.resolvePtrSlot(ptrSlot.val);
        if (targetSlot) {
          const next = this.coerceToType(targetSlot.typeName, applyOp(targetSlot.val));
          targetSlot.val = next;
          targetSlot.initialized = true;
          return next;
        }
      }
      return rhs;
    }

    if (target.kind === 'index') {
      const arr = this.evalExpr(target.obj);
      const idx = Math.trunc(this.toNumber(this.evalExpr(target.index)));
      if (arr.kind === 'array' && idx >= 0 && idx < arr.items.length) {
        const next = this.coerceToType(arr.elemType, applyOp(arr.items[idx]));
        arr.items[idx] = next;
        this.pendingArrayHighlight = {
          name: target.obj.kind === 'ident' ? target.obj.name : 'array',
          items: arr.items.map((x) => (x.kind === 'string' || x.kind === 'char' ? x.value : this.toNumber(x))),
          activeIndex: idx,
        };
        return next;
      }
      return rhs;
    }

    return rhs;
  }

  private evalExpr(expr: Expr): RuntimeVal {
    switch (expr.kind) {
      case 'literal':
        if (expr.litType === 'int') return { kind: 'int', value: Number(expr.value) };
        if (expr.litType === 'double' || expr.litType === 'float') return { kind: expr.litType, value: Number(expr.value) };
        if (expr.litType === 'bool') return { kind: 'bool', value: Boolean(expr.value) };
        if (expr.litType === 'char') return { kind: 'char', value: String(expr.value) };
        if (expr.litType === 'string') return { kind: 'string', value: String(expr.value) };
        return { kind: 'void', value: undefined };

      case 'ident': {
        const found = this.findSlot(expr.name);
        if (!found) return { kind: 'int', value: 0 };
        return found.slot.val;
      }

      case 'new_scanner':
        return { kind: 'scanner', value: 'System.in' };

      case 'new_array': {
        const addr = this.allocAddr();
        if (expr.items) {
          const items = expr.items.map((e) => this.coerceToType(expr.elemType, this.evalExpr(e)));
          return { kind: 'array', elemType: expr.elemType, items, addr };
        }
        const count = expr.size ? Math.max(0, Math.min(24, Math.trunc(this.toNumber(this.evalExpr(expr.size))))) : 0;
        const def = this.defaultValForType(expr.elemType).val;
        return { kind: 'array', elemType: expr.elemType, items: Array.from({ length: count }, () => ({ ...def })), addr };
      }

      case 'unary': {
        if (expr.op === '&' && expr.arg.kind === 'ident') {
          const targetName = expr.arg.name;
          const found = this.findSlot(targetName);
          return {
            kind: 'ptr',
            targetFrameIdx: found && found.scopeIdx >= 0 ? this.frames.length - 1 : -1,
            targetScopeIdx: found?.scopeIdx ?? -1,
            targetName,
            addr: found?.slot.addr ?? 'NULL',
            baseType: found?.slot.typeName ?? 'int',
          };
        }
        if (expr.op === '++' || expr.op === '--') {
          const cur = this.evalExpr(expr.arg);
          const next: RuntimeVal = {
            kind: cur.kind === 'double' ? 'double' : 'int',
            value: this.toNumber(cur) + (expr.op === '++' ? 1 : -1),
          };
          return this.assignTarget(expr.arg, '=', next);
        }
        if (expr.op === '*' && expr.arg.kind === 'ident') {
          const ptr = this.findSlot(expr.arg.name)?.slot.val;
          if (ptr?.kind === 'ptr') {
            const target = this.resolvePtrSlot(ptr);
            if (target) return target.val;
          }
          return { kind: 'int', value: 0 };
        }
        const inner = this.evalExpr(expr.arg);
        if (expr.op === '!') return { kind: 'bool', value: !this.toBool(inner) };
        if (expr.op === '-') {
          return inner.kind === 'int'
            ? { kind: 'int', value: -inner.value }
            : { kind: 'double', value: -this.toNumber(inner) };
        }
        if (expr.op === '~') return { kind: 'int', value: ~Math.trunc(this.toNumber(inner)) };
        return inner;
      }

      case 'postfix': {
        const cur = this.evalExpr(expr.arg);
        const next: RuntimeVal = {
          kind: cur.kind === 'double' ? 'double' : 'int',
          value: this.toNumber(cur) + (expr.op === '++' ? 1 : -1),
        };
        this.assignTarget(expr.arg, '=', next);
        return cur;
      }

      case 'cast': {
        const inner = this.evalExpr(expr.arg);
        return this.coerceToType(expr.targetType, inner);
      }

      case 'index': {
        const arr = this.evalExpr(expr.obj);
        const idx = Math.trunc(this.toNumber(this.evalExpr(expr.index)));
        if (arr.kind === 'array') {
          this.pendingArrayHighlight = {
            name: expr.obj.kind === 'ident' ? expr.obj.name : 'array',
            items: arr.items.map((x) => (x.kind === 'string' || x.kind === 'char' ? x.value : this.toNumber(x))),
            activeIndex: idx,
          };
          return arr.items[idx] ?? { kind: 'int', value: 0 };
        }
        if (arr.kind === 'string') {
          return { kind: 'char', value: arr.value[idx] ?? '\0' };
        }
        return { kind: 'int', value: 0 };
      }

      case 'member': {
        const obj = this.evalExpr(expr.obj);
        if (obj.kind === 'array' && expr.prop === 'length') {
          return { kind: 'int', value: obj.items.length };
        }
        if (obj.kind === 'string' && expr.prop === 'length') {
          return { kind: 'int', value: obj.value.length };
        }
        return { kind: 'int', value: 0 };
      }

      case 'assign': {
        const val = this.evalExpr(expr.value);
        return this.assignTarget(expr.target, expr.op, val);
      }

      case 'ternary': {
        return this.toBool(this.evalExpr(expr.cond))
          ? this.evalExpr(expr.thenExpr)
          : this.evalExpr(expr.elseExpr);
      }

      case 'binary': {
        if (expr.op === '&&') {
          if (!this.toBool(this.evalExpr(expr.left))) return { kind: 'bool', value: false };
          return { kind: 'bool', value: this.toBool(this.evalExpr(expr.right)) };
        }
        if (expr.op === '||') {
          if (this.toBool(this.evalExpr(expr.left))) return { kind: 'bool', value: true };
          return { kind: 'bool', value: this.toBool(this.evalExpr(expr.right)) };
        }

        const l = this.evalExpr(expr.left);
        const r = this.evalExpr(expr.right);

        if (expr.op === '+' && (l.kind === 'string' || r.kind === 'string')) {
          return { kind: 'string', value: this.toDisplayString(l) + this.toDisplayString(r) };
        }

        if (expr.op === '==' || expr.op === '!=') {
          const eq =
            l.kind === 'string' && r.kind === 'string'
              ? l.value === r.value
              : l.kind === 'char' && r.kind === 'char'
                ? l.value === r.value
                : this.toNumber(l) === this.toNumber(r);
          return { kind: 'bool', value: expr.op === '==' ? eq : !eq };
        }

        const a = this.toNumber(l);
        const b = this.toNumber(r);
        const bothInt = (l.kind === 'int' || l.kind === 'char') && (r.kind === 'int' || r.kind === 'char');

        switch (expr.op) {
          case '+':
            return bothInt ? { kind: 'int', value: Math.trunc(a + b) } : { kind: 'double', value: a + b };
          case '-':
            return bothInt ? { kind: 'int', value: Math.trunc(a - b) } : { kind: 'double', value: a - b };
          case '*':
            return bothInt ? { kind: 'int', value: Math.trunc(a * b) } : { kind: 'double', value: a * b };
          case '/':
            if (b === 0) throw new RuntimeStopError('Division by zero error.', expr.line);
            return bothInt ? { kind: 'int', value: Math.trunc(a / b) } : { kind: 'double', value: a / b };
          case '%':
            if (b === 0) throw new RuntimeStopError('Modulo by zero error.', expr.line);
            return { kind: 'int', value: Math.trunc(a) % Math.trunc(b) };
          case '<':
            return { kind: 'bool', value: a < b };
          case '<=':
            return { kind: 'bool', value: a <= b };
          case '>':
            return { kind: 'bool', value: a > b };
          case '>=':
            return { kind: 'bool', value: a >= b };
          case '<<':
            return { kind: 'int', value: Math.trunc(a) << Math.trunc(b) };
          case '>>':
            return { kind: 'int', value: Math.trunc(a) >> Math.trunc(b) };
          case '&':
            return { kind: 'int', value: Math.trunc(a) & Math.trunc(b) };
          case '|':
            return { kind: 'int', value: Math.trunc(a) | Math.trunc(b) };
          case '^':
            return { kind: 'int', value: Math.trunc(a) ^ Math.trunc(b) };
        }
        return { kind: 'int', value: 0 };
      }

      case 'call':
        return this.evalCall(expr.callee, expr.args, expr.line);
    }
  }

  private evalCall(callee: Expr, args: Expr[], line: number): RuntimeVal {
    // Method calls like sc.nextInt(), s.length(), v.push_back(x), Math.max(a, b)
    if (callee.kind === 'member') {
      const prop = callee.prop;

      // Java Math.*, Integer.*, Double.*, String.*
      if (callee.obj.kind === 'ident' && callee.obj.name === 'Math') {
        const vals = args.map((a) => this.toNumber(this.evalExpr(a)));
        if (prop === 'max') return { kind: 'double', value: Math.max(vals[0] ?? 0, vals[1] ?? 0) };
        if (prop === 'min') return { kind: 'double', value: Math.min(vals[0] ?? 0, vals[1] ?? 0) };
        if (prop === 'abs') return { kind: 'double', value: Math.abs(vals[0] ?? 0) };
        if (prop === 'sqrt') return { kind: 'double', value: Math.sqrt(vals[0] ?? 0) };
        if (prop === 'pow') return { kind: 'double', value: Math.pow(vals[0] ?? 0, vals[1] ?? 0) };
        if (prop === 'floor') return { kind: 'double', value: Math.floor(vals[0] ?? 0) };
        if (prop === 'ceil') return { kind: 'double', value: Math.ceil(vals[0] ?? 0) };
        if (prop === 'round') return { kind: 'int', value: Math.round(vals[0] ?? 0) };
      }
      if (callee.obj.kind === 'ident' && callee.obj.name === 'Integer' && prop === 'parseInt' && args[0]) {
        const n = Number.parseInt(this.toDisplayString(this.evalExpr(args[0])), 10);
        return { kind: 'int', value: Number.isNaN(n) ? 0 : n };
      }
      if (callee.obj.kind === 'ident' && callee.obj.name === 'Double' && prop === 'parseDouble' && args[0]) {
        const n = Number.parseFloat(this.toDisplayString(this.evalExpr(args[0])));
        return { kind: 'double', value: Number.isNaN(n) ? 0 : n };
      }
      if (callee.obj.kind === 'ident' && callee.obj.name === 'String' && prop === 'valueOf' && args[0]) {
        return { kind: 'string', value: this.toDisplayString(this.evalExpr(args[0])) };
      }

      const obj = this.evalExpr(callee.obj);

      // Java Scanner input methods
      if (obj.kind === 'scanner') {
        const prompt = this.lastPromptLine(`Enter input for ${callee.obj.kind === 'ident' ? callee.obj.name : 'Scanner'}.${prop}():`);
        if (prop === 'nextLine') {
          return { kind: 'string', value: this.stdin.readLine(prompt, line) };
        }
        const tok = this.stdin.readToken(prompt, line);
        if (prop === 'nextInt' || prop === 'nextLong' || prop === 'nextShort' || prop === 'nextByte') {
          const n = Number.parseInt(tok, 10);
          return { kind: 'int', value: Number.isNaN(n) ? 0 : n };
        }
        if (prop === 'nextDouble' || prop === 'nextFloat') {
          const n = Number.parseFloat(tok);
          return { kind: 'double', value: Number.isNaN(n) ? 0 : n };
        }
        if (prop === 'nextBoolean') {
          return { kind: 'bool', value: tok.toLowerCase() === 'true' };
        }
        return { kind: 'string', value: tok };
      }

      // Vector methods
      if (obj.kind === 'array') {
        if (prop === 'size') return { kind: 'int', value: obj.items.length };
        if (prop === 'empty') return { kind: 'bool', value: obj.items.length === 0 };
        if (prop === 'push_back' && args[0]) {
          obj.items.push(this.coerceToType(obj.elemType, this.evalExpr(args[0])));
          return { kind: 'void', value: undefined };
        }
        if (prop === 'pop_back') {
          obj.items.pop();
          return { kind: 'void', value: undefined };
        }
      }

      // String methods (Java & C++)
      if (obj.kind === 'string') {
        if (prop === 'length' || prop === 'size') return { kind: 'int', value: obj.value.length };
        if (prop === 'empty') return { kind: 'bool', value: obj.value.length === 0 };
        if (prop === 'charAt' && args[0]) {
          const i = Math.trunc(this.toNumber(this.evalExpr(args[0])));
          return { kind: 'char', value: obj.value[i] ?? '\0' };
        }
        if (prop === 'equals' && args[0]) {
          return { kind: 'bool', value: obj.value === this.toDisplayString(this.evalExpr(args[0])) };
        }
        if (prop === 'equalsIgnoreCase' && args[0]) {
          return {
            kind: 'bool',
            value: obj.value.toLowerCase() === this.toDisplayString(this.evalExpr(args[0])).toLowerCase(),
          };
        }
        if (prop === 'toUpperCase') return { kind: 'string', value: obj.value.toUpperCase() };
        if (prop === 'toLowerCase') return { kind: 'string', value: obj.value.toLowerCase() };
        if (prop === 'substring' && args[0]) {
          const s = Math.trunc(this.toNumber(this.evalExpr(args[0])));
          const e = args[1] ? Math.trunc(this.toNumber(this.evalExpr(args[1]))) : undefined;
          return { kind: 'string', value: obj.value.slice(s, e) };
        }
      }

      return { kind: 'int', value: 0 };
    }

    if (callee.kind === 'ident') {
      const fnName = callee.name;

      // Common C/C++ stdlib helpers
      if (fnName === 'sizeof' && args[0]) {
        const v = this.evalExpr(args[0]);
        if (v.kind === 'array') return { kind: 'int', value: v.items.length * 4 };
        if (v.kind === 'double') return { kind: 'int', value: 8 };
        if (v.kind === 'char') return { kind: 'int', value: 1 };
        return { kind: 'int', value: 4 };
      }
      if (fnName === 'strlen' && args[0]) {
        return { kind: 'int', value: this.toDisplayString(this.evalExpr(args[0])).length };
      }
      if (fnName === 'strcmp' && args[0] && args[1]) {
        const a = this.toDisplayString(this.evalExpr(args[0]));
        const b = this.toDisplayString(this.evalExpr(args[1]));
        return { kind: 'int', value: a < b ? -1 : a > b ? 1 : 0 };
      }
      if (fnName === 'abs' && args[0]) {
        const v = this.evalExpr(args[0]);
        return { kind: v.kind === 'double' ? 'double' : 'int', value: Math.abs(this.toNumber(v)) };
      }
      if (fnName === 'sqrt' && args[0]) {
        return { kind: 'double', value: Math.sqrt(this.toNumber(this.evalExpr(args[0]))) };
      }
      if (fnName === 'pow' && args[0] && args[1]) {
        return {
          kind: 'double',
          value: Math.pow(this.toNumber(this.evalExpr(args[0])), this.toNumber(this.evalExpr(args[1]))),
        };
      }
      if (fnName === 'max' && args[0] && args[1]) {
        const a = this.evalExpr(args[0]);
        const b = this.evalExpr(args[1]);
        return this.toNumber(a) >= this.toNumber(b) ? a : b;
      }
      if (fnName === 'min' && args[0] && args[1]) {
        const a = this.evalExpr(args[0]);
        const b = this.evalExpr(args[1]);
        return this.toNumber(a) <= this.toNumber(b) ? a : b;
      }

      // User-defined function / static method
      const fnDef = this.functions.get(fnName);
      if (fnDef) {
        if (this.frames.length >= MAX_CALL_DEPTH) {
          throw new RuntimeStopError(`Maximum recursion depth (${MAX_CALL_DEPTH}) reached in \`${fnName}()\`.`, line);
        }
        const evaluatedArgs = args.map((a) => this.evalExpr(a));
        const fnScope = new Map<string, Slot>();
        fnDef.params.forEach((p, idx) => {
          const argVal = evaluatedArgs[idx] ?? this.defaultValForType(p.typeName).val;
          const coerced = p.isArray || p.isPtr ? argVal : this.coerceToType(p.typeName, argVal);
          fnScope.set(p.name, {
            name: p.name,
            typeName: p.typeName,
            val: coerced,
            initialized: true,
            addr: this.allocAddr(),
          });
        });
        const argsSummary = evaluatedArgs.map((v) => this.formatVal(v, true)).join(', ');
        this.frames.push({ fnName, argsSummary, scopes: [fnScope] });
        this.recordStep(fnDef.line, `Call ${fnName}(${argsSummary})`, `Calls \`${fnName}(${argsSummary})\` and pushes stack frame.`);

        let retVal: RuntimeVal = { kind: 'void', value: undefined };
        try {
          this.execStmt(fnDef.body);
        } catch (sig) {
          if (sig instanceof ReturnSignal) {
            retVal = sig.val;
          } else {
            this.frames.pop();
            throw sig;
          }
        }
        this.frames.pop();
        return retVal;
      }
    }

    return { kind: 'int', value: 0 };
  }
}

// ---------- Public Entry Point ----------

export function traceCLikeProgram(
  language: CLikeTraceLanguage,
  code: string,
  options?: CLikeTraceOptions
): CLikeTraceResult {
  if (!code.trim()) {
    const label = language === 'cpp' ? 'C++' : language === 'java' ? 'Java' : 'C';
    return {
      steps: [],
      stdout: '',
      stderr: `Editor is empty. Write a ${label} program first to visualize its execution.`,
      errorKind: 'syntax',
    };
  }

  if ((language === 'c' || language === 'cpp') && /\b(malloc|calloc|realloc|free)\s*\(/.test(code)) {
    return {
      steps: [],
      stdout: '',
      stderr:
        'Dynamic heap functions (`malloc`/`calloc`/`free`) require a native debugger backend. Use fixed-size arrays or `vector` to trace step by step.',
      errorKind: 'unsupported',
    };
  }

  const lex = tokenizeCLike(code, language);
  if (lex.error) {
    return {
      steps: [],
      stdout: '',
      stderr: lex.error.beginnerExplanation || lex.error.message,
      errorKind: 'syntax',
    };
  }

  const { tokens } = preprocessTokens(lex.tokens, language);
  const parser = new CLikeParser(tokens, language);

  let parsed: { functions: Map<string, FuncDef>; globals: Stmt[]; mainClassFound: boolean };
  try {
    parsed = parser.parseProgram();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error parsing program.';
    return {
      steps: [],
      stdout: '',
      stderr: msg,
      errorKind: 'syntax',
    };
  }

  if (language === 'java' && !parsed.mainClassFound && !parsed.functions.has('main')) {
    return {
      steps: [],
      stdout: '',
      stderr: 'Could not find a `class` with `public static void main(String[] args)` in your Java program.',
      errorKind: 'syntax',
    };
  }

  const runtime = new CLikeRuntime(language, parsed.functions, options);
  try {
    runtime.run(parsed.globals);
  } catch (err) {
    if (err instanceof PauseForInputSignal) {
      runtime.recordStep(
        err.line,
        'Waiting for input',
        `Program paused on line ${err.line} waiting for standard input.`
      );
      return {
        steps: runtime.steps,
        stdout: runtime.output,
        stderr: '',
        needsInput: true,
        inputPrompt: err.prompt,
        notice: 'Enter input below and click Continue Trace to step through the rest of your program.',
      };
    }
    if (err instanceof ParseError) {
      return {
        steps: runtime.steps,
        stdout: runtime.output,
        stderr: err.message,
        errorKind: 'syntax',
      };
    }
    if (err instanceof RuntimeStopError) {
      return {
        steps: runtime.steps,
        stdout: runtime.output,
        stderr: err.message,
        errorKind: err.kind,
      };
    }
    return {
      steps: runtime.steps,
      stdout: runtime.output,
      stderr: err instanceof Error ? err.message : 'Unexpected trace error.',
      errorKind: 'runtime',
    };
  }

  const langLabel = language === 'cpp' ? 'C++' : language === 'java' ? 'Java' : 'C';
  return {
    steps: runtime.steps,
    stdout: runtime.output,
    stderr: '',
    truncated: runtime.truncated,
    notice: runtime.truncated
      ? `Trace capped at ${MAX_STEPS} steps to keep the browser responsive.`
      : `${langLabel} step-by-step trace supports variables, expressions, if/else if/else, loops, arrays, functions, and interactive input.`,
  };
}
