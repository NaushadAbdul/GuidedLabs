import type { ExecutionStep, VariableSnapshot } from '@/lib/visualizer/types';
import type { SupportedLanguage } from '@/types/database';

export interface TraceTableRow {
  index: number;
  stepNumber: number;
  line: number;
  condition: 'True' | 'False' | null;
  values: Record<string, { value: string; changed: boolean }>;
  outputDelta: string;
}

export interface TraceTableModel {
  columns: string[];
  rows: TraceTableRow[];
}

export interface BasicMemoryCard {
  name: string;
  type: string;
  value: string;
  kindLabel: 'primitive' | 'object' | 'collection' | 'pointer' | 'array';
  changed: boolean;
  items?: { key: string; value: string }[];
}

export interface StackRow {
  address: string;
  name: string;
  type: string;
  bytes: number;
  kind: 'PTR' | 'VAL';
  storedValue: string;
  pointsTo: string;
  changed: boolean;
}

export interface HeapFieldRow {
  address: string;
  offset: string;
  field: string;
  type: string;
  bytes: number;
  kind: 'HEADER' | 'VALUE' | 'PTR';
  value: string;
  pointsTo: string;
}

export interface HeapObjectBlock {
  address: string;
  type: string;
  totalBytes: number;
  label: string;
  fields: HeapFieldRow[];
}

export interface AdvancedMemoryModel {
  modelNote: string;
  stack: StackRow[];
  heap: HeapObjectBlock[];
}

function toHex(num: bigint): string {
  return `0x${num.toString(16)}`;
}

/**
 * Infers whether a conditional/loop line evaluated to True or False based on
 * the source text and whether the subsequent step executed an indented/next line.
 */
function inferCondition(
  lines: string[],
  step: ExecutionStep,
  nextStep: ExecutionStep | undefined
): 'True' | 'False' | null {
  if (step.conditionResult) {
    return step.conditionResult;
  }

  const raw = lines[step.line - 1] ?? '';
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isLoopOrCond =
    /^(for|while|if|elif)\b/.test(trimmed) ||
    /^(\}\s*)?(for|while|if|else\s+if)\s*\(/.test(trimmed);

  if (!isLoopOrCond) return null;

  // Check if explanation explicitly mentions true/false
  const exp = step.explanation.toLowerCase();
  if (exp.includes('false') || exp.includes('exits') || exp.includes('terminat') || exp.includes('skip')) {
    return 'False';
  }
  if (exp.includes('true') || exp.includes('enter') || exp.includes('iteration')) {
    return 'True';
  }

  if (!nextStep) {
    return step.status === 'completed' ? 'False' : null;
  }

  // In Python/C traces, entering the loop/branch body usually moves to a line
  // right after the header (and often more indented in Python).
  const curIndent = raw.search(/\S/);
  const nextRaw = lines[nextStep.line - 1] ?? '';
  const nextIndent = nextRaw.search(/\S/);

  if (nextStep.line > step.line && nextIndent > curIndent) {
    return 'True';
  }
  if (nextStep.line > step.line && nextStep.line <= step.line + 3) {
    return 'True';
  }
  if (nextStep.line === step.line) {
    return 'True';
  }
  return 'False';
}

/**
 * Builds the step-by-step execution Table model matching the reference layout:
 * Step | Line | Condition | <var1> | <var2> | ... | Output
 */
export function buildTraceTableModel(
  steps: ExecutionStep[],
  sourceCode: string
): TraceTableModel {
  const lines = sourceCode.split('\n');
  const columnSet = new Set<string>();

  for (const step of steps) {
    for (const v of step.variables) {
      if (v.name && !v.name.startsWith('__')) {
        columnSet.add(v.name);
      }
    }
  }

  const columns = Array.from(columnSet);
  const prevValues: Record<string, string> = {};
  let prevOutput = '';

  const rows: TraceTableRow[] = steps.map((step, idx) => {
    const values: Record<string, { value: string; changed: boolean }> = {};

    for (const col of columns) {
      const found = step.variables.find((v) => v.name === col);
      if (found) {
        const changed =
          Boolean(found.changed) ||
          (prevValues[col] !== undefined && prevValues[col] !== found.value) ||
          prevValues[col] === undefined;
        values[col] = { value: found.value, changed };
        prevValues[col] = found.value;
      } else {
        values[col] = { value: '', changed: false };
      }
    }

    const fullOut = step.output ?? '';
    let outputDelta = '';
    if (fullOut.length > prevOutput.length && fullOut.startsWith(prevOutput)) {
      outputDelta = fullOut.slice(prevOutput.length).replace(/\n$/, '');
    } else if (fullOut && fullOut !== prevOutput) {
      outputDelta = fullOut.replace(/\n$/, '');
    }
    prevOutput = fullOut;

    return {
      index: idx,
      stepNumber: step.stepNumber || idx + 1,
      line: step.line,
      condition: inferCondition(lines, step, steps[idx + 1]),
      values,
      outputDelta,
    };
  });

  return { columns, rows };
}

