import { traceCLikeProgram } from '@/lib/visualizer/clikeTracer';
import type { ExecutionStep } from '@/lib/visualizer/types';
import type { SupportedLanguage } from '@/types/database';

export interface TraceResponse {
  ok: boolean;
  needsInput?: boolean;
  inputPrompt?: string;
  steps: ExecutionStep[];
  stdout: string;
  stderr: string;
  errorKind?: 'syntax' | 'runtime' | 'unsupported';
  truncated?: boolean;
  notice?: string;
  runner: string;
  durationMs: number;
}

let sharedTraceWorker: Worker | null = null;
let traceSeq = 0;

function getPyodideTraceWorker(): Worker {
  if (!sharedTraceWorker) {
    sharedTraceWorker = new Worker('/workers/pyodide-worker.js');
  }
  return sharedTraceWorker;
}

/**
 * Generates an execution trace from the exact live editor code.
 * - Python: Real `sys.settrace` inside isolated Pyodide WebAssembly Worker.
 * - C: Deterministic C trace interpreter for core constructs with honest limitation reporting.
 * - Other languages: Clearly informs the user without fabricating execution states.
 */
export async function traceStudentCode({
  language,
  code,
  stdin = '',
  stdinLines,
}: {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
  stdinLines?: string[];
}): Promise<TraceResponse> {
  const started = performance.now();

  if (!code.trim()) {
    return {
      ok: false,
      steps: [],
      stdout: '',
      stderr: 'Your editor is empty. Write a program first, then click Visualizer.',
      errorKind: 'syntax',
      runner: 'Validator',
      durationMs: 0,
    };
  }

  if (language === 'python') {
    return new Promise<TraceResponse>((resolve) => {
      const worker = getPyodideTraceWorker();
      const id = ++traceSeq;
      const timer = window.setTimeout(() => {
        try {
          worker.terminate();
        } catch {}
        sharedTraceWorker = null;
        resolve({
          ok: false,
          steps: [],
          stdout: '',
          stderr: 'Trace timed out (25s limit). Check for infinite loops or very large iterations.',
          errorKind: 'runtime',
          runner: 'Pyodide sys.settrace',
          durationMs: Math.round(performance.now() - started),
        });
      }, 25000);

      const handleMessage = (event: MessageEvent) => {
        if (event.data?.id !== id) return;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        resolve({
          ok: Boolean(event.data.success),
          needsInput: Boolean(event.data.needsInput),
          inputPrompt: event.data.inputPrompt ? String(event.data.inputPrompt) : undefined,
          steps: (event.data.steps as ExecutionStep[]) ?? [],
          stdout: String(event.data.stdout ?? ''),
          stderr: String(event.data.stderr ?? ''),
          errorKind: event.data.errorKind ?? undefined,
          truncated: Boolean(event.data.truncated),
          notice: event.data.truncated
            ? 'Trace capped at 120 steps to keep the browser responsive.'
            : undefined,
          runner: 'Pyodide sys.settrace',
          durationMs: Number(event.data.durationMs ?? Math.round(performance.now() - started)),
        });
      };

      worker.addEventListener('message', handleMessage);
      worker.postMessage({ id, mode: 'trace', code, stdin, stdinLines });
    });
  }

  if (language === 'c' || language === 'cpp' || language === 'java') {
    const res = traceCLikeProgram(language, code, { stdin, stdinLines });
    const runnerLabel =
      language === 'cpp'
        ? 'C++ Trace Engine'
        : language === 'java'
          ? 'Java Trace Engine'
          : 'C Trace Engine';
    return {
      ok: !res.stderr,
      needsInput: Boolean(res.needsInput),
      inputPrompt: res.inputPrompt,
      steps: res.steps,
      stdout: res.stdout,
      stderr: res.stderr,
      errorKind: res.errorKind,
      truncated: Boolean(res.truncated),
      notice: res.notice,
      runner: runnerLabel,
      durationMs: Math.round(performance.now() - started),
    };
  }

  if (language === 'javascript') {
    return new Promise<TraceResponse>((resolve) => {
      const worker = new Worker('/workers/js-worker.js');
      const id = ++traceSeq;
      const timer = window.setTimeout(() => {
        try {
          worker.terminate();
        } catch {}
        resolve({
          ok: false,
          steps: [],
          stdout: '',
          stderr: 'JavaScript trace timed out (5s limit). Check for infinite loops.',
          errorKind: 'runtime',
          runner: 'JS Trace Worker',
          durationMs: Math.round(performance.now() - started),
        });
      }, 5000);

      const handleMessage = (event: MessageEvent) => {
        if (event.data?.id !== id) return;
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.terminate();
        resolve({
          ok: Boolean(event.data.success),
          needsInput: Boolean(event.data.needsInput),
          inputPrompt: event.data.inputPrompt ? String(event.data.inputPrompt) : undefined,
          steps: (event.data.steps as ExecutionStep[]) ?? [],
          stdout: String(event.data.stdout ?? ''),
          stderr: String(event.data.stderr ?? ''),
          errorKind: event.data.success ? undefined : 'runtime',
          runner: 'JS Trace Worker',
          durationMs: Number(event.data.durationMs ?? Math.round(performance.now() - started)),
        });
      };

      worker.addEventListener('message', handleMessage);
      worker.postMessage({ id, mode: 'trace', code, stdin, stdinLines });
    });
  }

  return {
    ok: false,
    steps: [],
    stdout: '',
    stderr: `Step-by-step execution tracing is currently supported for Python 3, JavaScript, and C (core subset). Use Run Code or Flowchart for ${language.toUpperCase()}.`,
    errorKind: 'unsupported',
    runner: 'Unsupported',
    durationMs: 0,
  };
}
