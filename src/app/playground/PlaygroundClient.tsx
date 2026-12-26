'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  GitBranch,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import { CodeEditor } from '@/components/shared/coding/CodeEditor';
import { CompilerFlipContainer } from '@/components/shared/compiler-viz/CompilerFlipContainer';
import { FlowchartVisualizerPane } from '@/components/shared/workspace/FlowchartVisualizerPane';
import { InteractiveTerminal } from '@/components/shared/workspace/InteractiveTerminal';
import { TerminalVisualizerPanel } from '@/components/shared/workspace/TerminalVisualizerPanel';
import { type ExtendedExecutionResult } from '@/lib/execution/runner';
import { useInteractiveRun } from '@/lib/execution/useInteractiveRun';
import type { SupportedLanguage } from '@/types/database';

interface StarterSpec {
  id: SupportedLanguage;
  label: string;
  runnerType: 'browser' | 'remote';
}

const LANGUAGE_SPECS: StarterSpec[] = [
  { id: 'python', label: 'Python 3', runnerType: 'browser' },
  { id: 'javascript', label: 'JavaScript', runnerType: 'browser' },
  { id: 'html', label: 'HTML & CSS', runnerType: 'browser' },
  { id: 'sql', label: 'SQL (SQLite)', runnerType: 'browser' },
  { id: 'c', label: 'C', runnerType: 'remote' },
  { id: 'cpp', label: 'C++', runnerType: 'remote' },
  { id: 'java', label: 'Java', runnerType: 'remote' },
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
  const [code, setCode] = useState('');
  const [wsLiveOutput, setWsLiveOutput] = useState('');
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [wsRunning, setWsRunning] = useState(false);
  const [isInteractiveActive, setIsInteractiveActive] = useState(false);
  const [wsResult, setWsResult] = useState<ExtendedExecutionResult | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [showFlowchart, setShowFlowchart] = useState<boolean>(false);
  const [terminalTab, setTerminalTab] = useState<'output' | 'flowchart' | 'visualizer'>('output');
  const [outputHeight, setOutputHeight] = useState<number>(240);
  const [isDraggingOutput, setIsDraggingOutput] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const terminalColRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ y: number; height: number } | null>(null);

  const interactiveRun = useInteractiveRun({ language, code });
  const running = wsRunning || interactiveRun.running;
  const result = wsResult ?? interactiveRun.result;
  const liveOutput = isInteractiveActive ? wsLiveOutput : interactiveRun.liveOutput;
  const waitingForInput = isInteractiveActive || interactiveRun.waitingForInput;

  const activeSpec = LANGUAGE_SPECS.find((s) => s.id === language) ?? LANGUAGE_SPECS[0];
  const isUnavailableRemote = activeSpec.runnerType === 'remote' && !remoteRunnerConfigured;
  const supportsInput = INTERACTIVE_LANGUAGES.has(language);
  const useInteractiveWs = Boolean(process.env.NEXT_PUBLIC_COMPILER_WS_URL?.trim()) && supportsInput;

  const closeActiveWs = useCallback(() => {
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
    interactiveRun.resetTerminal();
    setLanguage(nextLang);
    setCode('');
    setWsResult(null);
    setWsLiveOutput('');
    setLiveStatus(null);
    setWsRunning(false);
  };

  const handleRun = useCallback(async () => {
    closeActiveWs();
    setWsResult(null);
    setWsLiveOutput('');
    setTerminalTab('output');

    if (!useInteractiveWs) {
      await interactiveRun.startRun();
      return;
    }

    setWsRunning(true);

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
        setWsLiveOutput((prev) => prev + msg.data);
      } else if (msg.type === 'stderr' && typeof msg.data === 'string') {
        stderrAcc += msg.data;
        setWsLiveOutput((prev) => prev + msg.data);
      } else if (msg.type === 'exit') {
        gotExit = true;
        wsRef.current = null;
        setIsInteractiveActive(false);
        setWsRunning(false);
        setLiveStatus(null);
        setWsResult({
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
      setWsRunning(false);
      setLiveStatus(null);
      if (!opened) {
        void interactiveRun.startRun();
      } else if (!gotExit) {
        setWsResult({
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
          setWsRunning(false);
          setLiveStatus(null);
          setWsResult({
            success: false,
            stdout: stdoutAcc,
            stderr: stderrAcc || 'Interactive terminal session closed.',
            durationMs: 0,
            runner: 'remote-api',
          });
        }
      }
    };
  }, [closeActiveWs, useInteractiveWs, interactiveRun, language, code]);

  const handleStop = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'stop' }));
    }
    setWsRunning(false);
    setLiveStatus(null);
    interactiveRun.stopRun();
  }, [interactiveRun]);

  const handleSendEof = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'eof' }));
      setWsLiveOutput((prev) => `${prev}^D\n`);
    }
  }, []);

  const handleSendInput = useCallback(
    (value: string) => {
      if (isInteractiveActive && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'stdin', data: `${value}\n` }));
        setWsLiveOutput((prev) => `${prev}${value}\n`);
        return;
      }
      void interactiveRun.submitInput(value);
    },
    [isInteractiveActive, interactiveRun]
  );

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-bg-primary text-text-primary lg:h-[100dvh] lg:overflow-hidden">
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

        {/* Language Selector (horizontal scroll strip on mobile, wrapped on tablet/desktop) */}
        <div className="order-3 flex w-full items-center gap-1 overflow-x-auto pb-1 sm:order-none sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
          {LANGUAGE_SPECS.map((spec) => {
            const unavailable = spec.runnerType === 'remote' && !remoteRunnerConfigured;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => handleLanguageChange(spec.id)}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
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
            onClick={() => {
              setCode('');
              setWsResult(null);
              setWsLiveOutput('');
              setLiveStatus(null);
              interactiveRun.resetTerminal();
            }}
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
            <code>ONLINECOMPILER_API_KEY</code> is unset. Set it in <code>.env.local</code> (or
            Vercel Environment Variables) to run C, C++, and Java via{' '}
            <strong>onlinecompiler.io</strong>. Flowchart visualization still updates live, or
            switch to Python 3, JavaScript, HTML/CSS, or SQL for local execution.
          </span>
        </div>
      )}

      {/* Full-Screen Split Terminal (Left) + Dedicated Flowchart Visualization (Right) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT: Unified Coding Terminal & Integrated Output Console */}
        <section
          ref={terminalColRef}
          aria-label="Coding terminal"
          className={`flex h-[540px] min-w-0 flex-col border-b border-border-subtle p-2 sm:h-[600px] sm:p-3 lg:h-auto lg:min-h-0 lg:border-b-0 ${
            showFlowchart ? 'lg:col-span-7 lg:border-r' : 'h-[calc(100dvh-96px)] lg:col-span-12'
          }`}
        >
          <CompilerFlipContainer
            language={language}
            code={code}
            onHighlightLine={setHighlightedLine}
            className="rounded-xl border border-[#9FB4C2] bg-[#FAF9F7] shadow-sm"
          >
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
              className="group flex h-2 shrink-0 cursor-row-resize touch-none items-center justify-center border-y border-[#2C303A] bg-[#20232A] transition-colors hover:bg-[#2A2F3A]"
            >
              <span
                className={`h-0.5 w-12 rounded-full transition-colors ${
                  isDraggingOutput
                    ? 'bg-[#60A5FA]'
                    : 'bg-[#4B5563] group-hover:bg-[#60A5FA]'
                }`}
              />
            </div>

            <div
              style={{ height: `${outputHeight}px` }}
              className="flex shrink-0 flex-col bg-[#181A1F] text-[#E5E7EB]"
            >
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#2C303A] bg-[#20232A] px-3 text-xs font-medium">
                <div className="flex flex-wrap items-center">
                  <button
                    type="button"
                    onClick={() => setTerminalTab('output')}
                    className={`inline-flex items-center gap-1.5 border-r border-[#2C303A] px-4 py-2 transition ${
                      terminalTab === 'output'
                        ? 'bg-[#181A1F] font-semibold text-white'
                        : 'text-[#9CA3AF] hover:bg-[#1B1E24] hover:text-white'
                    }`}
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    {language === 'html' ? 'Live Preview' : 'Output'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTerminalTab('flowchart');
                      setOutputHeight((h) => Math.max(h, 360));
                    }}
                    className={`inline-flex items-center gap-1.5 border-r border-[#2C303A] px-4 py-2 transition ${
                      terminalTab === 'flowchart'
                        ? 'bg-[#181A1F] font-semibold text-white'
                        : 'text-[#9CA3AF] hover:bg-[#1B1E24] hover:text-white'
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
                    className={`inline-flex items-center gap-1.5 border-r border-[#2C303A] px-4 py-2 transition ${
                      terminalTab === 'visualizer'
                        ? 'bg-[#181A1F] font-semibold text-white'
                        : 'text-[#9CA3AF] hover:bg-[#1B1E24] hover:text-white'
                    }`}
                  >
                    <Play className="h-3 w-3" />
                    Visualizer
                  </button>
                </div>
                <div className="flex items-center gap-2 pr-1">
                  {useInteractiveWs && isInteractiveActive && (
                    <button
                      type="button"
                      onClick={handleSendEof}
                      title="Send EOF (Ctrl+D)"
                      className="rounded border border-[#374151] bg-[#282C34] px-1.5 py-0.5 font-mono text-[10px] text-[#E5E7EB] transition hover:bg-[#323842]"
                    >
                      EOF (Ctrl+D)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setWsResult(null);
                      setWsLiveOutput('');
                      setLiveStatus(null);
                      interactiveRun.resetTerminal();
                    }}
                    title="Clear terminal output"
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#9CA3AF] transition hover:bg-[#2A2F3A] hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>
              </div>

              {terminalTab === 'visualizer' ? (
                <div className="min-h-0 flex-1 p-2">
                  <TerminalVisualizerPanel
                    language={language}
                    code={code}
                    stdin={interactiveRun.stdinLines.join('\n')}
                    onHighlightLine={setHighlightedLine}
                    onClose={() => setTerminalTab('output')}
                  />
                </div>
              ) : terminalTab === 'flowchart' ? (
                <div className="min-h-0 flex-1 p-2">
                  <FlowchartVisualizerPane
                    language={language}
                    code={code}
                    stdinLines={interactiveRun.stdinLines}
                    execResult={result}
                    onSelectLine={setHighlightedLine}
                  />
                </div>
              ) : language === 'html' ? (
                <iframe
                  title="Playground HTML Preview"
                  sandbox="allow-scripts"
                  srcDoc={code}
                  className="h-full w-full flex-1 bg-white"
                />
              ) : (
                <div className="min-h-0 flex-1">
                  <InteractiveTerminal
                    running={running}
                    waitingForInput={waitingForInput}
                    liveOutput={liveOutput}
                    result={result}
                    idleMessage="Click Run Code to execute your program."
                    onSubmitInput={handleSendInput}
                    onSendEof={isInteractiveActive ? handleSendEof : undefined}
                  />
                </div>
              )}
            </div>
          </CompilerFlipContainer>
        </section>

        {/* RIGHT: Optional Flowchart Visualization Pane */}
        {showFlowchart && (
          <aside
            aria-label="Flowchart code visualization"
            className="flex min-h-[420px] min-w-0 flex-col bg-[#0F131A] p-3 lg:col-span-5 lg:min-h-0"
          >
            <FlowchartVisualizerPane
              language={language}
              code={code}
              stdinLines={interactiveRun.stdinLines}
              execResult={result}
              onSelectLine={setHighlightedLine}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