function classifyVariableKind(v: VariableSnapshot): BasicMemoryCard['kindLabel'] {
  const t = v.type.toLowerCase();
  if (t.includes('ptr') || t.includes('pointer') || v.type.includes('*')) return 'pointer';
  if (t.includes('list') || t.includes('tuple') || t.includes('set') || t.includes('dict') || t.includes('vector')) {
    return 'collection';
  }
  if (t.includes('array') || t.includes('[')) return 'array';
  if (
    t.includes('int') ||
    t.includes('float') ||
    t.includes('double') ||
    t.includes('bool') ||
    t.includes('char') ||
    t.includes('none') ||
    t.includes('str')
  ) {
    return 'primitive';
  }
  return 'object';
}

function parseCollectionItems(v: VariableSnapshot): { key: string; value: string }[] | undefined {
  const trimmed = v.value.trim();
  if (
    (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
    (trimmed.startsWith('(') && trimmed.endsWith(')')) ||
    (trimmed.startsWith('{') && trimmed.endsWith('}') && !trimmed.includes(':'))
  ) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    const parts = inner.split(',').map((s) => s.trim()).slice(0, 12);
    return parts.map((val, idx) => ({ key: String(idx), value: val }));
  }
  if (trimmed.startsWith('{') && trimmed.endsWith('}') && trimmed.includes(':')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner
      .split(',')
      .map((s) => s.trim())
      .slice(0, 10)
      .map((pair, idx) => {
        const colon = pair.indexOf(':');
        if (colon === -1) return { key: String(idx), value: pair };
        return {
          key: pair.slice(0, colon).trim(),
          value: pair.slice(colon + 1).trim(),
        };
      });
  }
  return undefined;
}

export function buildBasicMemoryCards(step: ExecutionStep | null): BasicMemoryCard[] {
  if (!step) return [];
  return step.variables
    .filter((v) => v.name && !v.name.startsWith('__'))
    .map((v) => ({
      name: v.name,
      type: v.type,
      value: v.value,
      kindLabel: classifyVariableKind(v),
      changed: Boolean(v.changed),
      items: parseCollectionItems(v),
    }));
}

function normalizeType(raw: string): string {
  const t = raw.toLowerCase();
  if (t.includes('int')) return 'int';
  if (t.includes('float')) return 'float';
  if (t.includes('double')) return 'double';
  if (t.includes('bool')) return 'bool';
  if (t.includes('str')) return 'str';
  if (t.includes('list')) return 'list';
  if (t.includes('dict')) return 'dict';
  if (t.includes('tuple')) return 'tuple';
  if (t.includes('set')) return 'set';
  if (t.includes('none')) return 'NoneType';
  if (t.includes('char')) return 'char';
  return raw || 'object';
}

function sizeForCPrimitive(t: string): number {
  if (t.includes('double') || t.includes('long long') || t.includes('*')) return 8;
  if (t.includes('char')) return 1;
  if (t.includes('short')) return 2;
  return 4;
}

/**
 * Builds the representative 64-bit conceptual STACK + HEAP memory layout
 * matching the Advanced Memory view reference.
 */
