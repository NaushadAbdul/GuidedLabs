'use client';

import { useCallback, useRef, useState } from 'react';
import { detectInputPrompts } from '@/lib/execution/input-prompts';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import type { ExerciseTestCase, SupportedLanguage } from '@/types/database';

function extractStaticPromptsForCompiled(
  language: SupportedLanguage,
  code: string,
  count: number
): string[] {
  const results: string[] = [];
  if (language === 'c' || language === 'cpp' || language === 'java') {
    // Match printf("..."), cout << "...", System.out.print("...") appearing before input calls
    const regex =
      /(?:printf\s*\(\s*"([^"\\]*(?:\\.[^"\\]*)*)"|cout\s*<<\s*"([^"\\]*(?:\\.[^"\\]*)*)"|System\.out\.print(?:ln)?\s*\(\s*"([^"\\]*(?:\\.[^"\\]*)*)")/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(code)) !== null) {
      const raw = m[1] ?? m[2] ?? m[3] ?? '';
      const unescaped = raw.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
      if (unescaped) results.push(unescaped);
    }
  }
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(results[i] || (count === 1 ? 'Enter input: ' : `Input #${i + 1}: `));
  }
  return out;
}

export function useInteractiveRun({
  language,
  code,
  testCases = [],
  onFinish,
}: {
  language: SupportedLanguage;
  code: string;
  testCases?: ExerciseTestCase[];
  onFinish?: (res: ExtendedExecutionResult) => void;
}) {
  const [running, setRunning] = useState(false);
  const [waitingForInput, setWaitingForInput] = useState(false);
  const [liveOutput, setLiveOutput] = useState('');
  const [result, setResult] = useState<ExtendedExecutionResult | null>(null);
  const [stdinLines, setStdinLines] = useState<string[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const stdinLinesRef = useRef<string[]>([]);
  const compiledPromptsRef = useRef<string[] | null>(null);

  const logLocalExecution = useCallback(
    (exec: ExtendedExecutionResult) => {
      if (exec.runner !== 'remote-api' && exec.runner !== 'unavailable') {
        fetch('/api/logs/execution', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language,
            runner: exec.runner,
            durationMs: Math.round(exec.durationMs || 0),
            status: exec.stderr ? 'runtime_error' : 'success',
          }),
        }).catch(() => {});
      }
    },
    [language]
  );

  const resetTerminal = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    stdinLinesRef.current = [];
    setStdinLines([]);
    compiledPromptsRef.current = null;
    setRunning(false);
    setWaitingForInput(false);
    setLiveOutput('');
    setResult(null);
  }, []);

  const stopRun = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    compiledPromptsRef.current = null;
    setRunning(false);
    setWaitingForInput(false);
  }, []);

  const executeWorkerOrBatch = useCallback(
    async (lines: string[], compiledPrefixEcho?: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setWaitingForInput(false);

      try {
        const exec = await executeStudentCode({
          language,
          code,
          stdin: lines.join('\n'),
          stdinLines: lines,
          interactive: true,
          testCases,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (exec.needsInput) {
          setLiveOutput(exec.stdout);
          setWaitingForInput(true);
          return;
        }

        // For compiled languages (C/C++/Java) where we collected inline inputs before remote execution,
        // splice the echoed inputs cleanly after matching prompt strings if present.
        let finalExec = exec;
        if (compiledPrefixEcho && exec.stdout && compiledPromptsRef.current) {
          let adjusted = exec.stdout;
          let searchOffset = 0;
          let matchedAll = true;
          for (let i = 0; i < compiledPromptsRef.current.length; i++) {
            const prompt = compiledPromptsRef.current[i];
            const idx = adjusted.indexOf(prompt, searchOffset);
            if (idx === -1) {
              matchedAll = false;
              break;
            }
            const insertAt = idx + prompt.length;
            const userVal = `${lines[i] ?? ''}\n`;
            adjusted = adjusted.slice(0, insertAt) + userVal + adjusted.slice(insertAt);
            searchOffset = insertAt + userVal.length;
          }
          if (matchedAll) {
            finalExec = { ...exec, stdout: adjusted };
          } else {
            finalExec = { ...exec, stdout: `${compiledPrefixEcho}${exec.stdout}` };
          }
        } else if (compiledPrefixEcho && !exec.stdout && !exec.stderr) {
          finalExec = { ...exec, stdout: compiledPrefixEcho };
        }

        compiledPromptsRef.current = null;
        setLiveOutput('');
        setResult(finalExec);
        logLocalExecution(finalExec);
        onFinish?.(finalExec);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setRunning(false);
      }
    },
    [language, code, testCases, logLocalExecution, onFinish]
  );

  const startRun = useCallback(
    async (presetStdin?: string) => {
      abortRef.current?.abort();
      abortRef.current = null;
      stdinLinesRef.current = [];
      setStdinLines([]);
      compiledPromptsRef.current = null;
      setResult(null);
      setLiveOutput('');
      setWaitingForInput(false);

      if (typeof presetStdin === 'string' && presetStdin.length > 0) {
        const lines = presetStdin.replace(/\r\n/g, '\n').split('\n');
        stdinLinesRef.current = lines;
        setStdinLines(lines);
        await executeWorkerOrBatch(lines);
        return;
      }

      if (language === 'c' || language === 'cpp' || language === 'java') {
        const prompts = detectInputPrompts(language, code);
        if (prompts.length > 0) {
          const extracted = extractStaticPromptsForCompiled(language, code, prompts.length);
          compiledPromptsRef.current = extracted;
          setLiveOutput(extracted[0]);
          setWaitingForInput(true);
          return;
        }
      }

      await executeWorkerOrBatch([]);
    },
    [language, code, executeWorkerOrBatch]
  );

  const submitInput = useCallback(
    async (value: string) => {
      const nextLines = [...stdinLinesRef.current, value];
      stdinLinesRef.current = nextLines;
      setStdinLines(nextLines);

      if (compiledPromptsRef.current) {
        const updatedEcho = `${liveOutput}${value}\n`;
        const nextIdx = nextLines.length;
        if (nextIdx < compiledPromptsRef.current.length) {
          setLiveOutput(`${updatedEcho}${compiledPromptsRef.current[nextIdx]}`);
          setWaitingForInput(true);
          return;
        }
        setLiveOutput(updatedEcho);
        setWaitingForInput(false);
        await executeWorkerOrBatch(nextLines, updatedEcho);
        return;
      }

      setLiveOutput((prev) => `${prev}${value}\n`);
      await executeWorkerOrBatch(nextLines);
    },
    [liveOutput, executeWorkerOrBatch]
  );

  return {
    running,
    waitingForInput,
    liveOutput,
    result,
    stdinLines,
    setResult,
    setLiveOutput,
    startRun,
    submitInput,
    stopRun,
    resetTerminal,
  };
}
