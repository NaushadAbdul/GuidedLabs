'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Lock, Maximize2, ShieldAlert } from 'lucide-react';

const MAX_VIOLATIONS = 3;

export function ExamLockdownShell({
  active,
  examTitle,
  subtitle,
  maxViolations = MAX_VIOLATIONS,
  onAutoSubmit,
  onViolationsChange,
  children,
}: {
  active: boolean;
  examTitle: string;
  subtitle?: string;
  maxViolations?: number;
  onAutoSubmit: () => void;
  onViolationsChange?: (count: number) => void;
  children: React.ReactNode;
}) {
  const [violations, setViolations] = useState(0);
  const [screenShielded, setScreenShielded] = useState(false);
  const [lockReason, setLockReason] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeRef = useRef(active);
  const autoSubmittedRef = useRef(false);
  const violationsRef = useRef(0);
  const lastViolationAtRef = useRef(0);
  const onAutoSubmitRef = useRef(onAutoSubmit);
  const onViolationsChangeRef = useRef(onViolationsChange);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit;
  }, [onAutoSubmit]);

  useEffect(() => {
    onViolationsChangeRef.current = onViolationsChange;
  }, [onViolationsChange]);

  const enterFullscreen = useCallback(async () => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        }
      }
      setIsFullscreen(Boolean(document.fullscreenElement));
      setScreenShielded(false);
      setLockReason(null);
    } catch {
      // Browser may block programmatic fullscreen without gesture; user can click Re-enter button.
      setIsFullscreen(false);
    }
  }, []);

  const recordViolation = useCallback(
    (reason: string) => {
      if (!activeRef.current || autoSubmittedRef.current) return;
      const now = Date.now();
      // Debounce simultaneous blur + visibilitychange + fullscreenchange events
      if (now - lastViolationAtRef.current < 1200) {
        setScreenShielded(true);
        setLockReason(reason);
        return;
      }
      lastViolationAtRef.current = now;

      const nextCount = violationsRef.current + 1;
      violationsRef.current = nextCount;
      setViolations(nextCount);
      onViolationsChangeRef.current?.(nextCount);
      setScreenShielded(true);
      setLockReason(reason);

      if (nextCount >= maxViolations) {
        autoSubmittedRef.current = true;
        onAutoSubmitRef.current();
      }
    },
    [maxViolations]
  );

  useEffect(() => {
    if (!active) {
      violationsRef.current = 0;
      autoSubmittedRef.current = false;
      setViolations(0);
      setScreenShielded(false);
      setLockReason(null);
      document.body.style.overflow = '';
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      return;
    }

    document.body.style.overflow = 'hidden';
    void enterFullscreen();

    const handleVisibility = () => {
      if (document.hidden) {
        recordViolation('Tab switching or minimizing the browser is not allowed during the exam.');
      }
    };

    const handleBlur = () => {
      recordViolation('Leaving the exam window or opening external tools is not allowed.');
    };

    const handleFullscreenChange = () => {
      const inFs = Boolean(document.fullscreenElement);
      setIsFullscreen(inFs);
      if (!inFs && activeRef.current) {
        recordViolation('Fullscreen mode was exited. Return to fullscreen to continue your exam.');
      }
    };

    const preventDefault = (e: Event) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      // Screenshot / Print / Save / DevTools restrictions
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        navigator.clipboard?.writeText('').catch(() => {});
        recordViolation('Screenshot shortcut (PrintScreen) is restricted during the exam.');
        return;
      }

      if (
        e.key === 'F12' ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c', 's'].includes(key)) ||
        (isCtrlOrMeta && ['p', 's'].includes(key))
      ) {
        e.preventDefault();
        recordViolation('Restricted shortcut detected during the locked exam.');
        return;
      }

      // Block copy/cut/select-all except inside text inputs
      const target = e.target as HTMLElement | null;
      const isEditable =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (!isEditable && isCtrlOrMeta && ['c', 'x', 'a'].includes(key)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        navigator.clipboard?.writeText('').catch(() => {});
        recordViolation('Screenshot attempt (PrintScreen) detected and restricted.');
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('copy', preventDefault);
    document.addEventListener('cut', preventDefault);
    document.addEventListener('paste', preventDefault);
    document.addEventListener('dragstart', preventDefault);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('copy', preventDefault);
      document.removeEventListener('cut', preventDefault);
      document.removeEventListener('paste', preventDefault);
      document.removeEventListener('dragstart', preventDefault);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, [active, enterFullscreen, recordViolation]);

  if (!active) {
    return <>{children}</>;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex select-none flex-col overflow-hidden bg-bg-primary text-text-primary print:hidden"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Subtle Anti-Capture Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex flex-wrap items-center justify-around gap-20 overflow-hidden opacity-[0.04]"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="-rotate-24 font-mono text-lg font-bold tracking-[0.2em] text-text-heading"
          >
            LOCKED EXAM • PROTECTED
          </span>
        ))}
      </div>

      {/* Minimal Lockdown Header (No navigation links allowed!) */}
      <header className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#B42318]/30 bg-[#215382] px-5 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
            <Lock className="h-4 w-4 text-[#4ADE80]" />
          </span>
          <div>
            <p className="font-display text-sm font-bold leading-tight">{examTitle}</p>
            <p className="text-[11px] text-[#C5D2D0]">
              {subtitle || 'Locked Exam Mode — Fullscreen required • Screenshots & tab switching restricted'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold ${
              violations === 0
                ? 'bg-emerald-500/20 text-[#4ADE80]'
                : violations >= maxViolations - 1
                  ? 'bg-rose-500/30 text-rose-200'
                  : 'bg-amber-500/25 text-amber-200'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Warnings: {violations}/{maxViolations}
          </span>
          {!isFullscreen && (
            <button
              type="button"
              onClick={() => void enterFullscreen()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Enter Fullscreen
            </button>
          )}
        </div>
      </header>

      {/* Main Exam Area */}
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {children}
      </main>

      {/* Opaque Blur Shield on Tab Switch / Focus Loss / Exit Fullscreen / PrintScreen */}
      {screenShielded && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#090F0C]/95 p-6 text-center text-white backdrop-blur-xl"
        >
          <div className="max-w-md rounded-2xl border border-rose-500/40 bg-[#151E19] p-7 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              {violations >= maxViolations ? 'Exam Auto-Submitting...' : 'Screen Locked'}
            </h2>
            <p className="mt-2 text-sm text-[#CBD5E1]">
              {lockReason ||
                'Tab switching, screenshots, and exiting fullscreen are restricted during this exam.'}
            </p>
            <p className="mt-3 rounded-lg bg-rose-500/15 px-3 py-2 font-mono text-xs font-semibold text-rose-200">
              Violation {violations} of {maxViolations}{' '}
              {violations >= maxViolations
                ? '— Maximum limit reached. Submitting exam now.'
                : '— Reaching 3 violations will automatically submit your exam.'}
            </p>
            {violations < maxViolations && (
              <button
                type="button"
                onClick={() => void enterFullscreen()}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2D6BA3] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E6236]"
              >
                <Maximize2 className="h-4 w-4" />
                Return to Exam (Fullscreen)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
