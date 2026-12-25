'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CompilerPipelineBackface } from './CompilerPipelineBackface';
import { runCompilerVisualization } from '@/lib/compiler-viz/client-runner';
import {
  computeSourceHash,
  isCompilableLanguage,
  type CompilerPipelineResult,
} from '@/lib/compiler-viz/types';

export function CompilerFlipContainer({
  language,
  code,
  onHighlightLine,
  className = '',
  children,
}: {
  language: string;
  code: string;
  onHighlightLine?: (line: number | null) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [pipeline, setPipeline] = useState<CompilerPipelineResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestExecRef = useRef<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const analyzeCurrentSource = useCallback(async () => {
    if (!isCompilableLanguage(language)) {
      setPipeline(null);
      setError(
        `Six-stage compiler visualization supports Python, C, C++, Java, and JavaScript (${language.toUpperCase()} is markup/query).`
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const executionId = `exec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    latestExecRef.current = executionId;
    const expectedHash = computeSourceHash(language, code);

    setLoading(true);
    setError(null);

    try {
      const result = await runCompilerVisualization({
        language,
        sourceCode: code,
        executionId,
        signal: controller.signal,
      });

      if (
        latestExecRef.current !== executionId ||
        result.sourceHash !== expectedHash ||
        result.language !== language
      ) {
        return;
      }
      setPipeline(result);
    } catch (err) {
      if (controller.signal.aborted || latestExecRef.current !== executionId) return;
      setError(err instanceof Error ? err.message : 'Compiler analysis failed.');
    } finally {
      if (latestExecRef.current === executionId) {
        setLoading(false);
      }
    }
  }, [language, code]);

  // Whenever flipped to reverse side, keep compilation visualization synchronized with current source
  useEffect(() => {
    if (!isFlipped) return;
    const timer = window.setTimeout(() => {
      void analyzeCurrentSource();
    }, 150);
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [isFlipped, analyzeCurrentSource]);

  const toggleFlip = useCallback(() => {
    setIsFlipped((prev) => {
      const next = !prev;
      if (!next) {
        onHighlightLine?.(null);
      }
      return next;
    });
  }, [onHighlightLine]);

  return (
    <div
      className={`relative min-h-0 flex-1 ${className}`}
      style={{ perspective: '1600px' }}
    >
      <div
        className="relative h-full w-full"
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* FRONT FACE: Existing Editor + Terminal + Mousepad Flip Surface */}
        <div
          aria-hidden={isFlipped}
          className={`flex h-full min-h-0 flex-col overflow-hidden ${
            isFlipped ? 'pointer-events-none invisible' : 'visible'
          }`}
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>

          <div
            role="button"
            tabIndex={0}
            data-testid="compiler-mousepad"
            onDoubleClick={toggleFlip}
            onKeyDown={(e) => {
              if (e.key === 'Enter') toggleFlip();
            }}
            title="Double-click mousepad to flip into 6-stage compiler visualization"
            className="flex shrink-0 cursor-pointer select-none items-center justify-between border-t border-[#2C303A] bg-[#161B26] px-3 py-1.5 text-[11px] text-[#CBD5E1] transition hover:bg-[#1E2636]"
          >
            <span className="font-mono font-semibold text-[#7DD3FC]">
              Compiler Mousepad
            </span>
            <span className="text-[10.5px] text-slate-300">
              Double-click mousepad to flip &amp; inspect 6 compilation stages
            </span>
          </div>
        </div>

        {/* BACK FACE: Dynamic 6-Stage Compilation Visualization */}
        <div
          aria-hidden={!isFlipped}
          className={`absolute inset-0 flex h-full min-h-0 flex-col overflow-hidden ${
            isFlipped ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
          }`}
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <CompilerPipelineBackface
            pipeline={pipeline}
            loading={loading}
            error={error}
            sourceCode={code}
            languageLabel={language.toUpperCase()}
            onHighlightLine={onHighlightLine}
            onDoubleClickMousepad={toggleFlip}
          />
        </div>
      </div>
    </div>
  );
}
