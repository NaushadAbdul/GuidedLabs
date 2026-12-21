'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  GitBranch,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { CodeEditor } from '@/components/coding/CodeEditor';
import { CodeVisualizerPane } from '@/components/playground/CodeVisualizerPane';
import { TerminalVisualizerPanel } from '@/components/playground/TerminalVisualizerPanel';
import { LANGUAGE_RUNTIME_BADGES } from '@/lib/execution/error-helper';
import { detectInputPrompts } from '@/lib/execution/input-prompts';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import type { SupportedLanguage } from '@/types/database';

interface StarterSpec {
  id: SupportedLanguage;
  label: string;
  runnerType: 'browser' | 'remote';
  starter: string;
  example: string;
}

const LANGUAGE_SPECS: StarterSpec[] = [
  {
    id: 'python',
    label: 'Python 3',
    runnerType: 'browser',
    starter: `# Python 3 runs locally in a Pyodide WebAssembly Worker\nname = "Amrita Sai Student"\nscores = [85, 92, 78]\nfor i in range(1, 4):\n    print(f"Step {i}: Ready to code, {name}!")\n`,
    example: `def fibonacci(n):\n    a, b = 0, 1\n    seq = []\n    for _ in range(n):\n        seq.append(a)\n        a, b = b, a + b\n    return seq\n\nresult = fibonacci(8)\nprint("Fibonacci(8):", result)\n`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    runnerType: 'browser',
    starter: `// Executes in an isolated Web Worker\nconst tracks = ["Python", "Web Dev", "SQL", "AI Lab"];\nconsole.log("Tracks:", tracks.join(" -> "));\n`,
    example: `const scores = [78, 92, 85, 96];\nconst avg = scores.reduce((a, b) => a + b, 0) / scores.length;\nconsole.log("Average score:", avg.toFixed(1));\n`,
  },
  {
    id: 'html',
    label: 'HTML & CSS',
    runnerType: 'browser',
    starter: `<style>\n  body { font-family: system-ui; background: #0f172a; color: #f8fafc; padding: 24px; }\n  .badge { display: inline-block; padding: 6px 12px; border-radius: 999px; background: #6366f1; font-size: 12px; }\n</style>\n<main>\n  <span class="badge">Live Sandbox</span>\n  <h1>Hello Amrita Sai!</h1>\n  <p>Edit HTML and CSS on the left to preview and visualize the flowchart.</p>\n</main>\n`,
    example: `<style>\n  body { font-family: system-ui; background: #090d1a; color: #e2e8f0; padding: 24px; }\n  .grid { display: flex; gap: 12px; flex-wrap: wrap; }\n  .card { flex: 1 1 140px; padding: 16px; border-radius: 12px; background: #1e293b; border: 1px solid #334155; }\n</style>\n<section class="grid">\n  <div class="card"><strong>Python</strong><p>Algorithms & AI</p></div>\n  <div class="card"><strong>SQL</strong><p>Relational Data</p></div>\n  <div class="card"><strong>Web</strong><p>UI & APIs</p></div>\n</section>\n`,
  },
  {
    id: 'sql',
    label: 'SQL (SQLite)',
    runnerType: 'browser',
    starter: `-- Runs locally via SQLite WASM with seeded 'students' & 'courses' tables\nSELECT name, branch, year, xp\nFROM students\nWHERE year >= 1\nORDER BY xp DESC;\n`,
    example: `SELECT branch, COUNT(*) AS count, ROUND(AVG(xp), 1) AS avg_xp\nFROM students\nGROUP BY branch\nORDER BY avg_xp DESC;\n`,
  },
  {
    id: 'c',
    label: 'C',
    runnerType: 'remote',
    starter: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello from C!\\n");\n    return 0;\n}\n`,
    example: `#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) sum += i;\n    printf("Sum 1..5 = %d\\n", sum);\n    return 0;\n}\n`,
  },
  {
    id: 'cpp',
    label: 'C++',
    runnerType: 'remote',
    starter: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> v = {1, 2, 3};\n    std::cout << "Size: " << v.size() << "\\n";\n    return 0;\n}\n`,
    example: `#include <iostream>\n#include <algorithm>\n#include <vector>\n\nint main() {\n    std::vector<int> nums = {9, 3, 7, 1};\n    std::sort(nums.begin(), nums.end());\n    for (int n : nums) std::cout << n << " ";\n    return 0;\n}\n`,
  },
  {
    id: 'java',
    label: 'Java',
    runnerType: 'remote',
    starter: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}\n`,
    example: `public class Main {\n    public static void main(String[] args) {\n        int[] arr = {10, 20, 30};\n        int total = 0;\n        for (int x : arr) total += x;\n        System.out.println("Total: " + total);\n    }\n}\n`,
  },
];

const INTERACTIVE_LANGUAGES = new Set<SupportedLanguage>(['python', 'c', 'cpp', 'java']);

function getCompilerWsUrl(): string {
  const configured = process.env.NEXT_PUBLIC_COMPILER_WS_URL?.trim();
  if (configured && typeof window !== 'undefined') {
    try {
      const url = new URL(configured);
      if (url.hostname === 'localhost' && window.location.hostname === '127.0.0.1') {
        url.hostname = '127.0.0.1';
      }
      return url.toString();
    } catch {
      return configured;
    }
  }
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.hostname}:5000/ws/terminal`;
  }
  return 'ws://localhost:5000/ws/terminal';
}

