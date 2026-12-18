import type { ExerciseTestCase } from '@/types/database';

export interface EvaluatedTestResult {
  label: string;
  passed: boolean;
  expected?: string;
  actual?: string;
}

export function evaluateTestCases(params: {
  testCases: ExerciseTestCase[];
  sourceCode: string;
  stdout: string;
  stderr: string;
  assertResults?: Record<string, boolean>;
  sqlRows?: { columns: string[]; values: unknown[][] }[];
}): { passedAll: boolean; results: EvaluatedTestResult[] } {
  const normalizedStdout = params.stdout.replace(/\r\n/g, '\n').trim();
  const hasError = Boolean(params.stderr.trim());

  const results: EvaluatedTestResult[] = params.testCases.map((tc) => {
    if (hasError && tc.test_type !== 'html_contains') {
      return {
        label: tc.label,
        passed: false,
        expected: tc.expected_output,
        actual: `Runtime/Syntax error: ${params.stderr.slice(0, 140)}`,
      };
    }

    switch (tc.test_type) {
      case 'stdout_exact': {
        const expected = tc.expected_output.replace(/\r\n/g, '\n').trim();
        return {
          label: tc.label,
          passed: normalizedStdout === expected,
          expected,
          actual: normalizedStdout || '(empty output)',
        };
      }
      case 'stdout_contains': {
        return {
          label: tc.label,
          passed: normalizedStdout.includes(tc.expected_output.trim()),
          expected: `Contains "${tc.expected_output}"`,
          actual: normalizedStdout || '(empty output)',
        };
      }
      case 'code_pattern': {
        const tokens = tc.expected_output.split('|');
        const passed = tokens.every((tok) => params.sourceCode.includes(tok));
        return {
          label: tc.label,
          passed,
          expected: `Code includes ${tokens.join(', ')}`,
          actual: passed ? 'Matched' : 'Missing expected construct',
        };
      }
      case 'html_contains': {
        const normalizedHtml = params.sourceCode.toLowerCase().replace(/\s+/g, ' ');
        const tokens = tc.expected_output.toLowerCase().split('|');
        const passed = tokens.every((tok) => normalizedHtml.includes(tok.trim()));
        return {
          label: tc.label,
          passed,
          expected: `HTML/CSS includes ${tokens.join(', ')}`,
          actual: passed ? 'Present in markup' : 'Missing required tag or CSS rule',
        };
      }
      case 'sql_row_count': {
        const expectedCount = Number(tc.expected_output);
        const lastResult = params.sqlRows?.[params.sqlRows.length - 1];
        const actualCount = lastResult ? lastResult.values.length : 0;
        return {
          label: tc.label,
          passed: Boolean(lastResult) && actualCount === expectedCount,
          expected: `${expectedCount} row(s)`,
          actual: `${actualCount} row(s)`,
        };
      }
      case 'sql_contains': {
        const serialized = JSON.stringify(params.sqlRows ?? []);
        const passed = serialized.includes(tc.expected_output);
        return {
          label: tc.label,
          passed,
          expected: `Result contains "${tc.expected_output}"`,
          actual: passed ? 'Found in query result' : 'Not found in query result',
        };
      }
      case 'python_assert':
      case 'js_assert': {
        const passed = Boolean(params.assertResults?.[tc.id]);
        return {
          label: tc.label,
          passed,
          expected: 'Assertion passes',
          actual: passed ? 'Passed' : 'Assertion failed',
        };
      }
      default:
        return {
          label: tc.label,
          passed: false,
          expected: tc.expected_output,
          actual: 'Unsupported test type',
        };
    }
  });

  const passedAll = results.length > 0 && results.every((r) => r.passed);
  return { passedAll, results };
}
