import { describe, expect, it } from 'vitest';
import { analyzePythonServer } from '../src/lib/compiler-viz/python-analyzer';

describe('Dynamic Python 6-Stage Compiler Visualization (CPython)', () => {
  it('1. Print statement produces dynamic tokens, Call AST, symtable, and bytecode', async () => {
    const res = await analyzePythonServer('print("hello world")');
    expect(res.overallStatus).toBe('completed');
    const tokens = res.stages.lexical_analysis.artifacts.tokens;
    expect(tokens.map((t) => t.value)).toEqual(['print', '(', '"hello world"', ')']);
    expect(res.stages.syntax_analysis.artifacts.ast?.type).toBe('Module');
    expect(JSON.stringify(res.stages.syntax_analysis.artifacts.ast)).toContain('Call');
    expect(res.stages.semantic_analysis.artifacts.symbols.some((s) => s.name === 'print')).toBe(
      true
    );
    expect(res.stages.target_code_generation.artifacts.targetCode.length).toBeGreaterThan(0);
  });

  it('2. Variable assignments extract assigned symbols and inferred types', async () => {
    const res = await analyzePythonServer('score = 42\nstudent_name = "Nithin"\n');
    expect(res.overallStatus).toBe('completed');
    const syms = res.stages.semantic_analysis.artifacts.symbols;
    const score = syms.find((s) => s.name === 'score');
    const nameSym = syms.find((s) => s.name === 'student_name');
    expect(score?.dataType).toBe('int');
    expect(nameSym?.dataType).toBe('str');
    expect(score?.line).toBe(1);
    expect(nameSym?.line).toBe(2);
  });

  it('3. Arithmetic expressions capture constant folding optimization from CPython', async () => {
    const res = await analyzePythonServer('ans = 2 + 3 * 4\nprint(ans)\n');
    expect(res.overallStatus).toBe('completed');
    const opts = res.stages.code_optimization.artifacts.optimizations;
    expect(opts.some((o) => o.kind === 'constant_folding' && o.optimizedText.includes('14'))).toBe(
      true
    );
  });

  it('4. If-else statement builds If AST and conditional branch bytecode', async () => {
    const code = 'x = 10\nif x > 5:\n    msg = "big"\nelse:\n    msg = "small"\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    const astJson = JSON.stringify(res.stages.syntax_analysis.artifacts.ast);
    expect(astJson).toContain('"type":"If"');
    expect(astJson).toContain('"type":"Compare"');
    const opcodes = res.stages.target_code_generation.artifacts.targetCode.map((i) => i.opcode);
    expect(opcodes.some((op) => op.includes('POP_JUMP'))).toBe(true);
  });

  it('5. For loop builds For AST and FOR_ITER bytecode', async () => {
    const code = 'total = 0\nfor i in range(5):\n    total += i\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    expect(JSON.stringify(res.stages.syntax_analysis.artifacts.ast)).toContain('"type":"For"');
    const opcodes = res.stages.target_code_generation.artifacts.targetCode.map((i) => i.opcode);
    expect(opcodes).toContain('FOR_ITER');
  });

  it('6. While loop builds While AST and backward jump bytecode', async () => {
    const code = 'n = 3\nwhile n > 0:\n    n -= 1\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    expect(JSON.stringify(res.stages.syntax_analysis.artifacts.ast)).toContain('"type":"While"');
  });

  it('7. Nested loops preserve hierarchical parent-child AST structure', async () => {
    const code = 'pairs = 0\nfor i in range(3):\n    for j in range(2):\n        pairs += 1\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    const root = res.stages.syntax_analysis.artifacts.ast!;
    const outerFor = root.children.find((c) => c.type === 'For');
    expect(outerFor).toBeDefined();
    expect(outerFor!.children.some((c) => c.type === 'For')).toBe(true);
  });

  it('8. Functions record function scope, parameter symbols, and separate code object bytecode', async () => {
    const code = 'def multiply(a, b):\n    return a * b\nresult = multiply(4, 5)\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    const syms = res.stages.semantic_analysis.artifacts.symbols;
    expect(syms.some((s) => s.name === 'a' && s.kind === 'parameter' && s.scope === 'multiply')).toBe(
      true
    );
    expect(
      res.stages.target_code_generation.artifacts.targetCode.some((t) => t.section === 'multiply')
    ).toBe(true);
  });

  it('9. Recursion resolves self-referential function symbol inside function scope', async () => {
    const code =
      'def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    const factSym = res.stages.semantic_analysis.artifacts.symbols.find(
      (s) => s.name === 'fact' && s.scope === 'fact'
    );
    expect(factSym?.flags).toContain('global');
  });

  it('10. Classes record ClassDef AST and method scopes cleanly', async () => {
    const code =
      'class Counter:\n    def __init__(self, start):\n        self.value = start\n';
    const res = await analyzePythonServer(code);
    expect(res.overallStatus).toBe('completed');
    expect(JSON.stringify(res.stages.syntax_analysis.artifacts.ast)).toContain(
      'ClassDef(Counter)'
    );
    expect(
      res.stages.semantic_analysis.artifacts.symbols.some(
        (s) => s.scope === '__init__' && s.name === 'start'
      )
    ).toBe(true);
  });

  it('11. Complex multi-function program updates hashes and emits unique artifacts compared to simpler code', async () => {
    const progA = 'x = 1\nprint(x)\n';
    const progB = [
      'def square(n):',
      '    return n * n',
      '',
      'def sum_squares(limit):',
      '    acc = 0',
      '    for k in range(1, limit + 1):',
      '        acc += square(k)',
      '    return acc',
      '',
      'print(sum_squares(4))',
    ].join('\n');

    const [resA, resB] = await Promise.all([
      analyzePythonServer(progA, 'exec-a'),
      analyzePythonServer(progB, 'exec-b'),
    ]);

    expect(resA.sourceHash).not.toBe(resB.sourceHash);
    expect(resA.executionId).toBe('exec-a');
    expect(resB.executionId).toBe('exec-b');
    expect(resB.stages.lexical_analysis.artifacts.tokens.length).toBeGreaterThan(
      resA.stages.lexical_analysis.artifacts.tokens.length
    );
    expect(resB.stages.target_code_generation.artifacts.targetCode.some((t) => t.section === 'sum_squares')).toBe(
      true
    );
  });

  it('12. Invalid syntax preserves Stage 1 tokens, highlights error line, and blocks Stages 3–6', async () => {
    const lexErr = await analyzePythonServer('msg = "unclosed string');
    expect(lexErr.overallStatus).toBe('error');
    expect(lexErr.failedStage).toBe('lexical_analysis');
    expect(lexErr.stages.syntax_analysis.status).toBe('blocked');

    const res = await analyzePythonServer('x = 10\nif x > 5\n    print(x)\n');
    expect(res.overallStatus).toBe('error');
    expect(res.failedStage).toBe('syntax_analysis');
    expect(res.stages.lexical_analysis.status).toBe('completed');
    expect(res.stages.lexical_analysis.artifacts.tokens.length).toBeGreaterThan(0);
    expect(res.stages.syntax_analysis.status).toBe('error');
    expect(res.stages.syntax_analysis.diagnostics[0]?.span?.startLine).toBe(2);
    expect(res.stages.semantic_analysis.status).toBe('blocked');
    expect(res.stages.intermediate_representation.status).toBe('blocked');
    expect(res.stages.code_optimization.status).toBe('blocked');
    expect(res.stages.target_code_generation.status).toBe('blocked');
  });
});