export function PlaygroundClient({
  remoteRunnerConfigured,
  isAuthenticated,
}: {
  remoteRunnerConfigured: boolean;
  isAuthenticated: boolean;
}) {
  const [language, setLanguage] = useState<SupportedLanguage>('python');
  const [code, setCode] = useState(LANGUAGE_SPECS[0].starter);
  const [terminalInput, setTerminalInput] = useState('');
  const [liveOutput, setLiveOutput] = useState('');
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [isInteractiveActive, setIsInteractiveActive] = useState(false);
  const [result, setResult] = useState<ExtendedExecutionResult | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [inputPromptModal, setInputPromptModal] = useState<{
    prompts: string[];
    values: string[];
  } | null>(null);
  const [showFlowchart, setShowFlowchart] = useState<boolean>(false);
  const [terminalTab, setTerminalTab] = useState<'output' | 'flowchart' | 'visualizer'>('output');
  const [outputHeight, setOutputHeight] = useState<number>(240);
  const [isDraggingOutput, setIsDraggingOutput] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const terminalColRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ y: number; height: number } | null>(null);

  const activeSpec = LANGUAGE_SPECS.find((s) => s.id === language) ?? LANGUAGE_SPECS[0];
  const isUnavailableRemote = activeSpec.runnerType === 'remote' && !remoteRunnerConfigured;
  const supportsInput = INTERACTIVE_LANGUAGES.has(language);
  const useInteractiveWs = Boolean(process.env.NEXT_PUBLIC_COMPILER_WS_URL?.trim()) && supportsInput;

  const closeActiveWs = useCallback(() => {
    batchAbortRef.current?.abort();
    batchAbortRef.current = null;
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'stop' }));
        }
        ws.close();
      } catch {}
    }
    setIsInteractiveActive(false);
  }, []);

  useEffect(() => {
    return () => closeActiveWs();
  }, [closeActiveWs]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [liveOutput, terminalInput, result]);

  useEffect(() => {
    if (isInteractiveActive && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isInteractiveActive]);

  useEffect(() => {
    if (!isDraggingOutput) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const deltaY = dragStartRef.current.y - e.clientY;
      const colHeight = terminalColRef.current?.clientHeight ?? 760;
      const maxHeight = Math.max(220, colHeight - 210);
      const nextHeight = Math.min(maxHeight, Math.max(140, dragStartRef.current.height + deltaY));
      setOutputHeight(nextHeight);
    };

    const handlePointerUp = () => {
      dragStartRef.current = null;
      setIsDraggingOutput(false);
    };

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'row-resize';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingOutput]);

  const handleOutputResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      dragStartRef.current = { y: e.clientY, height: outputHeight };
      setIsDraggingOutput(true);
    },
    [outputHeight]
  );

  const handleOutputResizeKey = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const colHeight = terminalColRef.current?.clientHeight ?? 760;
    const maxHeight = Math.max(220, colHeight - 210);
    setOutputHeight((h) => {
      const next = e.key === 'ArrowUp' ? h + 24 : h - 24;
      return Math.min(maxHeight, Math.max(140, next));
    });
  }, []);

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    closeActiveWs();
    const spec = LANGUAGE_SPECS.find((s) => s.id === nextLang)!;
    setLanguage(nextLang);
    setCode(spec.starter);
    setResult(null);
    setLiveOutput('');
    setLiveStatus(null);
    setTerminalInput('');
    setRunning(false);
  };

  const runBatchFallback = useCallback(async (stdinOverride?: string) => {
    batchAbortRef.current?.abort();
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setRunning(true);
    setLiveStatus('running');
    try {
      const exec = await executeStudentCode({
        language,
        code,
        stdin: stdinOverride ?? terminalInput,
        signal: controller.signal,
      });
      setResult(exec);
      setLiveOutput('');
      setLiveStatus(null);
      if (!controller.signal.aborted && exec.runner !== 'remote-api' && exec.runner !== 'unavailable') {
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
    } finally {
      if (batchAbortRef.current === controller) {
        batchAbortRef.current = null;
      }
      setRunning(false);
    }
  }, [language, code, terminalInput]);

  const handleRun = useCallback(async () => {
    closeActiveWs();
    setResult(null);
    setLiveOutput('');
    if (useInteractiveWs) {
      setTerminalInput('');
    }

    if (!useInteractiveWs) {
      const prompts = detectInputPrompts(language, code);
      if (prompts.length > 0 && !terminalInput.trim()) {
        setTerminalTab('output');
        setOutputHeight((h) => Math.max(h, 300));
        setInputPromptModal({
          prompts,
          values: prompts.map(() => ''),
        });
        return;
      }
      setInputPromptModal(null);
      await runBatchFallback(terminalInput);
      return;
    }

    setRunning(true);

    let stdoutAcc = '';
    let stderrAcc = '';
    let gotExit = false;
    let opened = false;

    setLiveStatus('connecting');
    const ws = new WebSocket(getCompilerWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (wsRef.current !== ws) {
        ws.close();
        return;
      }
      opened = true;
      setIsInteractiveActive(true);
      setLiveStatus('starting');
      ws.send(JSON.stringify({ type: 'run', language, code }));
    };

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      let msg: {
        type?: string;
        data?: string;
        status?: string;
        exitCode?: number;
        executionTimeMs?: number;
      };
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }

      if (msg.type === 'status' && msg.status) {
        setLiveStatus(msg.status);
      } else if (msg.type === 'stdout' && typeof msg.data === 'string') {
        stdoutAcc += msg.data;
        setLiveOutput((prev) => prev + msg.data);
      } else if (msg.type === 'stderr' && typeof msg.data === 'string') {
        stderrAcc += msg.data;
        setLiveOutput((prev) => prev + msg.data);
      } else if (msg.type === 'exit') {
        gotExit = true;
        wsRef.current = null;
        setIsInteractiveActive(false);
        setRunning(false);
        setLiveStatus(null);
        setResult({
          success: (msg.exitCode ?? 0) === 0,
          stdout: stdoutAcc,
          stderr: stderrAcc,
          durationMs: msg.executionTimeMs ?? 0,
          runner: 'remote-api',
        });
        try {
          ws.close();
        } catch {}
      }
    };

    ws.onerror = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      setIsInteractiveActive(false);
      if (!opened) {
        // Fallback to batch /api/execute (or Pyodide) if live WS gateway is unreachable
        void runBatchFallback();
      } else if (!gotExit) {
        setRunning(false);
        setLiveStatus(null);
        setResult({
          success: false,
          stdout: stdoutAcc,
          stderr: stderrAcc || 'Interactive terminal connection lost.',
          durationMs: 0,
          runner: 'remote-api',
        });
      }
    };

    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
        setIsInteractiveActive(false);
        if (!gotExit && opened) {
          setRunning(false);
          setLiveStatus(null);
          setResult({
            success: false,
            stdout: stdoutAcc,
            stderr: stderrAcc || 'Interactive terminal session closed.',
            durationMs: 0,
            runner: 'remote-api',
          });
        }
      }
    };
  }, [closeActiveWs, useInteractiveWs, runBatchFallback, language, code, terminalInput]);

  const handleStop = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'stop' }));
    }
    if (batchAbortRef.current) {
      batchAbortRef.current.abort();
      batchAbortRef.current = null;
      setLiveStatus(null);
      setRunning(false);
    }
  }, []);

  const handleSendEof = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'eof' }));
      setLiveOutput((prev) => `${prev}^D\n`);
    }
  }, []);

  const handleSendInput = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const line = `${terminalInput}\n`;
      ws.send(JSON.stringify({ type: 'stdin', data: line }));
      setLiveOutput((prev) => `${prev}${terminalInput}\n`);
      setTerminalInput('');
    },
    [terminalInput]
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-bg-primary text-text-primary lg:h-screen lg:overflow-hidden">
      {/* Full-Screen IDE Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-secondary px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-3">
          <Link
            href={isAuthenticated ? '/paths' : '/'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Academy</span>
          </Link>
          <div className="flex items-center gap-2">
            <AcademyLogo size={26} showWordmark={false} />
            <h1 className="font-display text-sm font-bold leading-tight sm:text-base">
              Coding Terminal & Flowchart Visualizer
            </h1>
          </div>
        </div>

        {/* Language Selector */}
        <div className="flex flex-wrap items-center gap-1">
          {LANGUAGE_SPECS.map((spec) => {
            const unavailable = spec.runnerType === 'remote' && !remoteRunnerConfigured;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => handleLanguageChange(spec.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  language === spec.id
                    ? 'border-[#2D6BA3] bg-[#2D6BA3] text-white'
                    : 'border-border-subtle bg-bg-primary text-text-primary hover:bg-bg-elevated'
                }`}
              >
                {spec.label}
                {unavailable && <span className="ml-1 text-[9px] text-amber-400">• Unset</span>}
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFlowchart((v) => !v)}
            aria-pressed={showFlowchart}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showFlowchart
                ? 'border-[#2D6BA3] bg-[#2D6BA3] text-white'
                : 'border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>{showFlowchart ? 'Hide Flowchart' : 'Flowchart'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCode(activeSpec.example)}
            className="rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary"
          >
            Example
          </button>
          <button
            type="button"
            onClick={() => setCode(activeSpec.starter)}
            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
          {(isInteractiveActive || running) && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#B42318] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#911C13]"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          )}
          <button
            type="button"
            onClick={handleRun}
            disabled={running || isUnavailableRemote}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B8B5] px-4 py-1.5 text-xs font-semibold text-[#2B1918] transition hover:bg-[#EAA4A0] disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            {running ? (liveStatus ? `${liveStatus}...` : 'Running...') : 'Run Code'}
          </button>
        </div>
      </header>

      {isUnavailableRemote && (
        <div className="flex shrink-0 items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>{activeSpec.label} Runner Unavailable:</strong>{' '}
            <code>CODE_EXECUTION_API_URL</code> is unset. Flowchart visualization still updates
            live, or switch to Python 3, JavaScript, HTML/CSS, or SQL for local execution.
          </span>
        </div>
      )}

      {/* Full-Screen Split Terminal (Left) + Dedicated Flowchart Visualization (Right) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT: Unified Coding Terminal & Integrated Output Console */}
        <section
          ref={terminalColRef}
          aria-label="Coding terminal"
          className={`flex min-h-[520px] flex-col border-b border-border-subtle p-3 lg:min-h-0 lg:border-b-0 ${
            showFlowchart ? 'lg:col-span-7 lg:border-r' : 'lg:col-span-12'
          }`}
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#9FB4C2] bg-[#FAF9F7] shadow-sm">
            <div className="min-h-[180px] flex-1">
              <CodeEditor
                language={language}
                value={code}
                onChange={setCode}
                onRunShortcut={isUnavailableRemote ? undefined : handleRun}
                highlightedLine={highlightedLine}
                height="100%"
                frameless
              />
            </div>

            {/* Draggable Splitter Between Code Editor & Integrated Terminal Output */}
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize terminal output panel"
              aria-valuemin={140}
              aria-valuenow={Math.round(outputHeight)}
              tabIndex={0}
              onPointerDown={handleOutputResizeStart}
              onKeyDown={handleOutputResizeKey}
              onDoubleClick={() => setOutputHeight(240)}
              title="Drag up or down to resize output panel (double-click to reset)"
              className="group flex h-2.5 shrink-0 cursor-row-resize touch-none items-center justify-center border-y border-[#5F7E93] bg-[#6B8AA0] transition-colors hover:bg-[#5E7D93]"
            >
              <span
                className={`h-0.5 w-12 rounded-full transition-colors ${
                  isDraggingOutput
                    ? 'bg-[#F2B8B5]'
                    : 'bg-white/45 group-hover:bg-[#F2B8B5]'
                }`}
              />
            </div>

            <div
              style={{ height: `${outputHeight}px` }}
              className="flex shrink-0 flex-col bg-[#7C9BAE] p-3 text-[#F4F8FB]"
            >
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/25 pb-2 text-[11px] font-semibold">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTerminalTab('output')}
                    className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 uppercase tracking-wide transition ${
                      terminalTab === 'output'
                        ? 'border-[#F2B8B5] bg-white/15 text-white'
                        : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    {language === 'html' ? 'Live Preview' : 'Terminal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTerminalTab('flowchart');
                      setOutputHeight((h) => Math.max(h, 360));
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 uppercase tracking-wide transition ${
                      terminalTab === 'flowchart'
                        ? 'border-[#F2B8B5] bg-white/15 text-white'
                        : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    Flowchart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTerminalTab('visualizer');
                      setOutputHeight((h) => Math.max(h, 420));
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 uppercase tracking-wide transition ${
                      terminalTab === 'visualizer'
                        ? 'border-[#F2B8B5] bg-white/15 text-white'
                        : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Play className="h-3 w-3" />
                    Visualizer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setLiveOutput('');
                      setTerminalInput('');
                      setLiveStatus(null);
                    }}
                    title="Clear terminal output"
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[#DFECF4] transition hover:bg-white/10 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {useInteractiveWs && isInteractiveActive && (
                    <button
                      type="button"
                      onClick={handleSendEof}
                      title="Send EOF (Ctrl+D)"
                      className="rounded border border-white/30 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white transition hover:bg-white/20"
                    >
                      EOF (Ctrl+D)
                    </button>
                  )}
                  <span className="font-mono text-[10px] text-[#E3EFF6]">
                    {liveStatus
                      ? `Status: ${liveStatus}`
                      : result
                        ? `${result.runner} • ${result.durationMs}ms`
                        : useInteractiveWs
                          ? 'interactive terminal ready'
                          : null}
                  </span>
                </div>
              </div>

              {terminalTab === 'visualizer' ? (
                <div className="mt-2 min-h-0 flex-1">
                  <TerminalVisualizerPanel
                    language={language}
                    code={code}
                    stdin={terminalInput}
                    onHighlightLine={setHighlightedLine}
                    onClose={() => setTerminalTab('output')}
                  />
                </div>
              ) : terminalTab === 'flowchart' ? (
                <div className="mt-2 min-h-0 flex-1 overflow-auto rounded-lg bg-[#FAF9F7] p-2 text-[#1E293B]">
                  <CodeVisualizerPane
                    language={language}
                    code={code}
                    execResult={result}
                    onSelectLine={setHighlightedLine}
                  />
                </div>
              ) : language === 'html' ? (
                <iframe
                  title="Playground HTML Preview"
                  sandbox="allow-scripts"
                  srcDoc={code}
                  className="mt-2 w-full flex-1 rounded-md border border-white/25 bg-white"
                />
              ) : (
                <div
                  ref={outputRef}
                  onClick={() => {
                    if (isInteractiveActive) inputRef.current?.focus();
                  }}
                  className={`relative mt-2 flex-1 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-6 text-[#F5F9FC] ${
                    isInteractiveActive ? 'cursor-text' : ''
                  }`}
                >
                  {isInteractiveActive ? (
                    <>
                      <span>{liveOutput}</span>
                      <span className="text-[#CFF5D8]">{terminalInput}</span>
                      <span
                        aria-hidden="true"
                        className="ml-px inline-block h-[14px] w-[7px] translate-y-[2px] animate-pulse bg-[#F2B8B5]"
                      />
                      <input
                        ref={inputRef}
                        type="text"
                        value={terminalInput}
                        onChange={(e) => setTerminalInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSendInput();
                          } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
                            e.preventDefault();
                            handleSendEof();
                          }
                        }}
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        aria-label="Interactive terminal input"
                        className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
                      />
                    </>
                  ) : inputPromptModal ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const nextStdin = inputPromptModal.values.join('\n');
                        setTerminalInput(nextStdin);
                        setInputPromptModal(null);
                        void runBatchFallback(nextStdin);
                      }}
                      className="rounded-lg border border-[#F2B8B5]/60 bg-[#5C788B] p-3 font-sans text-xs text-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#FFE0DD]">
                          Your program reads input — enter values below:
                        </p>
                        <button
                          type="button"
                          onClick={() => setInputPromptModal(null)}
                          className="text-white/75 hover:text-white"
                          aria-label="Close input prompt"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2.5 space-y-2">
                        {inputPromptModal.prompts.map((label, idx) => (
                          <div key={idx} className="flex flex-col gap-1 sm:flex-row sm:items-center">
                            <label className="min-w-[140px] font-mono text-[11px] text-[#DCEAF2]">
                              {label}
                            </label>
                            <input
                              type="text"
                              autoFocus={idx === 0}
                              value={inputPromptModal.values[idx] ?? ''}
                              onChange={(e) => {
                                const nextValues = [...inputPromptModal.values];
                                nextValues[idx] = e.target.value;
                                setInputPromptModal({ ...inputPromptModal, values: nextValues });
                              }}
                              placeholder={`Value ${idx + 1}`}
                              className="flex-1 rounded-md border border-white/25 bg-[#4D6677] px-2.5 py-1 font-mono text-xs text-white placeholder-[#DCEAF2]/60 focus:border-[#F2B8B5] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          className="rounded-full bg-[#F2B8B5] px-3.5 py-1 text-[11px] font-semibold text-[#2B1F24] hover:bg-[#F5CAC7]"
                        >
                          Run with Input
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInputPromptModal(null);
                            void runBatchFallback('');
                          }}
                          className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-medium text-[#E8F2F8] hover:bg-white/10"
                        >
                          Run without Input
                        </button>
                      </div>
                    </form>
                  ) : !result ? (
                    <div className="space-y-2">
                      <span className="block text-[#E6F1F7]">
                        $ Ready. Type your code above and press Run Code (Ctrl/Cmd + Enter).
                      </span>
                      <span className="block text-[11px] text-[#DCEAF2]">
                        {LANGUAGE_RUNTIME_BADGES[language]}
                      </span>
                      {!useInteractiveWs && language !== 'sql' && (
                        <textarea
                          rows={2}
                          value={terminalInput}
                          onChange={(e) => setTerminalInput(e.target.value)}
                          placeholder="Optional input (stdin) — one line per input() / prompt() call..."
                          className="mt-1 w-full rounded-md border border-white/25 bg-[#536E81] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                        />
                      )}
                    </div>
                  ) : liveOutput ? (
                    <span>{liveOutput}</span>
                  ) : result.stderr ? (
                    <div className="space-y-2">
                      <span className="block rounded bg-[#8F595C]/50 px-2 py-1.5 text-[#FFE6E4]">{`Error:\n${result.stderr}`}</span>
                      {result.friendlyHint && (
                        <div className="flex items-start gap-2 rounded-lg border border-[#E8EFC2]/50 bg-[#4E6950] px-3 py-2 font-sans text-xs text-[#F5F9EB]">
                          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8EFC2]" />
                          <span>{result.friendlyHint}</span>
                        </div>
                      )}
                      {!useInteractiveWs && language !== 'sql' && (
                        <textarea
                          rows={2}
                          value={terminalInput}
                          onChange={(e) => setTerminalInput(e.target.value)}
                          placeholder="Optional input (stdin) — one line per input() / scanf() / Scanner call..."
                          className="mt-2 w-full rounded-md border border-white/25 bg-[#536E81] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <span>{result.stdout || '(Finished with no output)'}</span>
                      {!useInteractiveWs && language !== 'sql' && (
                        <textarea
                          rows={2}
                          value={terminalInput}
                          onChange={(e) => setTerminalInput(e.target.value)}
                          placeholder="Optional input (stdin) — one line per input() / scanf() / Scanner call..."
                          className="mt-2 w-full rounded-md border border-white/25 bg-[#536E81] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT: Optional Flowchart Visualization Pane */}
        {showFlowchart && (
          <aside
            aria-label="Flowchart code visualization"
            className="flex min-h-[420px] flex-col bg-bg-secondary/50 p-3 lg:col-span-5 lg:min-h-0"
          >
            <CodeVisualizerPane
              language={language}
              code={code}
              execResult={result}
              onSelectLine={setHighlightedLine}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