export function buildAdvancedMemoryModel(
  step: ExecutionStep | null,
  language: SupportedLanguage
): AdvancedMemoryModel {
  if (!step) {
    return {
      modelNote:
        language === 'python'
          ? 'CPython model: every name is an 8-byte PyObject*, and each object carries a refcount + type-pointer header. Addresses are a representative 64-bit layout.'
          : language === 'c'
            ? 'C memory model: local variables live directly on the stack frame, while pointers store 8-byte addresses. Addresses are a representative 64-bit layout.'
            : language === 'cpp'
              ? 'C++ memory model: automatic locals live on the stack frame, while pointers/vectors reference heap storage. Addresses are a representative 64-bit layout.'
              : language === 'java'
                ? 'JVM memory model: primitive variables live in stack frame slots, while object/array references point to the managed heap. Addresses are a representative 64-bit layout.'
                : 'Conceptual memory model: stack slots hold local bindings and pointers to heap objects. Addresses are a representative 64-bit layout.',
      stack: [],
      heap: [],
    };
  }

  const vars = step.variables.filter((v) => v.name && !v.name.startsWith('__'));
  const stackBase = BigInt('0x7fffffffeff8');
  const heapBase = BigInt('0x555555559000');

  if (language === 'python') {
    const stack: StackRow[] = [];
    const heap: HeapObjectBlock[] = [];
    // Intern identical small ints / bools / None so equal values point to the same heap address
    const interned = new Map<string, string>();
    let heapCursor = heapBase;

    vars.forEach((v, idx) => {
      const stackAddr = toHex(stackBase - BigInt(idx * 8));
      const normType = normalizeType(v.type);
      const internKey = `${normType}:${v.value}`;
      const canIntern =
        normType === 'bool' ||
        normType === 'NoneType' ||
        (normType === 'int' && /^-?\d+$/.test(v.value.trim()) && Math.abs(Number(v.value.trim())) <= 256);

      let objAddr = canIntern ? interned.get(internKey) : undefined;
      if (!objAddr) {
        objAddr = toHex(heapCursor);
        if (canIntern) interned.set(internKey, objAddr);

        const base = heapCursor;
        if (normType === 'int' || normType === 'bool') {
          heap.push({
            address: objAddr,
            type: normType,
            totalBytes: 24,
            label: `${normType} ${v.value}`,
            fields: [
              {
                address: toHex(base),
                offset: '+0',
                field: 'ob_refcount',
                type: 'Py_ssize_t',
                bytes: 8,
                kind: 'HEADER',
                value: '',
                pointsTo: '',
              },
              {
                address: toHex(base + BigInt(8)),
                offset: '+8',
                field: 'ob_type',
                type: 'PyTypeObject *',
                bytes: 8,
                kind: 'HEADER',
                value: '',
                pointsTo: `type ${normType}`,
              },
              {
                address: toHex(base + BigInt(16)),
                offset: '+16',
                field: 'ob_digit',
                type: normType,
                bytes: 8,
                kind: 'VALUE',
                value: v.value,
                pointsTo: '',
              },
            ],
          });
          heapCursor += BigInt(32);
        } else if (normType === 'float') {
          heap.push({
            address: objAddr,
            type: 'float',
            totalBytes: 24,
            label: `float ${v.value}`,
            fields: [
              { address: toHex(base), offset: '+0', field: 'ob_refcount', type: 'Py_ssize_t', bytes: 8, kind: 'HEADER', value: '', pointsTo: '' },
              { address: toHex(base + BigInt(8)), offset: '+8', field: 'ob_type', type: 'PyTypeObject *', bytes: 8, kind: 'HEADER', value: '', pointsTo: 'type float' },
              { address: toHex(base + BigInt(16)), offset: '+16', field: 'ob_fval', type: 'double', bytes: 8, kind: 'VALUE', value: v.value, pointsTo: '' },
            ],
          });
          heapCursor += BigInt(32);
        } else if (normType === 'str') {
          const cleanLen = Math.max(0, v.value.replace(/^['"]|['"]$/g, '').length);
          const totalBytes = 48 + cleanLen + 1;
          heap.push({
            address: objAddr,
            type: 'str',
            totalBytes,
            label: `str ${v.value}`,
            fields: [
              { address: toHex(base), offset: '+0', field: 'ob_refcount', type: 'Py_ssize_t', bytes: 8, kind: 'HEADER', value: '', pointsTo: '' },
              { address: toHex(base + BigInt(8)), offset: '+8', field: 'ob_type', type: 'PyTypeObject *', bytes: 8, kind: 'HEADER', value: '', pointsTo: 'type str' },
              { address: toHex(base + BigInt(16)), offset: '+16', field: 'length', type: 'Py_ssize_t', bytes: 8, kind: 'VALUE', value: String(cleanLen), pointsTo: '' },
              { address: toHex(base + BigInt(24)), offset: '+24', field: 'data', type: 'char[]', bytes: cleanLen + 1, kind: 'VALUE', value: v.value, pointsTo: '' },
            ],
          });
          heapCursor += BigInt(Math.ceil(totalBytes / 16) * 16);
        } else if (normType === 'list' || normType === 'tuple') {
          const items = parseCollectionItems(v) ?? [];
          const totalBytes = 40 + items.length * 8;
          const fields: HeapFieldRow[] = [
            { address: toHex(base), offset: '+0', field: 'ob_refcount', type: 'Py_ssize_t', bytes: 8, kind: 'HEADER', value: '', pointsTo: '' },
            { address: toHex(base + BigInt(8)), offset: '+8', field: 'ob_type', type: 'PyTypeObject *', bytes: 8, kind: 'HEADER', value: '', pointsTo: `type ${normType}` },
            { address: toHex(base + BigInt(16)), offset: '+16', field: 'ob_size', type: 'Py_ssize_t', bytes: 8, kind: 'VALUE', value: String(items.length), pointsTo: '' },
          ];
          items.forEach((it, itemIdx) => {
            fields.push({
              address: toHex(base + BigInt(24 + itemIdx * 8)),
              offset: `+${24 + itemIdx * 8}`,
              field: `[${it.key}]`,
              type: 'PyObject *',
              bytes: 8,
              kind: 'VALUE',
              value: it.value,
              pointsTo: `→ ${it.value}`,
            });
          });
          heap.push({
            address: objAddr,
            type: normType,
            totalBytes,
            label: `${normType} (${items.length} items)`,
            fields,
          });
          heapCursor += BigInt(Math.ceil(totalBytes / 16) * 16);
        } else {
          heap.push({
            address: objAddr,
            type: normType,
            totalBytes: 24,
            label: `${normType} ${v.value}`,
            fields: [
              { address: toHex(base), offset: '+0', field: 'ob_refcount', type: 'Py_ssize_t', bytes: 8, kind: 'HEADER', value: '', pointsTo: '' },
              { address: toHex(base + BigInt(8)), offset: '+8', field: 'ob_type', type: 'PyTypeObject *', bytes: 8, kind: 'HEADER', value: '', pointsTo: `type ${normType}` },
              { address: toHex(base + BigInt(16)), offset: '+16', field: 'value', type: normType, bytes: 8, kind: 'VALUE', value: v.value, pointsTo: '' },
            ],
          });
          heapCursor += BigInt(32);
        }
      }

      stack.push({
        address: stackAddr,
        name: v.name,
        type: normType,
        bytes: 8,
        kind: 'PTR',
        storedValue: objAddr,
        pointsTo: `→ ${normType} ${v.value}`,
        changed: Boolean(v.changed),
      });
    });

    return {
      modelNote:
        'CPython model: every name is an 8-byte PyObject*, and each object (including boxed primitives like ints and strings) carries a refcount + type-pointer header. Names and fields all hold addresses; equal small ints, None and booleans are shared (interned), so equal values point at the same object. Addresses are a representative 64-bit layout.',
      stack,
      heap,
    };
  }

  // C / general stack + illustrative heap layout
  let cursor = stackBase;
  const stack: StackRow[] = vars.map((v) => {
    const isPtr = v.type.includes('*') || v.type.toLowerCase().includes('pointer');
    const bytes = sizeForCPrimitive(v.type.toLowerCase());
    const addr = toHex(cursor);
    cursor -= BigInt(Math.max(4, bytes));
    return {
      address: addr,
      name: v.name,
      type: v.type,
      bytes,
      kind: isPtr ? 'PTR' : 'VAL',
      storedValue: v.value,
      pointsTo: isPtr ? `→ ${v.value}` : '',
      changed: Boolean(v.changed),
    };
  });

  const heap: HeapObjectBlock[] = [];
  if (step.memory && step.memory.length > 0) {
    step.memory.forEach((cell, idx) => {
      heap.push({
        address: cell.address || toHex(heapBase + BigInt(idx * 16)),
        type: 'memory',
        totalBytes: 8,
        label: cell.label,
        fields: [
          {
            address: cell.address || toHex(heapBase + BigInt(idx * 16)),
            offset: '+0',
            field: cell.label,
            type: 'cell',
            bytes: 8,
            kind: cell.pointsTo ? 'PTR' : 'VALUE',
            value: cell.value,
            pointsTo: cell.pointsTo ? `→ ${cell.pointsTo}` : '',
          },
        ],
      });
    });
  }

  return {
    modelNote:
      language === 'c'
        ? 'C memory model: local variables are stored directly in the stack frame by value (e.g., int = 4 bytes, double = 8 bytes). Pointers hold 8-byte addresses pointing at another variable or heap block. Addresses are a representative 64-bit illustrative layout.'
        : language === 'cpp'
          ? 'C++ memory model: local stack variables hold direct values (4-byte int, 8-byte double), while pointers and dynamic containers reference heap addresses. Addresses are a representative 64-bit illustrative layout.'
          : language === 'java'
            ? 'JVM memory model: method stack frame slots store primitive values and references to String/array objects. Addresses are a representative 64-bit illustrative layout.'
            : 'Conceptual memory model: stack slots display local variables and references. Addresses are a representative 64-bit illustrative layout (not physical RAM).',
    stack,
    heap,
  };
}
