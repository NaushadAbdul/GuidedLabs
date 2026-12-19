import { traceCProgram } from '@/lib/visualizer/cTracer';
import type { ExecutionStep } from '@/lib/visualizer/types';
import type { SupportedLanguage } from '@/types/database';

export interface TraceResponse {
  ok: boolean;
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
}: {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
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
      worker.postMessage({ id, mode: 'trace', code, stdin });
    });
  }

  if (language === 'c') {
    const res = traceCProgram(code);
    return {
      ok: !res.stderr,
      steps: res.steps,
      stdout: res.stdout,
      stderr: res.stderr,
      errorKind: res.errorKind,
      notice: res.notice,
      runner: 'C Trace Engine',
      durationMs: Math.round(performance.now() - started),
    };
  }

  return {
    ok: false,
    steps: [],
    stdout: '',
    stderr: `Step-by-step execution tracing is currently supported for Python 3 (real sys.settrace) and C (core subset). Use Run Code or Flowchart for ${language.toUpperCase()}.`,
    errorKind: 'unsupported',
    runner: 'Unsupported',
    durationMs: 0,
  };
}
