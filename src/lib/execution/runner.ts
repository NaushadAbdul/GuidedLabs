import { getClientAuthHeaders } from '@/lib/firebase/client-headers';
import { evaluateTestCases } from './evaluator';
import { formatBeginnerError } from './error-helper';
import { formatCodeSenseForTests, type CodeSenseReport } from './codesense';
import { detectInputPrompts } from './input-prompts';
import type { ExecutionResult, ExerciseTestCase, SupportedLanguage } from '@/types/database';

interface WorkerPayload {
  id: string;
  success: boolean;
  needsInput?: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  assertResults?: Record<string, boolean>;
  sqlRows?: { columns: string[]; values: unknown[][] }[];
}

function runInWorker(
  workerPath: string,
  payload: Record<string, unknown>,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<WorkerPayload> {
  return new Promise((resolve) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (signal?.aborted) {
      resolve({
        id,
        success: false,
        stdout: '',
        stderr: 'Execution stopped by user.',
        durationMs: 0,
      });
      return;
    }

    const worker = new Worker(workerPath);
    const started = performance.now();
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      worker.terminate();
      resolve({
        id,
        success: false,
        stdout: '',
        stderr: 'Execution stopped by user.',
        durationMs: Math.round(performance.now() - started),
      });
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      worker.terminate();
      resolve({
        id,
        success: false,
        stdout: '',
        stderr: `Execution timed out after ${Math.round(timeoutMs / 1000)}s (possible infinite loop).`,
        durationMs: timeoutMs,
      });
    }, timeoutMs);

    signal?.addEventListener('abort', onAbort, { once: true });

    worker.onmessage = (event: MessageEvent<WorkerPayload>) => {
      if (settled) return;
      settled = true;
      cleanup();
      worker.terminate();
      resolve(event.data);
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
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
  needsInput?: boolean;
  sqlRows?: { columns: string[]; values: unknown[][] }[];
  passedAll?: boolean;
  friendlyHint?: string;
  codeSense?: CodeSenseReport | null;
}

export async function executeStudentCode(params: {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
  stdinLines?: string[];
  interactive?: boolean;
  testCases?: ExerciseTestCase[];
  assessmentMode?: boolean;
  signal?: AbortSignal;
}): Promise<ExtendedExecutionResult> {
  const {
    language,
    code,
    stdin = '',
    stdinLines,
    interactive = false,
    testCases = [],
    assessmentMode = false,
    signal,
  } = params;

  if (language === 'python') {
    const assertions = testCases
      .filter((tc) => tc.test_type === 'python_assert')
      .map((tc) => ({ id: tc.id, code: tc.expected_output }));

    const useInteractivePyodide =
      interactive && assertions.length === 0 && detectInputPrompts('python', code).length > 0;

    // Use OnlineCompiler.io (python-3.14) for standard Python runs; use Pyodide for live interactive input() or python_assert tests
    if (assertions.length === 0 && !useInteractivePyodide) {
      try {
        const authHeaders = await getClientAuthHeaders();
        const response = await fetch('/api/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          signal,
          body: JSON.stringify({ language: 'python', sourceCode: code, stdin }),
        });

        if (response.status !== 503) {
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

          const rawStderr = json.stderr ?? '';
          const { cleanedStderr, friendlyHint, codeSense: diagCodeSense } = formatBeginnerError(
            'python',
            rawStderr,
            code,
            assessmentMode
          );
          const evaluated = testCases.length
            ? evaluateTestCases({
                testCases,
                sourceCode: code,
                stdout: json.stdout ?? '',
                stderr: cleanedStderr,
              })
            : null;
          const codeSense =
            diagCodeSense ??
            (evaluated && !evaluated.passedAll
              ? formatCodeSenseForTests('python', testCases, json.stdout ?? '', evaluated.results, assessmentMode)
              : null);

          return {
            success: Boolean(json.success),
            stdout: json.stdout ?? '',
            stderr: cleanedStderr,
            friendlyHint,
            codeSense,
            durationMs: json.durationMs ?? 0,
            runner: 'remote-api',
            testResults: evaluated?.results,
            passedAll: evaluated?.passedAll,
          };
        }
      } catch (err) {
        const aborted =
          Boolean(signal?.aborted) || (err instanceof DOMException && err.name === 'AbortError');
        if (aborted) {
          return {
            success: false,
            stdout: '',
            stderr: 'Execution stopped by user.',
            durationMs: 0,
            runner: 'remote-api',
          };
        }
        // Fall through to Pyodide worker on network errors
      }
    }

    // Allow enough time for Pyodide WASM + auto-imported PyPI packages on first load
    const res = await runInWorker(
      '/workers/pyodide-worker.js',
      {
        code,
        stdin,
        stdinLines,
        interactive: useInteractivePyodide,
        assertions,
      },
      45000,
      signal
    );
    const { cleanedStderr, friendlyHint, codeSense: diagCodeSense } = formatBeginnerError(
      'python',
      res.stderr,
      code,
      assessmentMode
    );
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: res.stdout,
          stderr: cleanedStderr,
          assertResults: res.assertResults,
        })
      : null;
    const codeSense =
      diagCodeSense ??
      (evaluated && !evaluated.passedAll
        ? formatCodeSenseForTests('python', testCases, res.stdout, evaluated.results, assessmentMode)
        : null);

    return {
      success: res.success,
      needsInput: Boolean(res.needsInput),
      stdout: res.stdout,
      stderr: cleanedStderr,
      friendlyHint,
      codeSense,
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

    const res = await runInWorker(
      '/workers/js-worker.js',
      { code, stdin, stdinLines, interactive, assertions },
      5000,
      signal
    );
    const { cleanedStderr, friendlyHint, codeSense: diagCodeSense } = formatBeginnerError(
      'javascript',
      res.stderr,
      code,
      assessmentMode
    );
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: res.stdout,
          stderr: cleanedStderr,
          assertResults: res.assertResults,
        })
      : null;
    const codeSense =
      diagCodeSense ??
      (evaluated && !evaluated.passedAll
        ? formatCodeSenseForTests('javascript', testCases, res.stdout, evaluated.results, assessmentMode)
        : null);

    return {
      success: res.success,
      needsInput: Boolean(res.needsInput),
      stdout: res.stdout,
      stderr: cleanedStderr,
      friendlyHint,
      codeSense,
      durationMs: res.durationMs,
      runner: 'js-worker',
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  }

  if (language === 'sql') {
    const res = await runInWorker('/workers/sql-worker.js', { code }, 8000, signal);
    const { cleanedStderr, friendlyHint, codeSense: diagCodeSense } = formatBeginnerError(
      'sql',
      res.stderr,
      code,
      assessmentMode
    );
    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: res.stdout,
          stderr: cleanedStderr,
          sqlRows: res.sqlRows,
        })
      : null;
    const codeSense =
      diagCodeSense ??
      (evaluated && !evaluated.passedAll
        ? formatCodeSenseForTests('sql', testCases, res.stdout, evaluated.results, assessmentMode)
        : null);

    return {
      success: res.success,
      stdout: res.stdout,
      stderr: cleanedStderr,
      friendlyHint,
      codeSense,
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
      signal,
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

    const rawStderr = json.stderr ?? '';
    const { cleanedStderr, friendlyHint, codeSense: diagCodeSense } = formatBeginnerError(
      language,
      rawStderr,
      code,
      assessmentMode
    );

    const evaluated = testCases.length
      ? evaluateTestCases({
          testCases,
          sourceCode: code,
          stdout: json.stdout ?? '',
          stderr: cleanedStderr,
        })
      : null;
    const codeSense =
      diagCodeSense ??
      (evaluated && !evaluated.passedAll
        ? formatCodeSenseForTests(language, testCases, json.stdout ?? '', evaluated.results, assessmentMode)
        : null);

    return {
      success: Boolean(json.success),
      stdout: json.stdout ?? '',
      stderr: cleanedStderr,
      friendlyHint,
      codeSense,
      durationMs: json.durationMs ?? 0,
      runner: 'remote-api',
      testResults: evaluated?.results,
      passedAll: evaluated?.passedAll,
    };
  } catch (err) {
    const aborted =
      Boolean(signal?.aborted) || (err instanceof DOMException && err.name === 'AbortError');
    const errText = aborted
      ? 'Execution stopped by user.'
      : err instanceof Error
        ? err.message
        : 'Network error calling execution service.';
    const { cleanedStderr, friendlyHint, codeSense } = formatBeginnerError(language, errText, code, assessmentMode);
    return {
      success: false,
      stdout: '',
      stderr: cleanedStderr,
      friendlyHint,
      codeSense,
      durationMs: 0,
      runner: aborted ? 'remote-api' : 'unavailable',
    };
  }
}
