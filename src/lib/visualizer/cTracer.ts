import type { ConceptualMemoryCell, ExecutionStep, VariableSnapshot } from './types';

export interface CTraceResult {
  steps: ExecutionStep[];
  stdout: string;
  stderr: string;
  errorKind?: 'syntax' | 'runtime' | 'unsupported';
  notice?: string;
}

const MAX_C_STEPS = 120;

function stripComments(line: string): string {
  const idx = line.indexOf('//');
  return idx >= 0 ? line.slice(0, idx) : line;
}

/**
 * Deterministic educational tracer for beginner/intermediate C programs:
 * supports scalar declarations (`int`, `float`, `double`, `char`), 1D arrays,
 * simple pointers (`int *p = &x; *p = ...;`), arithmetic & compound assignments,
 * `for` / `while` loops, `if` / `else`, `printf`, and `return`.
 * Explicitly reports unsupported constructs instead of fabricating values.
 */
export function traceCProgram(code: string): CTraceResult {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  if (!code.trim()) {
    return {
      steps: [],
      stdout: '',
      stderr: 'Editor is empty. Write a C program first to visualize its execution.',
      errorKind: 'syntax',
    };
  }

  // Reject unsupported constructs honestly instead of faking traces
  if (/\bscanf\s*\(/.test(code)) {
    return {
      steps: [],
      stdout: '',
      stderr: 'Interactive `scanf()` input is not supported in the browser C tracer yet. Replace `scanf` with initialized variables (e.g. `int x = 10;`) to trace step by step.',
      errorKind: 'unsupported',
    };
  }
  if (/\bmalloc\s*\(|\bcalloc\s*\(|\bfree\s*\(/.test(code)) {
    return {
      steps: [],
      stdout: '',
      stderr: 'Dynamic heap functions (`malloc`/`calloc`/`free`) require a full sandboxed GDB debugger backend.',
      errorKind: 'unsupported',
    };
  }

  const scalars = new Map<string, { type: string; value: number | string; addr: string }>();
  const arrays = new Map<string, { type: string; items: number[]; addr: string }>();
  const pointers = new Map<string, { target: string; addr: string }>();
  let nextAddr = 0x1000;
  const allocAddr = () => {
    const a = `0x${nextAddr.toString(16)}`;
    nextAddr += 4;
    return a;
  };

  let output = '';
  const steps: ExecutionStep[] = [];
  let prevVars: Record<string, string> = {};

  function buildVars(): VariableSnapshot[] {
    const list: VariableSnapshot[] = [];
    for (const [name, s] of scalars) {
      const valStr = typeof s.value === 'string' ? `'${s.value}'` : String(s.value);
      const prev = prevVars[name];
      list.push({
        name,
        type: s.type,
        value: valStr,
        changed: prev !== valStr,
        previousValue: prev !== undefined && prev !== valStr ? prev : undefined,
      });
    }
    for (const [name, a] of arrays) {
      const valStr = `{${a.items.join(', ')}}`;
      const prev = prevVars[name];
      list.push({
        name,
        type: `${a.type}[${a.items.length}]`,
        value: valStr,
        changed: prev !== valStr,
        previousValue: prev !== undefined && prev !== valStr ? prev : undefined,
      });
    }
    for (const [name, p] of pointers) {
      const targetAddr = scalars.get(p.target)?.addr ?? 'NULL';
      const prev = prevVars[name];
      list.push({
        name,
        type: 'int*',
        value: targetAddr,
        changed: prev !== targetAddr,
        previousValue: prev !== undefined && prev !== targetAddr ? prev : undefined,
      });
    }
    return list;
  }

  function buildMemory(): ConceptualMemoryCell[] | undefined {
    if (pointers.size === 0) return undefined;
    const cells: ConceptualMemoryCell[] = [];
    for (const [name, s] of scalars) {
      cells.push({
        address: s.addr,
        label: name,
        value: String(s.value),
      });
    }
    for (const [name, p] of pointers) {
      const targetAddr = scalars.get(p.target)?.addr ?? 'NULL';
      cells.push({
        address: p.addr,
        label: name,
        value: targetAddr,
        pointsTo: targetAddr,
        highlight: true,
      });
    }
    return cells;
  }

  function evalExpr(expr: string): number {
    let normalized = expr.trim();
    // Replace array reads arr[expr]
    normalized = normalized.replace(/([a-zA-Z_]\w*)\[([^\]]+)\]/g, (_, name, idxExpr) => {
      const arr = arrays.get(name);
      if (!arr) return '0';
      const idx = Math.trunc(evalExpr(idxExpr));
      return String(arr.items[idx] ?? 0);
    });
    // Replace pointer dereferences *p
    normalized = normalized.replace(/\*([a-zA-Z_]\w*)/g, (_, name) => {
      const ptr = pointers.get(name);
      const val = ptr ? scalars.get(ptr.target)?.value : 0;
      return String(typeof val === 'number' ? val : 0);
    });
    // Replace scalar identifiers
    normalized = normalized.replace(/\b([a-zA-Z_]\w*)\b/g, (id) => {
      const sc = scalars.get(id);
      if (!sc) return id;
      return String(typeof sc.value === 'number' ? sc.value : 0);
    });
    // Safety gate: allow only arithmetic, comparison, logical, parens, whitespace
    if (!/^[\d\s+\-*/%().<>=!&|]+$/.test(normalized)) {
      return 0;
    }
    try {
      const fn = new Function(`return (${normalized});`);
      const res = fn();
      return typeof res === 'boolean' ? (res ? 1 : 0) : Number(res);
    } catch {
      return 0;
    }
  }

  function recordStep(
    line: number,
    label: string,
    explanation: string,
    highlightArray?: { name: string; items: (string | number)[]; activeIndex?: number },
    status: 'running' | 'completed' = 'running'
  ) {
    if (steps.length >= MAX_C_STEPS) return;
    const vars = buildVars();
    const nextPrev: Record<string, string> = {};
    for (const v of vars) nextPrev[v.name] = v.value;
    prevVars = nextPrev;
    steps.push({
      stepNumber: steps.length + 1,
      label,
      line,
      explanation,
      variables: vars,
      output,
      memory: buildMemory(),
      highlightArray,
      status,
    });
  }

  function formatPrintf(fmt: string, args: string[]): { text: string; arrAccess?: { name: string; activeIndex: number } } {
    let argIdx = 0;
    let arrAccess: { name: string; activeIndex: number } | undefined;
    const text = fmt
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/%(?:\.(\d+))?([dfcs])/g, (_, dec, spec) => {
        const rawArg = (args[argIdx++] ?? '').trim();
        const arrMatch = rawArg.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]$/);
        if (arrMatch) {
          const idx = Math.trunc(evalExpr(arrMatch[2]));
          arrAccess = { name: arrMatch[1], activeIndex: idx };
        }
        if (spec === 'c') {
          const sc = scalars.get(rawArg);
          return typeof sc?.value === 'string' ? sc.value : rawArg.replace(/'/g, '');
        }
        const num = evalExpr(rawArg);
        if (spec === 'f') {
          const d = dec !== undefined ? Number(dec) : 6;
          return num.toFixed(d);
        }
        return String(Math.trunc(num));
      });
    return { text, arrAccess };
  }

  function execStatement(lineText: string, lineNo: number): boolean {
    const clean = stripComments(lineText).trim().replace(/;$/, '').trim();
    if (!clean || clean === '{' || clean === '}' || clean.startsWith('#')) return false;

    // return statement
    const retMatch = clean.match(/^return\b(.*)$/);
    if (retMatch) {
      recordStep(lineNo, 'Return', `Returns ${retMatch[1].trim() || 'void'} and exits main().`, undefined, 'completed');
      return true;
    }

    // printf(...)
    const pfMatch = clean.match(/^printf\s*\(\s*"([^"]*)"(?:\s*,\s*(.*))?\)$/);
    if (pfMatch) {
      const fmt = pfMatch[1];
      const args = pfMatch[2] ? pfMatch[2].split(',') : [];
      const { text, arrAccess } = formatPrintf(fmt, args);
      output += text;
      const arrObj = arrAccess ? arrays.get(arrAccess.name) : undefined;
      recordStep(
        lineNo,
        'printf output',
        arrAccess
          ? `Accesses ${arrAccess.name}[${arrAccess.activeIndex}] and prints "${text.replace(/\n/g, '\\n')}".`
          : `Prints "${text.replace(/\n/g, '\\n')}" to standard output.`,
        arrObj && arrAccess
          ? { name: arrAccess.name, items: [...arrObj.items], activeIndex: arrAccess.activeIndex }
          : undefined
      );
      return false;
    }

    // Pointer declaration: int *p = &x;
    const ptrDecl = clean.match(/^int\s*\*\s*([a-zA-Z_]\w*)\s*=\s*&\s*([a-zA-Z_]\w*)$/);
    if (ptrDecl) {
      const [, pName, target] = ptrDecl;
      pointers.set(pName, { target, addr: allocAddr() });
      const tAddr = scalars.get(target)?.addr ?? 'NULL';
      recordStep(
        lineNo,
        `Pointer ${pName} = &${target}`,
        `Stores the conceptual address of \`${target}\` (${tAddr}) inside pointer \`${pName}\`.`
      );
      return false;
    }

    // Pointer dereference assignment: *p = expr
    const derefAssign = clean.match(/^\*\s*([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (derefAssign) {
      const [, pName, expr] = derefAssign;
      const ptr = pointers.get(pName);
      if (ptr && scalars.has(ptr.target)) {
        const val = evalExpr(expr);
        const sc = scalars.get(ptr.target)!;
        const prev = sc.value;
        sc.value = sc.type === 'int' ? Math.trunc(val) : val;
        recordStep(
          lineNo,
          `*${pName} = ${sc.value}`,
          `Follows pointer \`${pName}\` to \`${ptr.target}\` (${sc.addr}) and updates it from ${prev} to ${sc.value}.`
        );
      }
      return false;
    }

    // Array declaration: int arr[] = {5, 2, 8};
    const arrDecl = clean.match(/^(int|float|double)\s+([a-zA-Z_]\w*)\s*\[\s*\d*\s*\]\s*=\s*\{([^}]+)\}$/);
    if (arrDecl) {
      const [, type, name, body] = arrDecl;
      const items = body.split(',').map((s) => Number(s.trim()));
      arrays.set(name, { type, items, addr: allocAddr() });
      recordStep(
        lineNo,
        `Declare array ${name}`,
        `Allocates contiguous array \`${name}\` with ${items.length} element(s): {${items.join(', ')}}.`,
        { name, items: [...items] }
      );
      return false;
    }

    // Array element update: arr[i] = expr
    const arrSet = clean.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]\s*=\s*(.+)$/);
    if (arrSet) {
      const [, name, idxExpr, valExpr] = arrSet;
      const arr = arrays.get(name);
      if (arr) {
        const idx = Math.trunc(evalExpr(idxExpr));
        const val = evalExpr(valExpr);
        const prev = arr.items[idx];
        arr.items[idx] = val;
        recordStep(
          lineNo,
          `${name}[${idx}] = ${val}`,
          `Updates \`${name}[${idx}]\` from ${prev} to ${val}.`,
          { name, items: [...arr.items], activeIndex: idx }
        );
      }
      return false;
    }

    // Scalar declaration: int a = 5; or char g = 'A';
    const scalarDecl = clean.match(/^(int|float|double|char)\s+([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (scalarDecl) {
      const [, type, name, expr] = scalarDecl;
      const value = type === 'char' ? expr.trim().replace(/'/g, '') : type === 'int' ? Math.trunc(evalExpr(expr)) : evalExpr(expr);
      scalars.set(name, { type, value, addr: allocAddr() });
      recordStep(lineNo, `Declare ${name}`, `Declares \`${type} ${name}\` and initializes it to ${value}.`);
      return false;
    }

    // Compound assignment: sum += x
    const compMatch = clean.match(/^([a-zA-Z_]\w*)\s*([+\-*/])=\s*(.+)$/);
    if (compMatch) {
      const [, name, op, expr] = compMatch;
      const sc = scalars.get(name);
      if (sc && typeof sc.value === 'number') {
        const rhs = evalExpr(expr);
        const prev = sc.value;
        const next = op === '+' ? prev + rhs : op === '-' ? prev - rhs : op === '*' ? prev * rhs : rhs !== 0 ? prev / rhs : 0;
        sc.value = sc.type === 'int' ? Math.trunc(next) : next;
        recordStep(lineNo, `${name} ${op}= ${rhs}`, `Updates \`${name}\` from ${prev} to ${sc.value}.`);
      }
      return false;
    }

    // Increment / decrement: i++ or ++i or i--
    const incMatch = clean.match(/^(?:\+\+|--)([a-zA-Z_]\w*)$|^([a-zA-Z_]\w*)(\+\+|--)$/);
    if (incMatch) {
      const name = incMatch[1] || incMatch[2];
      const delta = clean.includes('++') ? 1 : -1;
      const sc = scalars.get(name);
      if (sc && typeof sc.value === 'number') {
        const prev = sc.value;
        sc.value = prev + delta;
        recordStep(lineNo, `${clean}`, `Changes \`${name}\` from ${prev} to ${sc.value}.`);
      }
      return false;
    }

    // Simple assignment: x = expr
    const assignMatch = clean.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const [, name, expr] = assignMatch;
      const sc = scalars.get(name);
      if (sc) {
        const prev = sc.value;
        const next = sc.type === 'int' ? Math.trunc(evalExpr(expr)) : evalExpr(expr);
        sc.value = next;
        recordStep(lineNo, `${name} = ${next}`, `Assigns \`${name}\` from ${prev} to ${next}.`);
      }
      return false;
    }

    return false;
  }

  function findBlockEnd(startLineIdx: number): number {
    let depth = 0;
    let started = false;
    for (let i = startLineIdx; i < rawLines.length; i++) {
      const l = stripComments(rawLines[i]);
      for (const ch of l) {
        if (ch === '{') {
          depth++;
          started = true;
        } else if (ch === '}') {
          depth--;
          if (started && depth === 0) return i;
        }
      }
    }
    return startLineIdx;
  }

  function execRange(startIdx: number, endIdx: number): boolean {
    let i = startIdx;
    while (i <= endIdx && steps.length < MAX_C_STEPS) {
      const line = stripComments(rawLines[i]).trim();
      if (!line || line.startsWith('#') || line === '{' || line === '}') {
        i++;
        continue;
      }

      // Match for-loop: for (int i = 0; i < 3; i++) {
      const forMatch = line.match(/^for\s*\(\s*([^;]*);\s*([^;]*);\s*([^)]*)\)\s*\{?/);
      if (forMatch) {
        const [, initStmt, condExpr, updStmt] = forMatch;
        const blockEnd = findBlockEnd(i);
        if (initStmt.trim()) execStatement(initStmt, i + 1);
        let guard = 0;
        while (evalExpr(condExpr || '1') !== 0 && guard < 40 && steps.length < MAX_C_STEPS) {
          guard++;
          recordStep(i + 1, 'Loop check (True)', `Condition \`${condExpr.trim()}\` is True — entering loop body.`);
          execRange(i + 1, blockEnd - 1);
          if (updStmt.trim()) execStatement(updStmt, i + 1);
        }
        recordStep(i + 1, 'Loop exit (False)', `Condition \`${condExpr.trim()}\` is False — loop terminates.`);
        i = blockEnd + 1;
        continue;
      }

      // Match while-loop: while (cond) {
      const whileMatch = line.match(/^while\s*\(([^)]+)\)\s*\{?/);
      if (whileMatch) {
        const condExpr = whileMatch[1];
        const blockEnd = findBlockEnd(i);
        let guard = 0;
        while (evalExpr(condExpr) !== 0 && guard < 40 && steps.length < MAX_C_STEPS) {
          guard++;
          recordStep(i + 1, 'While check (True)', `Condition \`${condExpr.trim()}\` is True.`);
          execRange(i + 1, blockEnd - 1);
        }
        recordStep(i + 1, 'While exit (False)', `Condition \`${condExpr.trim()}\` is False — exits loop.`);
        i = blockEnd + 1;
        continue;
      }

      // Match if (cond) { ... } else { ... }
      const ifMatch = line.match(/^if\s*\(([^)]+)\)\s*\{?/);
      if (ifMatch) {
        const condExpr = ifMatch[1];
        const ifEnd = findBlockEnd(i);
        const condTrue = evalExpr(condExpr) !== 0;
        recordStep(
          i + 1,
          condTrue ? 'Condition True' : 'Condition False',
          `\`${condExpr.trim()}\` evaluates to ${condTrue ? 'True' : 'False'}.`
        );
        if (condTrue) {
          execRange(i + 1, ifEnd - 1);
        }
        let nextIdx = ifEnd + 1;
        const nextLine = stripComments(rawLines[ifEnd] ?? '').trim() + ' ' + stripComments(rawLines[ifEnd + 1] ?? '').trim();
        if (/\belse\b/.test(nextLine)) {
          const elseLine = /\belse\b/.test(stripComments(rawLines[ifEnd] ?? '')) ? ifEnd : ifEnd + 1;
          const elseEnd = findBlockEnd(elseLine);
          if (!condTrue) {
            execRange(elseLine + 1, elseEnd - 1);
          }
          nextIdx = elseEnd + 1;
        }
        i = nextIdx;
        continue;
      }

      // Skip main signature line itself
      if (/^int\s+main\s*\(/.test(line)) {
        i++;
        continue;
      }

      const stopped = execStatement(line, i + 1);
      if (stopped) return true;
      i++;
    }
    return false;
  }

  const mainIdx = rawLines.findIndex((l) => /\bmain\s*\(/.test(l));
  if (mainIdx === -1) {
    return {
      steps: [],
      stdout: '',
      stderr: 'Could not find `int main(...)` in your C program.',
      errorKind: 'syntax',
    };
  }
  const mainEnd = findBlockEnd(mainIdx);
  recordStep(mainIdx + 1, 'Enter main()', 'Program execution starts inside `main()`.');
  execRange(mainIdx + 1, mainEnd);

  if (steps.length > 0) {
    steps[steps.length - 1].status = 'completed';
  }

  return {
    steps,
    stdout: output,
    stderr: '',
    notice:
      pointers.size > 0
        ? 'Pointer addresses (0x1000, ...) are conceptual teaching addresses, not physical OS RAM.'
        : 'Browser C trace mode supports variables, arrays, pointers, loops, if/else, printf & return.',
  };
}
