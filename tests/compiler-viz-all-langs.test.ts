import { describe, expect, it } from 'vitest';
import { POST as compilerVisualizePost } from '../src/app/api/compiler-visualize/route';
import { analyzeJavaScriptSource } from '../src/lib/compiler-viz/javascript-analyzer';
import { analyzeNativeCompiledSource } from '../src/lib/compiler-viz/native-compiled-analyzer';
import { analyzePythonServerFallback } from '../src/lib/compiler-viz/python-fallback-analyzer';

describe('Dynamic Multi-Language 6-Stage Compiler Visualization', () => {
  it('JavaScript: tokenizes, parses Acorn AST, builds scopes, folds constants, and catches syntax/semantic errors', () => {
    const ok = analyzeJavaScriptSource(
      'const base = 2 + 3 * 4;\nfunction greet(name) { return name; }\ngreet("Asist");\n',
      'js-exec-1'
    );
    expect(ok.overallStatus).toBe('completed');
    expect(ok.stages.lexical_analysis.artifacts.tokens.some((t) => t.value === 'greet')).toBe(true);
    expect(JSON.stringify(ok.stages.syntax_analysis.artifacts.ast)).toContain(
      'FunctionDeclaration(greet)'
    );
    expect(ok.stages.semantic_analysis.artifacts.symbols.some((s) => s.name === 'base')).toBe(true);
    expect(
      ok.stages.code_optimization.artifacts.optimizations.some(
        (o) => o.kind === 'constant_folding' && o.optimizedText === '14'
      )
    ).toBe(true);
    expect(ok.stages.intermediate_representation.provenance).toBe('educational-abstraction');

    const semErr = analyzeJavaScriptSource('const x = 1;\nx = 2;\n', 'js-exec-sem');
    expect(semErr.overallStatus).toBe('error');
    expect(semErr.failedStage).toBe('semantic_analysis');
    expect(semErr.stages.syntax_analysis.status).toBe('completed');
    expect(semErr.stages.intermediate_representation.status).toBe('blocked');

    const synErr = analyzeJavaScriptSource('function bad( { return 1; }', 'js-exec-syn');
    expect(synErr.overallStatus).toBe('error');
    expect(synErr.failedStage).toBe('syntax_analysis');
  });

  it('C: analyzes valid program, loops, functions, and catches syntax/semantic errors cleanly', async () => {
    const cCode = [
      '#include <stdio.h>',
      'int square(int n) { return n * n; }',
      'int main() {',
      '  int sum = 0;',
      '  for (int i = 1; i <= 5; i++) { sum += square(i); }',
      '  printf("%d\\n", sum);',
      '  return 0;',
      '}',
    ].join('\n');
    const res = await analyzeNativeCompiledSource('c', cCode, 'c-exec-1');
    expect(res.overallStatus).toBe('completed');
    expect(res.stages.lexical_analysis.artifacts.tokens.some((t) => t.value === 'square')).toBe(
      true
    );
    expect(JSON.stringify(res.stages.syntax_analysis.artifacts.ast)).toContain('ForStmt');
    expect(res.stages.semantic_analysis.artifacts.symbols.some((s) => s.name === 'square')).toBe(
      true
    );
    expect(res.stages.target_code_generation.artifacts.targetCode.length).toBeGreaterThan(0);

    const broken = await analyzeNativeCompiledSource(
      'c',
      'int main() {\n  int x = "hello";\n  return 0\n}\n',
      'c-exec-err'
    );
    expect(broken.overallStatus).toBe('error');
    expect(broken.failedStage).not.toBeNull();
  });

  it('C++: parses classes/loops/functions and tracks unique hashes', async () => {
    const cppA = 'int add(int a, int b) { return a + b; }\nint main() { return add(2, 3); }\n';
    const cppB =
      'class Box { public: int size; };\nint main() { Box b; b.size = 4 + 5; return b.size; }\n';
    const [resA, resB] = await Promise.all([
      analyzeNativeCompiledSource('cpp', cppA, 'cpp-a'),
      analyzeNativeCompiledSource('cpp', cppB, 'cpp-b'),
    ]);
    expect(resA.overallStatus).toBe('completed');
    expect(resB.overallStatus).toBe('completed');
    expect(resA.sourceHash).not.toBe(resB.sourceHash);
    expect(JSON.stringify(resB.stages.syntax_analysis.artifacts.ast)).toContain('ClassDecl');
  });

  it('Java: parses class/method/loops and captures real javac/javap or labeled educational artifacts', async () => {
    const javaCode = [
      'public class Main {',
      '  static int doubleVal(int n) { return n * 2; }',
      '  public static void main(String[] args) {',
      '    int total = 0;',
      '    for (int i = 0; i < 4; i++) { total += doubleVal(i); }',
      '    System.out.println(total);',
      '  }',
      '}',
    ].join('\n');
    const res = await analyzeNativeCompiledSource('java', javaCode, 'java-exec-1');
    expect(res.overallStatus).toBe('completed');
    expect(JSON.stringify(res.stages.syntax_analysis.artifacts.ast)).toContain('ClassDecl');
    expect(res.stages.semantic_analysis.artifacts.symbols.some((s) => s.name === 'doubleVal')).toBe(
      true
    );
    expect(res.stages.target_code_generation.artifacts.targetCode.length).toBeGreaterThan(0);

    const invalidJava = await analyzeNativeCompiledSource(
      'java',
      'public class Main {\n  public static void main(String[] args) {\n    int x = \n  }\n}\n',
      'java-exec-err'
    );
    expect(invalidJava.overallStatus).toBe('error');
  });

  it('POST /api/compiler-visualize serves dynamic results and rejects oversized payloads cleanly', async () => {
    const okReq = new Request('https://example.com/api/compiler-visualize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        language: 'python',
        sourceCode: 'x = 10 + 20\nprint(x)\n',
        executionId: 'api-test-1',
      }),
    });
    const okRes = await compilerVisualizePost(okReq);
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.executionId).toBe('api-test-1');
    expect(okJson.overallStatus).toBe('completed');
    expect(okJson.events).toHaveLength(6);

    const bigReq = new Request('https://example.com/api/compiler-visualize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        language: 'javascript',
        sourceCode: 'x'.repeat(26_000),
      }),
    });
    const bigRes = await compilerVisualizePost(bigReq);
    expect(bigRes.status).toBe(400);
  });

  it('Python serverless fallback handles valid loops and syntax errors without throwing 500', () => {
    const ok = analyzePythonServerFallback('for i in range(1,10):\n    print(i)\n', 'py-fb-1');
    expect(ok.overallStatus).toBe('completed');
    expect(ok.stages.lexical_analysis.artifacts.tokens.length).toBeGreaterThan(0);
    expect(JSON.stringify(ok.stages.syntax_analysis.artifacts.ast)).toContain('For');
    expect(ok.stages.semantic_analysis.artifacts.symbols.some((s) => s.name === 'i')).toBe(true);

    const err = analyzePythonServerFallback('for i in range(1,10)\n    print(i)\n', 'py-fb-2');
    expect(err.overallStatus).toBe('error');
    expect(err.failedStage).toBe('syntax_analysis');
  });
});
