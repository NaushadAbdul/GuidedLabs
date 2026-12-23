'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  FlaskConical,
  GitBranch,
  Lightbulb,
  ListChecks,
  Loader2,
  PanelLeft,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Terminal,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { CodeEditor } from '@/components/coding/CodeEditor';
import { SimpleMarkdown } from '@/components/common/SimpleMarkdown';
import { CourseArtwork } from '@/components/courses/CourseArtwork';
import { LessonVisualDiagrams } from '@/components/courses/LessonVisualDiagrams';
import { QuickQuizWidget } from '@/components/courses/QuickQuizWidget';
import { CodeVisualizerPane } from '@/components/playground/CodeVisualizerPane';
import { TerminalVisualizerPanel } from '@/components/playground/TerminalVisualizerPanel';
import { LANGUAGE_RUNTIME_BADGES } from '@/lib/execution/error-helper';
import { detectInputPrompts } from '@/lib/execution/input-prompts';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import { getClientAuthHeaders } from '@/lib/firebase/client-headers';
import type { CourseDefinition, LessonDefinition } from '@/types/database';

type BottomTab = 'console' | 'tests' | 'flowchart' | 'visualizer';

export function LessonWorkspace({
  course,
  lesson,
  nextLesson,
  initiallyCompleted,
  initialBookmarked = false,
  initialQuizScore = null,
  completedLessonSlugs = [],
  remoteRunnerConfigured = false,
}: {
  course: CourseDefinition;
  lesson: LessonDefinition;
  nextLesson: LessonDefinition | null;
  initiallyCompleted: boolean;
  initialBookmarked?: boolean;
  initialQuizScore?: number | null;
  completedLessonSlugs?: string[];
  remoteRunnerConfigured?: boolean;
  experienceLevel: string;
}) {
  const [code, setCode] = useState(lesson.exercise.starter_code);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(initiallyCompleted);
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [bottomTab, setBottomTab] = useState<BottomTab>('console');
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [customStdin, setCustomStdin] = useState(lesson.exercise.test_cases[0]?.input_data ?? '');
  const [showStdinBox, setShowStdinBox] = useState(
    Boolean(lesson.exercise.test_cases[0]?.input_data)
  );
  const [inputPromptModal, setInputPromptModal] = useState<{
    prompts: string[];
    values: string[];
  } | null>(null);
  const [outputHeight, setOutputHeight] = useState(275);
  const [isDraggingOutput, setIsDraggingOutput] = useState(false);
  const [leftPanePct, setLeftPanePct] = useState(42);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const rightColRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ y: number; height: number } | null>(null);
  const runAbortRef = useRef<AbortController | null>(null);
  const [revealedHints, setRevealedHints] = useState(() =>
    lesson.exercise.hints.length > 0 ? 1 : 0
  );
  const [result, setResult] = useState<ExtendedExecutionResult | null>(null);
  const [submitBanner, setSubmitBanner] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
    needsAuth?: boolean;
  } | null>(null);

  const testCases = lesson.exercise.test_cases;
  const pedagogy = lesson.pedagogy;
  const isRemoteCompiledLanguage =
    lesson.exercise.language === 'c' ||
    lesson.exercise.language === 'cpp' ||
    lesson.exercise.language === 'java';
  const showCompilerNotice = isRemoteCompiledLanguage && !remoteRunnerConfigured;

  const completedSet = useMemo(() => {
    const set = new Set(completedLessonSlugs);
    if (completed) set.add(lesson.slug);
    return set;
  }, [completedLessonSlugs, completed, lesson.slug]);

  const sortedCourseLessons = useMemo(
    () => [...course.lessons].sort((a, b) => a.sort_order - b.sort_order),
    [course.lessons]
  );

  const testSummary = useMemo(() => {
    const items = result?.testResults ?? [];
    const passed = items.filter((t) => t.passed).length;
    return {
      total: testCases.length,
      passed,
      items,
    };
  }, [result?.testResults, testCases.length]);

  const handleToggleBookmark = async () => {
    const nextState = !bookmarked;
    setBookmarked(nextState);
    setBookmarkBusy(true);
    try {
      const headers = await getClientAuthHeaders();
      const res = await fetch('/api/lessons/meta', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          courseSlug: course.slug,
          lessonSlug: lesson.slug,
          bookmarked: nextState,
        }),
      });
      if (!res.ok) {
        setBookmarked(!nextState);
      }
    } catch {
      setBookmarked(!nextState);
    } finally {
      setBookmarkBusy(false);
    }
  };

  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMove = (e: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((rect.right - e.clientX) / rect.width) * 100;
      setLeftPanePct(Math.min(68, Math.max(25, pct)));
    };

    const handleUp = () => {
      setIsDraggingSplit(false);
    };

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isDraggingSplit]);

  const moduleIndex = Math.max(
    0,
    course.modules.findIndex((m) => m.slug === lesson.module_slug)
  );
  const lessonIndex = Math.max(
    0,
    sortedCourseLessons.findIndex((l) => l.slug === lesson.slug)
  );
  const progressionRatio =
    course.modules.length > 1 ? moduleIndex / (course.modules.length - 1) : 0;
  const stageLabel =
    progressionRatio < 0.34
      ? 'Basic Foundation'
      : progressionRatio < 0.68
        ? 'Intermediate Practice'
        : 'Advanced Mastery';

  useEffect(() => {
    if (!isDraggingOutput) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const deltaY = dragStartRef.current.y - e.clientY;
      const colHeight = rightColRef.current?.clientHeight ?? 760;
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
    const colHeight = rightColRef.current?.clientHeight ?? 760;
    const maxHeight = Math.max(220, colHeight - 210);
    setOutputHeight((h) => {
      const next = e.key === 'ArrowUp' ? h + 24 : h - 24;
      return Math.min(maxHeight, Math.max(140, next));
    });
  }, []);

  useEffect(() => {
    return () => {
      runAbortRef.current?.abort();
    };
  }, []);

  const executeRun = async (stdinOverride?: string) => {
    runAbortRef.current?.abort();
    const controller = new AbortController();
    runAbortRef.current = controller;

    setRunning(true);
    setAttempted(true);
    setSubmitBanner(null);
    try {
      const exec = await executeStudentCode({
        language: lesson.exercise.language,
        code,
        stdin: stdinOverride ?? customStdin,
        testCases,
        signal: controller.signal,
      });
      setResult(exec);
      if (!controller.signal.aborted && exec.runner !== 'remote-api' && exec.runner !== 'unavailable') {
        fetch('/api/logs/execution', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: lesson.exercise.language,
            runner: exec.runner,
            durationMs: Math.round(exec.durationMs || 0),
            status: exec.stderr ? 'runtime_error' : 'success',
          }),
        }).catch(() => {});
      }
      if (exec.stderr) {
        setBottomTab('console');
      } else if (
        exec.testResults &&
        exec.testResults.length > 0 &&
        !exec.stdout &&
        lesson.exercise.language !== 'html' &&
        lesson.exercise.language !== 'css'
      ) {
        setBottomTab('tests');
      }
    } finally {
      if (runAbortRef.current === controller) {
        runAbortRef.current = null;
      }
      setRunning(false);
    }
  };

  const handleStop = () => {
    runAbortRef.current?.abort();
    runAbortRef.current = null;
    setRunning(false);
  };

  const handleRun = async () => {
    const prompts = detectInputPrompts(lesson.exercise.language, code);
    if (prompts.length > 0 && !customStdin.trim()) {
      setBottomTab('console');
      setOutputHeight((h) => Math.max(h, 300));
      setInputPromptModal({
        prompts,
        values: prompts.map(() => ''),
      });
      return;
    }
    await executeRun(customStdin);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setAttempted(true);
    setSubmitBanner(null);
    try {
      const exec = await executeStudentCode({
        language: lesson.exercise.language,
        code,
        stdin: testCases[0]?.input_data ?? '',
        testCases,
      });
      setResult(exec);

      const assertResults: Record<string, boolean> = {};
      testCases.forEach((tc, idx) => {
        if (tc.test_type === 'python_assert' || tc.test_type === 'js_assert') {
          assertResults[tc.id] = Boolean(exec.testResults?.[idx]?.passed);
        }
      });

      const authHeaders = await getClientAuthHeaders();
      const res = await fetch('/api/lessons/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          courseSlug: course.slug,
          lessonSlug: lesson.slug,
          exerciseId: lesson.exercise.id,
          language: lesson.exercise.language,
          sourceCode: code,
          stdout: exec.stdout,
          stderr: exec.stderr,
          durationMs: exec.durationMs,
          assertResults,
          sqlRows: exec.sqlRows,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitBanner({
          type: 'error',
          message: data.error || 'Could not save lesson submission.',
          needsAuth: res.status === 401 || res.status === 403,
        });
        return;
      }

      if (data.passed) {
        setCompleted(true);
        setBottomTab('tests');
        const xpNote = data.xpAwarded > 0 ? ` +${data.xpAwarded} XP earned!` : '';
        const badgeNote =
          Array.isArray(data.unlockedAchievements) && data.unlockedAchievements.length > 0
            ? ` Badge unlocked: ${data.unlockedAchievements.join(', ')}.`
            : '';
        const certNote = data.issuedCertificateCode
          ? ` Certificate issued (${data.issuedCertificateCode})!`
          : '';
        setSubmitBanner({
          type: 'success',
          message: `All test cases passed!${xpNote}${badgeNote}${certNote}`,
        });
      } else {
        setBottomTab('tests');
        setSubmitBanner({
          type: 'info',
          message:
            'Submission recorded, but some test cases did not pass yet. Review Test Cases or flip for a Hint.',
        });
      }
    } catch (err) {
      setSubmitBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Network error submitting exercise.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCode(lesson.exercise.starter_code);
    setCustomStdin(lesson.exercise.test_cases[0]?.input_data ?? '');
    setInputPromptModal(null);
    setResult(null);
    setSubmitBanner(null);
  };

  const handleLoadExample = () => {
    setCode(lesson.example_code);
    setResult(null);
    setSubmitBanner({
      type: 'info',
      message: 'Loaded lesson example code into the editor. Click Reset anytime to return to exercise starter code.',
    });
  };

  const handleLoadChallenge = () => {
    if (!pedagogy?.challenge_problem) return;
    setCode(pedagogy.challenge_problem.starter_code);
    setResult(null);
    setSubmitBanner({
      type: 'info',
      message: `Loaded challenge: ${pedagogy.challenge_problem.title}. Click Reset anytime to return to the graded exercise.`,
    });
  };

  const isHtmlPreview =
    lesson.exercise.language === 'html' || lesson.exercise.language === 'css';
  const htmlPreviewSrcDoc =
    lesson.exercise.language === 'css'
      ? `<!doctype html><html><head><style>${code}</style></head><body><div class="card"><h1>Styled Preview</h1><p>Edit CSS in the editor to update this preview.</p></div></body></html>`
      : code;

  return (
    <div className="flex min-h-screen w-full flex-col bg-bg-primary text-text-primary lg:h-screen lg:overflow-hidden">
      {/* Compact Full-Screen IDE Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-secondary/95 px-4 py-2.5 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-expanded={sidebarOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-indigo-400/50 hover:text-text-primary"
          >
            <PanelLeft className="h-3.5 w-3.5 text-text-heading" />
            <span className="hidden sm:inline">
              Lessons ({completedSet.size}/{course.lessons.length})
            </span>
          </button>

          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-primary transition hover:border-border-strong"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{course.title}</span>
            <span className="md:hidden">Course</span>
          </Link>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-text-heading sm:text-base">
                {lesson.title}
              </h1>
              <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-[11px] font-medium capitalize text-text-heading">
                {lesson.difficulty}
              </span>
              <span className="rounded-md border border-[#C5CA84]/40 bg-[#FEF7E6] px-2 py-0.5 text-[11px] font-medium text-[#9A6700]">
                +{lesson.xp_reward + lesson.exercise.xp_reward} XP
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bookmarkBusy}
            onClick={handleToggleBookmark}
            aria-pressed={bookmarked}
            title={bookmarked ? 'Remove lesson bookmark' : 'Bookmark lesson for quick review'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              bookmarked
                ? 'border-[#C5CA84] bg-[#FEF7E6] text-[#9A6700]'
                : 'border-border-subtle bg-bg-elevated text-text-primary hover:border-border-strong'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{bookmarked ? 'Saved' : 'Save'}</span>
          </button>

          {completed ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#DBE3E9] px-2.5 py-1 text-xs font-semibold text-[#2D6BA3]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </span>
          ) : (
            <span className="rounded-md border border-border-subtle bg-bg-primary px-2.5 py-1 text-xs text-text-muted">
              In Progress
            </span>
          )}

          {completed && nextLesson ? (
            <Link
              href={`/courses/${course.slug}/lessons/${nextLesson.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#215382]"
            >
              Continue: {nextLesson.title}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : completed ? (
            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#215382]"
            >
              <Award className="h-3.5 w-3.5" />
              Course Overview
            </Link>
          ) : null}
        </div>
      </header>

      {/* Main Adjustable Split Workspace (+ Optional Lesson Curriculum Sidebar Drawer) */}
      <div
        ref={splitContainerRef}
        className="relative flex min-h-0 flex-1 flex-col lg:flex-row-reverse"
      >
        {sidebarOpen && (
          <aside
            aria-label="Course curriculum navigation"
            className="absolute inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-border-subtle bg-bg-secondary shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                  Syllabus Navigator
                </p>
                <p className="text-[11px] text-text-muted">
                  {completedSet.size} of {course.lessons.length} completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close lesson sidebar"
                className="rounded-lg p-1 text-text-muted hover:bg-bg-elevated hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-3">
              {course.modules.map((mod) => {
                const modLessons = sortedCourseLessons.filter(
                  (l) => l.module_slug === mod.slug
                );
                return (
                  <div key={mod.slug}>
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      {mod.title}
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {modLessons.map((item) => {
                        const isCurrent = item.slug === lesson.slug;
                        const isDone = completedSet.has(item.slug);
                        return (
                          <li key={item.slug}>
                            <Link
                              href={`/courses/${course.slug}/lessons/${item.slug}`}
                              onClick={() => setSidebarOpen(false)}
                              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition ${
                                isCurrent
                                  ? 'border border-[#2D6BA3] bg-[#DBE3E9] font-semibold text-[#2D6BA3] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                                  : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2D6BA3] dark:text-emerald-400" />
                              ) : (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-border-strong" />
                              )}
                              <span className="truncate">{item.title}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* LEFT PANE: Full-Height 12-Part Interactive Lesson Card + Flip Mode for Hint */}
        <section
          aria-label="Concept and task workspace"
          style={{ width: `${leftPanePct}%` }}
          className="flex min-h-[500px] w-full shrink-0 flex-col border-b border-border-subtle bg-bg-secondary/35 max-lg:!w-full lg:min-h-0 lg:border-b-0"
        >
          {/* Concept & Task Bar with Flip Mode Toggle */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated/90 px-4 py-2.5">
            <div className="flex items-center gap-2">
              {isFlipped ? (
                <>
                  <Lightbulb className="h-4 w-4 text-[#9A6700] dark:text-amber-300" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#9A6700] dark:text-amber-300">
                    Hint &amp; Walkthrough Mode
                  </span>
                </>
              ) : (
                <>
                  <BookOpen className="h-4 w-4 text-[#2D6BA3] dark:text-[#4ADE80]" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-primary">
                    Interactive Lesson &amp; Task
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              aria-pressed={isFlipped}
              aria-label={isFlipped ? 'Back to concept and task' : 'Show hint'}
              title={isFlipped ? 'Back to task' : 'Show hints & walkthrough'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                isFlipped
                  ? 'border border-[#2D6BA3]/30 bg-[#DBE3E9] text-[#2D6BA3] hover:bg-[#CFDCE5]'
                  : 'border border-[#C5CA84]/40 bg-[#FEF7E6] text-[#9A6700] hover:bg-[#FDECC8]'
              }`}
            >
              {isFlipped ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Task</span>
                </>
              ) : (
                <Lightbulb className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* 3D Flip Card Stage */}
          <div
            className="relative min-h-0 flex-1 overflow-hidden"
            style={{ perspective: '1400px' }}
          >
            <div
              className="relative h-full w-full"
              style={{
                transformStyle: 'preserve-3d',
                transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              }}
            >
              {/* FRONT FACE: 12-Part Rich Lesson Experience */}
              <div
                aria-hidden={isFlipped}
                className={`absolute inset-0 space-y-4 overflow-y-auto p-4 sm:p-5 ${
                  isFlipped ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{ backfaceVisibility: 'hidden' }}
              >
                <CourseArtwork
                  category={course.category}
                  title={course.title}
                  language={lesson.exercise.language}
                  compact
                />

                {/* Structured Basic-to-Advanced Learning Guidance */}
                <div className="rounded-xl border border-[#C6DAEB] bg-[#F2F8FD] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#1E4B73]">
                      Module {moduleIndex + 1} of {course.modules.length} · Lesson {lessonIndex + 1} of {sortedCourseLessons.length}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#3583C6] border border-[#C6DAEB]">
                      {stageLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-[#4F606E]">
                    Study Path: 1. Read Concept → 2. Review Diagram → 3. Trace Code → 4. Run &amp; Test → 5. Submit for XP
                  </p>
                </div>

                {pedagogy ? (
                  <>
                    {/* 1. What You Will Learn */}
                    <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                      <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-heading">
                        <ListChecks className="h-3.5 w-3.5 text-[#2D6BA3]" />
                        1. What You Will Learn
                      </h2>
                      <ul className="mt-2 space-y-1 text-xs text-text-secondary">
                        {pedagogy.what_you_will_learn.map((goal, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2D6BA3]" />
                            <span>{goal}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* 2. Concept in Simple English */}
                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-heading">
                        <BookOpen className="h-3.5 w-3.5" />
                        2. Concept in Simple English
                      </div>
                      <p className="mb-3 rounded-lg border border-border-subtle bg-bg-elevated p-3 text-xs leading-relaxed text-text-primary">
                        {pedagogy.simple_explanation}
                      </p>
                      <SimpleMarkdown content={lesson.content_markdown} />
                    </div>

                    {/* 3. Real-Life Example */}
                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#245FA6]">
                        3. Real-Life Example: {pedagogy.real_life_example.scenario}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                        {pedagogy.real_life_example.story}
                      </p>
                      <p className="mt-2 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-[11px] text-text-primary">
                        <strong className="text-text-heading">Code Connection: </strong>
                        {pedagogy.real_life_example.code_connection}
                      </p>
                    </div>

                    {/* 4. Visual Diagrams, Variable Boxes & Tracing Table */}
                    <LessonVisualDiagrams
                      visualDiagram={pedagogy.visual_diagram}
                      variableBoxes={pedagogy.variable_boxes}
                      traceTable={pedagogy.trace_table}
                    />

                    {/* 5. Practical Example, Code Walkthrough, Expected Output & Try Modifying */}
                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-heading">
                          <Code2 className="h-3.5 w-3.5" />
                          5. Worked Example &amp; Line Walkthrough
                        </span>
                        <button
                          type="button"
                          onClick={handleLoadExample}
                          className="rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-1 text-[11px] font-medium text-text-heading hover:border-border-strong"
                        >
                          Try Example in Editor
                        </button>
                      </div>

                      <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-[#131C18] p-3 font-mono text-xs leading-relaxed text-[#E2E8F0]">
                        <code>{lesson.example_code}</code>
                      </pre>
                      <p className="text-xs leading-relaxed text-text-secondary">
                        {lesson.example_explanation}
                      </p>

                      {pedagogy.code_walkthrough.length > 0 && (
                        <div className="space-y-1.5 rounded-lg border border-border-subtle bg-bg-primary p-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                            Line-by-Line Walkthrough
                          </p>
                          {pedagogy.code_walkthrough.map((step, idx) => (
                            <div key={idx} className="text-xs">
                              <code className="font-mono font-semibold text-text-heading">
                                {step.line}
                              </code>
                              <p className="text-[11px] text-text-secondary">→ {step.explanation}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2D6BA3]">
                          Expected Example Output
                        </p>
                        <pre className="mt-1 overflow-x-auto rounded-lg border border-border-subtle bg-[#131C18] p-2.5 font-mono text-[11px] text-[#4ADE80]">
                          {pedagogy.expected_output}
                        </pre>
                      </div>

                      {pedagogy.suggested_modifications.length > 0 && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-text-heading">
                            Suggested Modifications to Experiment With
                          </p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-text-secondary">
                            {pedagogy.suggested_modifications.map((mod, idx) => (
                              <li key={idx}>{mod}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-heading">
                        <BookOpen className="h-3.5 w-3.5" />
                        Concept Explanation
                      </div>
                      <p className="mb-3 text-xs font-medium text-text-secondary">
                        {lesson.concept_summary}
                      </p>
                      <SimpleMarkdown content={lesson.content_markdown} />
                    </div>

                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-heading">
                        <Code2 className="h-3.5 w-3.5" />
                        Worked Example
                      </div>
                      <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-[#131C18] p-3 font-mono text-xs leading-relaxed text-[#E2E8F0]">
                        <code>{lesson.example_code}</code>
                      </pre>
                      <p className="mt-2.5 text-xs leading-relaxed text-text-secondary">
                        {lesson.example_explanation}
                      </p>
                    </div>
                  </>
                )}

                {/* Try It Yourself: Graded Exercise Task */}
                <div className="rounded-lg border border-[#2D6BA3]/35 bg-bg-elevated p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-heading">
                      Your Task: {lesson.exercise.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsFlipped(true)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#C5CA84]/50 bg-[#FEF7E6] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6700] transition hover:bg-[#FCEFD2]"
                    >
                      <Lightbulb className="h-3 w-3" />
                      Need a Hint?
                    </button>
                  </div>
                  <SimpleMarkdown content={lesson.exercise.prompt_markdown} />
                </div>

                {pedagogy && (
                  <>
                    {/* Common Mistakes */}
                    {pedagogy.common_mistakes.length > 0 && (
                      <div className="rounded-lg border border-[#9A6700]/30 bg-bg-secondary p-4">
                        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#9A6700]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Common Beginner Mistakes &amp; Fixes
                        </h3>
                        <div className="mt-2.5 space-y-2.5">
                          {pedagogy.common_mistakes.map((mistake, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-border-subtle bg-bg-primary p-3 text-xs"
                            >
                              <p className="font-mono text-[#B42318]">Avoid: {mistake.wrong}</p>
                              <p className="mt-1 text-text-secondary">Why: {mistake.why}</p>
                              <p className="mt-1 font-medium text-[#2D6BA3]">Fix: {mistake.fix}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Quiz */}
                    <QuickQuizWidget
                      courseSlug={course.slug}
                      lessonSlug={lesson.slug}
                      questions={pedagogy.quick_quiz}
                      initialBestScore={initialQuizScore}
                    />

                    {/* Challenge Problem */}
                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-heading">
                          <Trophy className="h-3.5 w-3.5 text-[#6A7830]" />
                          Challenge: {pedagogy.challenge_problem.title}
                        </span>
                        <button
                          type="button"
                          onClick={handleLoadChallenge}
                          className="rounded-md bg-[#2D6BA3] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#215382]"
                        >
                          Load Challenge in Editor
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-text-secondary">
                        {pedagogy.challenge_problem.prompt}
                      </p>
                      <p className="mt-1.5 text-[11px] text-text-muted">
                        Hint: {pedagogy.challenge_problem.expected_hint}
                      </p>
                    </div>

                    {/* Lesson Summary */}
                    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#2D6BA3]">
                        Lesson Summary
                      </h3>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-text-secondary">
                        {pedagogy.summary_points.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>

              {/* BACK FACE (FLIPPED): Step-by-Step Hints & Solution Walkthrough */}
              <div
                aria-hidden={!isFlipped}
                className={`absolute inset-0 space-y-4 overflow-y-auto bg-bg-secondary/60 p-4 sm:p-5 ${
                  isFlipped ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
              >
                {/* Progressive Hints */}
                <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#9A6700] dark:text-amber-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Step-by-Step Hints
                    </span>
                    <span className="text-[11px] text-text-muted">
                      {revealedHints}/{lesson.exercise.hints.length} shown
                    </span>
                  </div>

                  {lesson.exercise.hints.length === 0 ? (
                    <p className="text-xs text-text-muted">
                      No static hints available for this exercise.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {lesson.exercise.hints.slice(0, revealedHints).map((hint, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[#C5CA84]/30 bg-[#FEF7E6] p-3 text-xs leading-relaxed text-text-primary dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100"
                        >
                          <span className="font-semibold text-[#9A6700] dark:text-amber-300">Hint #{idx + 1}:</span>{' '}
                          {hint}
                        </div>
                      ))}

                      {revealedHints < lesson.exercise.hints.length && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((n) =>
                              Math.min(lesson.exercise.hints.length, n + 1)
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5CA84]/40 bg-[#FEF7E6] px-3 py-1.5 text-xs font-medium text-[#9A6700] transition hover:bg-[#FDECC8] dark:border-amber-400/35 dark:bg-amber-500/10 dark:text-amber-300"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Reveal Next Hint ({revealedHints}/{lesson.exercise.hints.length})
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Solution Walkthrough (after attempt) */}
                <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#2D6BA3] dark:text-emerald-300">
                      Solution Walkthrough
                    </span>
                    {!attempted && (
                      <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-[11px] text-text-muted">
                        Run or Submit once to unlock
                      </span>
                    )}
                  </div>

                  {attempted ? (
                    <div className="space-y-2.5">
                      <p className="text-xs leading-relaxed text-text-secondary">
                        {lesson.exercise.solution_explanation}
                      </p>
                      <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#131C18] p-3 font-mono text-xs text-[#4ADE80]">
                        <code>{lesson.exercise.solution_code}</code>
                      </pre>
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted">
                      Try running your solution at least once first — the full explanation unlocks automatically afterward.
                    </p>
                  )}
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* Adjustable Vertical Split-Pane Handle (Desktop) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize lesson and terminal panels"
          aria-valuemin={25}
          aria-valuemax={68}
          aria-valuenow={Math.round(leftPanePct)}
          tabIndex={0}
          onPointerDown={(e) => {
            e.preventDefault();
            setIsDraggingSplit(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setLeftPanePct((p) => Math.max(25, p - 2));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              setLeftPanePct((p) => Math.min(68, p + 2));
            }
          }}
          onDoubleClick={() => setLeftPanePct(42)}
          title="Drag left or right to adjust terminal width (double-click to reset)"
          className={`group hidden w-2 shrink-0 cursor-col-resize touch-none items-center justify-center border-x border-[#C5D6E4] transition-colors lg:flex ${
            isDraggingSplit ? 'bg-[#5BA8E2]' : 'bg-[#DCE8F3] hover:bg-[#BFD6EA]'
          }`}
        >
          <span
            className={`h-14 w-0.5 rounded-full transition-colors ${
              isDraggingSplit ? 'bg-white' : 'bg-[#6F95B3] group-hover:bg-[#3583C6]'
            }`}
          />
        </div>

        {/* RIGHT PANE: Unified Code Editor + Adjustable Output Console / Test Cases / Flowchart */}
        <section
          ref={rightColRef}
          aria-label="Code editor and execution terminal"
          className="flex min-h-[560px] min-w-0 flex-1 flex-col bg-bg-primary lg:min-h-0"
        >
          {/* Editor Action Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-secondary px-4 py-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-border-subtle bg-[#DBE3E9] px-2 py-0.5 font-mono text-xs font-semibold uppercase text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300">
                {lesson.exercise.language}
              </span>
              <span className="hidden text-xs text-text-muted sm:inline">
                Shortcut: Ctrl/Cmd + Enter to run
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-slate-500 hover:text-text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>

              {running && (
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
                disabled={running || submitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B8B5] px-3.5 py-1.5 text-xs font-semibold text-[#2B1918] transition hover:bg-[#EAA4A0] disabled:opacity-50"
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                Run Code
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={running || submitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3A566B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2F4759] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Submit Code
              </button>
            </div>
          </div>

          {showCompilerNotice && (
            <div className="shrink-0 border-b border-[#9A6700]/25 bg-[#FEF7E6] px-4 py-2 text-[11px] text-[#9A6700] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <strong>Isolated C Compiler Sandbox Required:</strong> Set{' '}
              <code>CODE_EXECUTION_API_URL</code> (e.g., <code>http://127.0.0.1:5000</code> for
              Compiler12) in <code>.env.local</code> and start the Docker sandbox to compile real
              C code safely. We never fake C compiler results—use the <strong>Flowchart</strong>{' '}
              visualizer, Walkthrough &amp; Quiz while unconfigured.
            </div>
          )}

          {/* Submission Status Banner */}
          {submitBanner && (
            <div
              role="status"
              className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs font-medium ${
                submitBanner.type === 'success'
                  ? 'border-[#2D6BA3]/30 bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                  : submitBanner.type === 'info'
                    ? 'border-[#9A6700]/30 bg-[#FEF7E6] text-[#9A6700] dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200'
                    : 'border-[#B42318]/30 bg-[#FEECEC] text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
              }`}
            >
              <span>{submitBanner.message}</span>
              {submitBanner.needsAuth && (
                <Link
                  href={`/login?next=/courses/${course.slug}/lessons/${lesson.slug}`}
                  className="rounded-md bg-[#B42318] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#911C13]"
                >
                  Sign In Again
                </Link>
              )}
            </div>
          )}

          {/* Unified Editor + Adjustable Output Terminal Container */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#FAF9F7]">
            {/* Interactive Code Editor (Full Remaining Height) */}
            <div className="min-h-[160px] flex-1">
              <CodeEditor
                language={lesson.exercise.language}
                value={code}
                onChange={setCode}
                onRunShortcut={handleRun}
                highlightedLine={highlightedLine}
                height="100%"
                frameless
              />
            </div>

            {/* Draggable Splitter Between Code Editor & Output Terminal */}
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize output terminal panel"
              aria-valuemin={140}
              aria-valuenow={Math.round(outputHeight)}
              tabIndex={0}
              onPointerDown={handleOutputResizeStart}
              onKeyDown={handleOutputResizeKey}
              onDoubleClick={() => setOutputHeight(275)}
              title="Drag up or down to resize output terminal (double-click to reset)"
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

            {/* Bottom Output Terminal, Test Cases & Live Execution Flowchart */}
            <div
              style={{ height: `${outputHeight}px` }}
              className="flex shrink-0 flex-col bg-[#7C9BAE] text-[#F4F8FB]"
            >
            <div className="flex items-center justify-between border-b border-white/25 bg-[#6E8EA3] px-4 py-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBottomTab('console')}
                  className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                    bottomTab === 'console'
                      ? 'border-[#F2B8B5] bg-white/15 text-white'
                      : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {isHtmlPreview ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <Terminal className="h-3.5 w-3.5" />
                  )}
                  {isHtmlPreview ? 'Live Preview' : 'Terminal'}
                </button>

                <button
                  type="button"
                  onClick={() => setBottomTab('tests')}
                  className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                    bottomTab === 'tests'
                      ? 'border-[#F2B8B5] bg-white/15 text-white'
                      : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Test Cases
                  {result?.testResults ? (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        testSummary.passed === testSummary.total
                          ? 'bg-[#3C7A5B] text-white'
                          : 'bg-[#A66E36] text-white'
                      }`}
                    >
                      {testSummary.passed}/{testSummary.total}
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#E3EFF6]">({testSummary.total})</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setBottomTab('flowchart')}
                  className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                    bottomTab === 'flowchart'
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
                    setBottomTab('visualizer');
                    setOutputHeight((h) => Math.max(h, 420));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                    bottomTab === 'visualizer'
                      ? 'border-[#F2B8B5] bg-white/15 text-white'
                      : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Play className="h-3 w-3" />
                  Visualizer
                </button>
              </div>

              {result && (
                <span className="font-mono text-[11px] text-[#E3EFF6]">
                  {result.runner} · {result.durationMs}ms
                </span>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
              {bottomTab === 'console' ? (
                <div className="space-y-3">
                  {lesson.exercise.language !== 'html' &&
                    lesson.exercise.language !== 'css' &&
                    lesson.exercise.language !== 'sql' && (
                      <div className="rounded-lg border border-white/20 bg-[#628094]/80 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#DCEAF2]">
                            Custom Input (stdin)
                          </span>
                          <div className="flex items-center gap-2">
                            {customStdin.trim() && (
                              <button
                                type="button"
                                onClick={() => setCustomStdin('')}
                                className="text-[11px] font-medium text-[#FFE0DD] hover:underline"
                              >
                                Clear
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setShowStdinBox((v) => !v)}
                              className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/25"
                            >
                              {showStdinBox ? 'Hide' : customStdin ? 'Edit Input' : 'Add Input'}
                            </button>
                          </div>
                        </div>
                        {showStdinBox && (
                          <div className="mt-2">
                            <textarea
                              rows={2}
                              value={customStdin}
                              onChange={(e) => setCustomStdin(e.target.value)}
                              placeholder="Enter input lines for input() / scanf() — one line per prompt (e.g. 5↵10)"
                              className="w-full rounded-md border border-white/25 bg-[#536E81] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    )}

                  {inputPromptModal && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const nextStdin = inputPromptModal.values.join('\n');
                        setCustomStdin(nextStdin);
                        setShowStdinBox(true);
                        setInputPromptModal(null);
                        executeRun(nextStdin);
                      }}
                      className="rounded-lg border border-[#F2B8B5]/60 bg-[#5C788B] p-3 text-xs text-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#FFE0DD]">
                          Your program reads input() — enter values below:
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
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#3583C6] px-3.5 py-1 text-[11px] font-semibold text-white hover:brightness-110"
                        >
                          <Play className="h-3 w-3" /> Run with Input
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInputPromptModal(null);
                            executeRun('');
                          }}
                          className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-medium text-[#E8F2F8] hover:bg-white/10"
                        >
                          Run Empty
                        </button>
                      </div>
                    </form>
                  )}

                  {isHtmlPreview && (
                    <div className="overflow-hidden rounded-lg border border-white/30 bg-white">
                      <iframe
                        title="Sandboxed HTML Preview"
                        sandbox=""
                        srcDoc={htmlPreviewSrcDoc}
                        className="h-44 w-full border-0"
                      />
                    </div>
                  )}

                  {!result ? (
                    <div className="space-y-1.5">
                      <p className="font-mono text-xs text-[#E8F2F8]">
                        $ Click <span className="font-semibold text-[#FFE0DD]">Run Code</span> to
                        execute your solution or{' '}
                        <span className="font-semibold text-[#CFF5D8]">Submit Code</span> to evaluate
                        test cases and record XP.
                      </p>
                      <p className="text-[11px] text-[#DCEAF2]">
                        {LANGUAGE_RUNTIME_BADGES[lesson.exercise.language]}
                      </p>
                    </div>
                  ) : (
                    <>
                      {result.stdout && (
                        <div className="space-y-2">
                          <pre className="whitespace-pre-wrap rounded-lg border border-white/25 bg-[#628094] p-3 font-mono text-xs text-[#F5FAF8]">
                            {result.stdout}
                          </pre>
                          {testCases[0]?.expected_output &&
                            testCases[0].test_type === 'stdout_exact' && (
                              <div className="rounded-lg border border-white/25 bg-[#628094] px-3 py-2 text-[11px] text-[#E9F2F7]">
                                <span className="font-semibold text-[#DCEAF2]">
                                  Expected Exercise Output:{' '}
                                </span>
                                <code className="font-mono text-[#CFF5D8]">
                                  {testCases[0].expected_output}
                                </code>
                              </div>
                            )}
                        </div>
                      )}
                      {result.stderr && (
                        <div className="space-y-2">
                          <pre className="whitespace-pre-wrap rounded-lg border border-[#F2B8B5]/60 bg-[#7A4E52] p-3 font-mono text-xs text-[#FFE9E7]">
                            {result.stderr}
                          </pre>
                          {result.friendlyHint && (
                            <div className="flex items-start gap-2 rounded-lg border border-[#E8EFC2]/50 bg-[#4E6950] px-3 py-2 text-xs text-[#F5F9EB]">
                              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8EFC2]" />
                              <span>{result.friendlyHint}</span>
                            </div>
                          )}
                        </div>
                      )}
                      {result.sqlRows && result.sqlRows.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-white/25 bg-[#628094] p-2">
                          <table className="w-full text-left font-mono text-xs">
                            <thead>
                              <tr className="border-b border-white/25 text-[#FFFFFF]">
                                {result.sqlRows[0].columns.map((col) => (
                                  <th key={col} className="px-2 py-1">
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {result.sqlRows[0].values.slice(0, 12).map((row, rIdx) => (
                                <tr key={rIdx} className="border-b border-white/15">
                                  {row.map((val, cIdx) => (
                                    <td key={cIdx} className="px-2 py-1 text-[#EEF5F9]">
                                      {String(val)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {!result.stdout && !result.stderr && !isHtmlPreview && (
                        <p className="font-mono text-xs text-[#E8F2F8]">
                          (Program finished with no stdout output)
                        </p>
                      )}
                    </>
                  )}
                </div>
              ) : bottomTab === 'tests' ? (
                <div className="space-y-2">
                  {testCases.map((tc, idx) => {
                    const tr = result?.testResults?.[idx];
                    return (
                      <div
                        key={tc.id}
                        className={`rounded-lg border px-3 py-2 text-xs ${
                          tr
                            ? tr.passed
                              ? 'border-[#B8E6C6]/60 bg-[#4E7A67]'
                              : 'border-[#F2B8B5]/60 bg-[#7A4E52]'
                            : 'border-white/25 bg-[#628094]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-white">{tc.label}</span>
                          {tr ? (
                            tr.passed ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#D6FFE1]">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#FFE0DD]">
                                <XCircle className="h-3.5 w-3.5" /> Failed
                              </span>
                            )
                          ) : (
                            <span className="text-[11px] text-[#E3EFF6]">Pending</span>
                          )}
                        </div>
                        {tr && !tr.passed && (
                          <div className="mt-1.5 space-y-0.5 font-mono text-[11px] text-[#F5ECEB]">
                            {tr.expected && (
                              <p>
                                <span className="text-[#E3D1CF]">Expected:</span> {tr.expected}
                              </p>
                            )}
                            {tr.actual && (
                              <p>
                                <span className="text-[#E3D1CF]">Actual:</span> {tr.actual}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : bottomTab === 'visualizer' ? (
                <div className="h-full min-h-[280px]">
                  <TerminalVisualizerPanel
                    language={lesson.exercise.language}
                    code={code}
                    stdin={customStdin}
                    onHighlightLine={setHighlightedLine}
                    onClose={() => setBottomTab('console')}
                  />
                </div>
              ) : (
                <div className="rounded-lg bg-[#FAF9F7] p-2 text-[#1E293B]">
                  <CodeVisualizerPane
                    language={lesson.exercise.language}
                    code={code}
                    execResult={result}
                    onSelectLine={setHighlightedLine}
                  />
                </div>
              )}
            </div>
          </div>
          </div>
        </section>
      </div>
    </div>
  );
}
