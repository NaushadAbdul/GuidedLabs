import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { buildCompilerPipelineResult, type RawPipelineInput } from './pipeline-builder';
import { PYTHON_INSPECTOR_SCRIPT } from './python-inspector-script';
import type { CompilerPipelineResult } from './types';

function runPythonBinary(
  cmd: string,
  sourceCode: string,
  timeoutMs = 5000
): Promise<Omit<RawPipelineInput, 'executionId' | 'language' | 'sourceCode'>> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, ['-I', '-c', PYTHON_INSPECTOR_SCRIPT], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error('Python static analysis timed out after 5s.'));
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
      if (stdout.length > 2_000_000) {
        settled = true;
        clearTimeout(timer);
        child.kill();
        reject(new Error('Python analysis output exceeded 2 MB limit.'));
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0 && !stdout.trim()) {
        reject(new Error(stderr.trim() || `Python exited with code ${code}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout);
        resolve(parsed);
      } catch (err) {
        reject(
          new Error(
            `Failed to parse Python analyzer output: ${err instanceof Error ? err.message : String(err)}`
          )
        );
      }
    });

    child.stdin.write(JSON.stringify({ source: sourceCode }));
    child.stdin.end();
  });
}

export async function analyzePythonServer(
  sourceCode: string,
  executionId?: string
): Promise<CompilerPipelineResult> {
  const id = executionId || `exec_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const candidates = process.platform === 'win32' ? ['python', 'python3', 'py'] : ['python3', 'python'];

  let raw: Omit<RawPipelineInput, 'executionId' | 'language' | 'sourceCode'> | null = null;
  let lastError: unknown = null;

  for (const bin of candidates) {
    try {
      raw = await runPythonBinary(bin, sourceCode, 5000);
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!raw) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Python interpreter is unavailable on server.');
  }

  return buildCompilerPipelineResult({
    executionId: id,
    language: 'python',
    sourceCode,
    ...raw,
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
  });
}
