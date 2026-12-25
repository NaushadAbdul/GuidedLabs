import { buildCompilerPipelineResult, type RawPipelineInput } from './pipeline-builder';
import { PYTHON_INSPECTOR_SCRIPT } from './python-inspector-script';
import {
  computeSourceHash,
  isCompilableLanguage,
  type CompilerLanguage,
  type CompilerPipelineResult,
} from './types';

const clientCache = new Map<string, CompilerPipelineResult>();
let workerInstance: Worker | null = null;
let workerJobCounter = 0;

function getPyCompilerWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    workerInstance = new Worker('/workers/py-compiler-worker.js');
  }
  return workerInstance;
}

function runPythonInBrowserWorker(
  code: string,
  executionId: string,
  timeoutMs = 30_000
): Promise<CompilerPipelineResult> {
  return new Promise((resolve, reject) => {
    const worker = getPyCompilerWorker();
    if (!worker) {
      reject(new Error('Web Worker unavailable'));
      return;
    }

    const jobId = `pycv-${++workerJobCounter}`;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
      workerInstance = null;
      reject(new Error('Python compiler worker timed out.'));
    }, timeoutMs);

    const cleanup = () => {
      window.clearTimeout(timer);
      worker.removeEventListener('message', onMsg);
      worker.removeEventListener('error', onErr);
    };

    const onMsg = (event: MessageEvent<{
      id: string;
      ok: boolean;
      raw?: Omit<RawPipelineInput, 'executionId' | 'language' | 'sourceCode'>;
      error?: string;
    }>) => {
      if (event.data?.id !== jobId || settled) return;
      settled = true;
      cleanup();
      if (!event.data.ok || !event.data.raw) {
        reject(new Error(event.data.error || 'Python analysis failed in worker.'));
        return;
      }
      resolve(
        buildCompilerPipelineResult({
          executionId,
          language: 'python',
          sourceCode: code,
          ...event.data.raw,
          stageProvenance: {
            lexical_analysis: 'native-compiler',
            syntax_analysis: 'native-compiler',
            semantic_analysis: 'native-compiler',
            intermediate_representation: 'native-compiler',
            code_optimization: 'native-compiler',
            target_code_generation: 'native-compiler',
          },
          stageExplanations: {
            intermediate_representation:
              'CPython compiles the AST directly into stack-based VM bytecode (dis.get_instructions) rather than a separate SSA IR.',
            target_code_generation:
              'Disassembled CPython VM bytecode instructions with source line/column position tables (executed by the CPython VM, not native x86 machine code).',
          },
        })
      );
    };

    const onErr = (err: ErrorEvent) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(err.message || 'Python compiler worker error.'));
    };

    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', onErr);
    worker.postMessage({
      id: jobId,
      code,
      inspectorScript: PYTHON_INSPECTOR_SCRIPT,
    });
  });
}

export async function runCompilerVisualization(params: {
  language: string;
  sourceCode: string;
  executionId?: string;
  signal?: AbortSignal;
}): Promise<CompilerPipelineResult> {
  const { language, sourceCode, signal } = params;
  if (!isCompilableLanguage(language)) {
    throw new Error(
      `Six-stage compiler visualization supports Python, C, C++, Java, and JavaScript (not ${language.toUpperCase()}).`
    );
  }

  const executionId =
    params.executionId ||
    `exec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const sourceHash = computeSourceHash(language, sourceCode);
  const cacheKey = `${language}:${sourceHash}`;
  const cached = clientCache.get(cacheKey);
  if (cached) {
    return {
      ...cached,
      executionId,
      events: cached.events.map((e) => ({ ...e, executionId })),
    };
  }

  if (language === 'python') {
    try {
      const workerResult = await runPythonInBrowserWorker(sourceCode, executionId);
      if (clientCache.size > 40) {
        const firstKey = clientCache.keys().next().value;
        if (firstKey) clientCache.delete(firstKey);
      }
      clientCache.set(`${language}:${workerResult.sourceHash}`, workerResult);
      return workerResult;
    } catch {
      // Fallback to server-side CPython analyzer if browser Pyodide CDN is unreachable
    }
  }

  const res = await fetch('/api/compiler-visualize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: language as CompilerLanguage,
      sourceCode,
      executionId,
    }),
    signal,
  });

  const data = (await res.json().catch(() => null)) as
    | (CompilerPipelineResult & { error?: string })
    | null;

  if (!res.ok || !data || !data.stages) {
    throw new Error(data?.error || `Compiler analysis failed (HTTP ${res.status}).`);
  }

  if (clientCache.size > 40) {
    const firstKey = clientCache.keys().next().value;
    if (firstKey) clientCache.delete(firstKey);
  }
  clientCache.set(`${language}:${data.sourceHash}`, data);
  return data;
}
