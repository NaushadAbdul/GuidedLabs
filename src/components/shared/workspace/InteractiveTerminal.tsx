'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, Loader2 } from 'lucide-react';
import { CodeSensePanel } from '@/components/shared/coding/CodeSensePanel';
import type { ExtendedExecutionResult } from '@/lib/execution/runner';

interface InteractiveTerminalProps {
  running?: boolean;
  waitingForInput?: boolean;
  liveOutput?: string;
  result?: ExtendedExecutionResult | null;
  idleMessage?: string;
  onSubmitInput?: (value: string) => void;
  onSendEof?: () => void;
  className?: string;
}

export function InteractiveTerminal({
  running = false,
  waitingForInput = false,
  liveOutput = '',
  result = null,
  idleMessage = 'Click Run Code to execute your program.',
  onSubmitInput,
  onSendEof,
  className = '',
}: InteractiveTerminalProps) {
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-scroll to bottom on output/result updates
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [liveOutput, draft, result, waitingForInput]);

  // Focus inline input automatically whenever the program pauses for input
  useEffect(() => {
    if (waitingForInput) {
      setDraft('');
      const frame = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [waitingForInput]);

  const handleContainerClick = () => {
    if (waitingForInput) {
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = draft;
      setDraft('');
      onSubmitInput?.(val);
    } else if (e.ctrlKey && e.key.toLowerCase() === 'd' && onSendEof) {
      e.preventDefault();
      onSendEof();
    }
  };

  const showLive = waitingForInput || Boolean(liveOutput);
  const chWidth = Math.max(1, draft.length + 1);

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className={`h-full w-full overflow-auto bg-[#181A1F] px-4 py-3 font-mono text-[13px] leading-6 text-[#E5E7EB] ${
        waitingForInput ? 'cursor-text' : ''
      } ${className}`}
    >
      {showLive ? (
        <div className="whitespace-pre-wrap break-words">
          <span>{liveOutput}</span>
          {waitingForInput ? (
            <span className="inline-flex items-center align-baseline">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Terminal inline input"
                style={{ width: `${chWidth}ch` }}
                className="min-w-[1ch] border-0 bg-transparent p-0 font-mono text-[13px] leading-6 text-[#E5E7EB] caret-white outline-none focus:ring-0"
              />
              {!focused && (
                <span
                  aria-hidden="true"
                  className="-ml-[1ch] inline-block h-4 w-[1.5px] animate-pulse bg-[#E5E7EB]"
                />
              )}
            </span>
          ) : (
            running && (
              <span className="ml-1 inline-flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                <Loader2 className="h-3 w-3 animate-spin" />
              </span>
            )
          )}
        </div>
      ) : running ? (
        <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Running...</span>
        </div>
      ) : !result ? (
        <span className="text-xs text-[#6B7280]">{idleMessage}</span>
      ) : (
        <div className="space-y-2.5">
          {result.stdout && (
            <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-6 text-[#E5E7EB]">
              {result.stdout}
            </pre>
          )}
          {result.stderr && !result.codeSense && (
            <div className="space-y-2">
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-6 text-[#F87171]">
                {result.stderr}
              </pre>
              {result.friendlyHint && (
                <div className="flex items-start gap-2 rounded-md border border-[#3B4252] bg-[#232730] px-3 py-2 font-sans text-xs text-[#E5E7EB]">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                  <span>{result.friendlyHint}</span>
                </div>
              )}
            </div>
          )}
          {result.codeSense && <CodeSensePanel report={result.codeSense} />}
          {!result.stdout && !result.stderr && !result.codeSense && (
            <span className="text-xs text-[#6B7280]">(Program finished with no output)</span>
          )}
        </div>
      )}
    </div>
  );
}
