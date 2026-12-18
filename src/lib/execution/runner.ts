import { getClientAuthHeaders } from '@/lib/firebase/client-headers';
import { evaluateTestCases } from './evaluator';
import type { ExecutionResult, ExerciseTestCase, SupportedLanguage } from '@/types/database';

interface WorkerPayload {
  id: string;
  success: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  assertResults?: Record<string, boolean>;
  sqlRows?: { columns: string[]; values: unknown[][] }[];
}

function runInWorker(
  workerPath: string,
  payload: Record<string, unknown>,
  timeoutMs: number
): Promise<WorkerPayload> {
  return new Promise((resolve) => {
    const worker = new Worker(workerPath);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const timer = setTimeout(() => {
      worker.terminate();
      resolve({
        id,
        success: false,
        stdout: '',
        stderr: `Execution timed out after ${Math.round(timeoutMs / 1000)}s (possible infinite loop).`,
        durationMs: timeoutMs,
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<WorkerPayload>) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(event.data);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      resolve({
        id,
        success: false,
        stdout: '',
        stderr: err.message || 'Worker execution failed.',
        durationMs: 0,
      });
    };

    worker.postMessage({ ...payload, id });
  });
}

export interface ExtendedExecutionResult extends ExecutionResult {
  sqlRows?: { columns: string[]; values: unknown[][] }[];
  passedAll?: boolean;
}

export async function executeStudentCode(params: {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
  testCases?: ExerciseTestCase[];
}): Promise<ExtendedExecutionResult> {
  const { language, code, stdin = '', testCases = [] } = params;

  if (language === 'python') {
    const assertions = testCases
      .filter((tc) => tc.test_type === 'python_assert')
      .map((tc) => ({ id: tc.id, code: tc.expected_output }));

    // Pyodide first boot downloads WASM from CDN; allow 25s first time, 8s execution
    const res = await runInWorker('/workers/pyodide-worker.js', { code, stdin, assertions }, 25000);
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: res.stdout,
          stderr: res.stderr,
          assertResults: res.assertResults,
        })
      : null;

    return {
      success: res.success,
      stdout: res.stdout,
      stderr: res.stderr,
      durationMs: res.durationMs,
      runner: 'pyodide-worker',
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  }

  if (language === 'javascript') {
    const assertions = testCases
      .filter((tc) => tc.test_type === 'js_assert')
      .map((tc) => ({ id: tc.id, code: tc.expected_output }));

    const res = await runInWorker('/workers/js-worker.js', { code, assertions }, 5000);
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: res.stdout,
          stderr: res.stderr,
          assertResults: res.assertResults,
        })
      : null;

    return {
      success: res.success,
      stdout: res.stdout,
      stderr: res.stderr,
      durationMs: res.durationMs,
      runner: 'js-worker',
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  }

  if (language === 'sql') {
    const res = await runInWorker('/workers/sql-worker.js', { code }, 8000);
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: res.stdout,
          stderr: res.stderr,
          sqlRows: res.sqlRows,
        })
      : null;

    return {
      success: res.success,
      stdout: res.stdout,
      stderr: res.stderr,
      durationMs: res.durationMs,
      runner: 'sql-wasm-worker',
      sqlRows: res.sqlRows,
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  }

  if (language === 'html' || language === 'css') {
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: '',
          stderr: '',
        })
      : null;

    return {
      success: true,
      stdout: 'Rendered inside isolated HTML/CSS sandbox iframe.',
      stderr: '',
      durationMs: 5,
      runner: 'html-sandbox',
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  }

  // C, C++, Java -> Server-side remote runner adapter (/api/execute)
  try {
    const authHeaders = await getClientAuthHeaders();
    const response = await fetch('/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ language, sourceCode: code, stdin }),
    });
    const json = await response.json();
    if (!response.ok) {
      return {
        success: false,
        stdout: '',
        stderr: json.error || 'Remote execution service unavailable.',
        durationMs: 0,
        runner: json.runner || 'unavailable',
      };
    }

    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: json.stdout ?? '',
          stderr: json.stderr ?? '',
        })
      : null;

    return {
      success: Boolean(json.success),
      stdout: json.stdout ?? '',
      stderr: json.stderr ?? '',
      durationMs: json.durationMs ?? 0,
      runner: 'remote-api',
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  } catch (err) {
    return {
      success: false,
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Network error calling execution service.',
      durationMs: 0,
      runner: 'unavailable',
    };
  }
}
