'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Github,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Terminal,
  X,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { CodeEditor } from '@/components/coding/CodeEditor';
import { CodeVisualizerPane } from '@/components/playground/CodeVisualizerPane';
import { TerminalVisualizerPanel } from '@/components/playground/TerminalVisualizerPanel';
import { BEGINNER_PROJECT_ENRICHMENTS } from '@/data/projects-beginner';
import { detectInputPrompts } from '@/lib/execution/input-prompts';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import type { ProjectDefinition } from '@/types/database';

type BottomTab = 'terminal' | 'flowchart' | 'visualizer';

export function ProjectWorkspaceClient({
  project,
  initialCode,
  initialReflection,
  initialCompletedMilestones,
  initialStatus,
}: {
  project: ProjectDefinition;
  initialCode: string;
  initialReflection: string;
  initialCompletedMilestones: string[];
  initialStatus: string;
}) {
  const [code, setCode] = useState(initialCode || project.starter_code);
  const [stdin, setStdin] = useState('');
  const [inputPromptModal, setInputPromptModal] = useState<{
    prompts: string[];
    values: string[];
  } | null>(null);
  const [reflection, setReflection] = useState(initialReflection);
  const [completedMilestones, setCompletedMilestones] = useState<string[]>(
    initialCompletedMilestones
  );
  const [status, setStatus] = useState(initialStatus);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [execResult, setExecResult] = useState<ExtendedExecutionResult | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [bottomTab, setBottomTab] = useState<BottomTab>('terminal');
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [outputHeight, setOutputHeight] = useState(260);
  const [isDraggingOutput, setIsDraggingOutput] = useState(false);
  const [leftPanePct, setLeftPanePct] = useState(42);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const rightColRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ y: number; height: number } | null>(null);
  const runAbortRef = useRef<AbortController | null>(null);

  const enriched = BEGINNER_PROJECT_ENRICHMENTS[project.slug];
  const problemStatement = project.problem_statement ?? enriched?.problem_statement;
  const requirements = project.requirements ?? enriched?.requirements;
  const stepPlan = project.step_plan ?? enriched?.step_plan;
  const flowchartSteps = project.flowchart_steps ?? enriched?.flowchart_steps;
  const lineExplanations = project.line_explanations ?? enriched?.line_explanations;
  const sampleIo = project.sample_io ?? enriched?.sample_io;
  const extensionChallenges = project.extension_challenges ?? enriched?.extension_challenges;

  const defaultExt =
    project.language === 'python'
      ? 'py'
      : project.language === 'c'
        ? 'c'
        : project.language === 'java'
          ? 'java'
          : project.language === 'html'
            ? 'html'
            : 'txt';
  const defaultFileName =
    project.language === 'java'
      ? 'Main.java'
      : `${project.slug.replace(/-/g, '_')}.${defaultExt}`;

  const [showGithubModal, setShowGithubModal] = useState(false);
  const [ghRepo, setGhRepo] = useState('');
  const [ghBranch, setGhBranch] = useState('main');
  const [ghPath, setGhPath] = useState(defaultFileName);
  const [ghToken, setGhToken] = useState('');
  const [ghMessage, setGhMessage] = useState(`feat: add ${project.title}`);
  const [ghPushing, setGhPushing] = useState(false);
  const [ghStatus, setGhStatus] = useState<{ ok: boolean; msg: string; url?: string } | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    if (!isDraggingOutput) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const deltaY = dragStartRef.current.y - e.clientY;
      const colHeight = rightColRef.current?.clientHeight ?? 760;
      const maxHeight = Math.max(220, colHeight - 190);
      setOutputHeight(Math.min(maxHeight, Math.max(140, dragStartRef.current.height + deltaY)));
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

  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMove = (e: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPanePct(Math.min(68, Math.max(25, pct)));
    };

    const handleUp = () => setIsDraggingSplit(false);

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

  const handleOutputResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      dragStartRef.current = { y: e.clientY, height: outputHeight };
      setIsDraggingOutput(true);
    },
    [outputHeight]
  );

  const toggleMilestone = (key: string) => {
    setCompletedMilestones((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  useEffect(() => {
    return () => {
      runAbortRef.current?.abort();
    };
  }, []);

  const executeProjectRun = useCallback(
    async (stdinOverride?: string) => {
      runAbortRef.current?.abort();
      const controller = new AbortController();
      runAbortRef.current = controller;

      setRunning(true);
      setBottomTab('terminal');
      try {
        const res = await executeStudentCode({
          language: project.language,
          code,
          stdin: stdinOverride ?? stdin,
          signal: controller.signal,
        });
        setExecResult(res);
      } finally {
        if (runAbortRef.current === controller) {
          runAbortRef.current = null;
        }
        setRunning(false);
      }
    },
    [project.language, code, stdin]
  );

  const handleRun = useCallback(async () => {
    const prompts = detectInputPrompts(project.language, code);
    if (prompts.length > 0 && !stdin.trim()) {
      setBottomTab('terminal');
      setOutputHeight((h) => Math.max(h, 300));
      setInputPromptModal({
        prompts,
        values: prompts.map(() => ''),
      });
      return;
    }
    setInputPromptModal(null);
    await executeProjectRun(stdin);
  }, [project.language, code, stdin, executeProjectRun]);

  const handleStop = useCallback(() => {
    runAbortRef.current?.abort();
    runAbortRef.current = null;
    setRunning(false);
  }, []);

  const handleDownloadFile = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setSaveFeedback(`Downloaded ${defaultFileName} to your device.`);
  };

  const handlePushToGitHub = async () => {
    const repo = ghRepo
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/\/$/, '');
    const filePath = ghPath.trim().replace(/^\/+/, '');
    if (!repo.includes('/')) {
      setGhStatus({ ok: false, msg: 'Enter repository as owner/repo (e.g., yourname/coding-projects).' });
      return;
    }
    if (!filePath) {
      setGhStatus({ ok: false, msg: 'Enter a valid file path (e.g., Main.java or calculator.py).' });
      return;
    }
    if (!ghToken.trim()) {
      setGhStatus({ ok: false, msg: 'Paste a GitHub Personal Access Token (repo scope) to push directly.' });
      return;
    }

    setGhPushing(true);
    setGhStatus(null);
    try {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
      const headers = {
        Authorization: `Bearer ${ghToken.trim()}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      };

      let sha: string | undefined;
      const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(ghBranch.trim() || 'main')}`, {
        headers,
      });
      if (checkRes.ok) {
        const existing = (await checkRes.json()) as { sha?: string };
        sha = existing.sha;
      }

      const bytes = new TextEncoder().encode(code);
      let binary = '';
      for (const b of bytes) binary += String.fromCharCode(b);
      const base64Content = btoa(binary);

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: ghMessage.trim() || `Add ${filePath}`,
          content: base64Content,
          branch: ghBranch.trim() || 'main',
          ...(sha ? { sha } : {}),
        }),
      });
      const payload = (await putRes.json()) as {
        message?: string;
        content?: { html_url?: string };
      };
      if (!putRes.ok) {
        setGhStatus({
          ok: false,
          msg: payload.message || `GitHub API returned HTTP ${putRes.status}. Check repo & token permissions.`,
        });
      } else {
        setGhStatus({
          ok: true,
          msg: sha ? `Updated ${filePath} in ${repo}!` : `Pushed ${filePath} to ${repo}!`,
          url: payload.content?.html_url,
        });
      }
    } catch {
      setGhStatus({ ok: false, msg: 'Network error contacting GitHub API.' });
    } finally {
      setGhPushing(false);
    }
  };

  const gitCliSnippet = `git init\ngit add ${ghPath || defaultFileName}\ngit commit -m "${ghMessage || `Add ${project.title}`}"\ngit branch -M ${ghBranch || 'main'}\ngit remote add origin https://github.com/${ghRepo.trim() || '<your-username>/<your-repo>'}.git\ngit push -u origin ${ghBranch || 'main'}`;

  const handleSaveProgress = async () => {
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectSlug: project.slug,
          workspaceCode: code,
          reflectionNotes: reflection,
          completedMilestones,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveFeedback(data.error || 'Failed to save project.');
      } else {
        setStatus(data.status);
        if (data.requiresReflectionHint) {
          setSaveFeedback(data.requiresReflectionHint);
        } else if (data.status === 'completed') {
          setSaveFeedback(
            data.xpAwarded > 0
              ? `Project completed! +${data.xpAwarded} XP awarded.`
              : 'Project saved as completed!'
          );
        } else {
          setSaveFeedback('Project workspace & milestones saved.');
        }
      }
    } catch {
      setSaveFeedback('Network error saving project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-bg-primary text-text-primary lg:h-screen lg:overflow-hidden">
      {/* Full-Screen Project Studio Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-secondary px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/projects"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-subtle bg-bg-subtle px-3 py-1 text-xs font-medium text-text-secondary hover:text-text-heading"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Projects</span>
          </Link>
          <AcademyLogo size={26} showWordmark={false} />
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-bold text-text-heading sm:text-base">
              {project.title}
            </h1>
            <p className="hidden truncate text-[11px] text-text-muted sm:block">
              {project.language.toUpperCase()} • {project.difficulty} • +{project.xp_reward} XP
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden rounded-full border border-border-subtle bg-bg-subtle px-2.5 py-1 text-[11px] font-semibold capitalize text-text-secondary md:inline">
            {status.replace('_', ' ')}
          </span>
          <button
            type="button"
            onClick={() => setCode(project.starter_code)}
            className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
          <button
            type="button"
            onClick={handleDownloadFile}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-white px-3 py-1.5 text-xs font-semibold text-text-heading transition hover:bg-bg-elevated"
          >
            <Download className="h-3.5 w-3.5" /> Save File
          </button>
          <button
            type="button"
            onClick={() => {
              setShowGithubModal((v) => !v);
              setGhStatus(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DAEB] bg-[#EAF3FC] px-3 py-1.5 text-xs font-semibold text-[#1E4B73] transition hover:bg-[#D9EAF9]"
          >
            <Github className="h-3.5 w-3.5" /> Push to GitHub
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
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B8B5] px-4 py-1.5 text-xs font-semibold text-[#2B1918] transition hover:bg-[#EAA4A0] disabled:opacity-60"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {running ? 'Running...' : 'Run Code'}
          </button>
        </div>
      </header>

      {/* Main Split Full-Screen Workspace (Matches Course Catalog Lesson Workspace) */}
      <div
        ref={splitContainerRef}
        className="flex min-h-0 flex-1 flex-col lg:flex-row"
      >
        {/* LEFT PANE: Scrollable Step-by-Step Instructions, Logic & Milestones */}
        <section
          aria-label="Project instructions and milestones"
          style={{ width: `${leftPanePct}%` }}
          className="flex min-h-0 w-full shrink-0 flex-col border-b border-border-subtle bg-bg-secondary max-lg:!w-full lg:border-b-0"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
            {saveFeedback && (
              <div className="flex items-center gap-2 rounded-xl border border-[#C6DAEB] bg-[#EAF3FC] p-3 text-xs font-medium text-[#1E4B73]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveFeedback}</span>
              </div>
            )}

            {problemStatement && (
              <div>
                <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
                  Problem Statement
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  {problemStatement}
                </p>
              </div>
            )}

            {requirements && requirements.length > 0 && (
              <div className="border-t border-border-subtle pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#245FA6]">
                  <ListChecks className="h-3.5 w-3.5" /> Requirements
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-text-secondary">
                  {requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono font-bold text-[#3583C6]">•</span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {stepPlan && stepPlan.length > 0 && (
              <div className="border-t border-border-subtle pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
                  Step-by-Step Build Process
                </h3>
                <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-text-primary">
                  {stepPlan.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-bg-primary p-3"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3583C6] font-mono text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {flowchartSteps && flowchartSteps.length > 0 && (
              <div className="border-t border-border-subtle pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
                  <GitBranch className="h-3.5 w-3.5" /> Execution Flowchart
                </h3>
                <div className="mt-2.5 flex flex-col items-center">
                  {flowchartSteps.map((step, idx) => (
                    <React.Fragment key={idx}>
                      <div className="w-full max-w-sm rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-center text-xs font-medium text-text-heading">
                        {step}
                      </div>
                      {idx < flowchartSteps.length - 1 && (
                        <ArrowDown className="my-1 h-3.5 w-3.5 text-[#5BA8E2]" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {sampleIo && (
              <div className="border-t border-border-subtle pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
                  Expected Sample I/O
                </h3>
                <div className="mt-2 space-y-2 font-mono text-[11px]">
                  <div className="rounded-lg border border-border-subtle bg-bg-primary p-2.5">
                    <span className="font-semibold text-text-muted">Input: </span>
                    <span className="text-text-primary">{sampleIo.input}</span>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-lg border border-border-subtle bg-[#FAF9F7] p-2.5 text-[#1F2D3A]">
                    {sampleIo.output}
                  </pre>
                </div>
              </div>
            )}

            {lineExplanations && lineExplanations.length > 0 && (
              <div className="border-t border-border-subtle pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
                  <Code2 className="h-3.5 w-3.5" /> Line-by-Line Walkthrough
                </h3>
                <div className="mt-2 space-y-2">
                  {lineExplanations.map((le, idx) => (
                    <div key={idx} className="rounded-lg border border-border-subtle bg-bg-primary p-2.5 text-xs">
                      <code className="font-mono font-semibold text-[#2D6BA3]">{le.line}</code>
                      <p className="mt-0.5 text-text-secondary">{le.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {extensionChallenges && extensionChallenges.length > 0 && (
              <div className="border-t border-border-subtle pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6A7830]">
                  <Sparkles className="h-3.5 w-3.5" /> Optional Challenges
                </h3>
                <ul className="mt-2 space-y-1 text-xs text-text-secondary">
                  {extensionChallenges.map((c, idx) => (
                    <li key={idx}>• {c}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Milestones Checklist */}
            <div className="border-t border-border-subtle pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-heading">
                Project Milestones ({completedMilestones.length}/{project.milestones.length})
              </h3>
              <div className="mt-2.5 space-y-2">
                {project.milestones.map((m) => {
                  const checked = completedMilestones.includes(m.key);
                  return (
                    <label
                      key={m.key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                        checked
                          ? 'border-[#B8D7B2] bg-[#F1F8EE]'
                          : 'border-border-subtle bg-bg-primary hover:border-border-strong'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMilestone(m.key)}
                        className="mt-0.5 h-4 w-4 rounded accent-[#3583C6]"
                      />
                      <div>
                        <p className="font-semibold text-text-heading">{m.title}</p>
                        <p className="mt-0.5 text-text-secondary">{m.acceptance_criterion}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Reflection & Save */}
            <div className="border-t border-border-subtle pt-4 pb-2">
              <label
                htmlFor="projectReflection"
                className="block text-xs font-semibold uppercase tracking-wider text-text-muted"
              >
                Learning Reflection (Required to complete)
              </label>
              <textarea
                id="projectReflection"
                rows={3}
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Summarize what you built, edge cases you handled, and what you learned..."
                className="mt-2 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveProgress}
                disabled={saving}
                className="template-btn-blue mt-3 flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? 'Saving Project...' : 'Save Workspace & Progress'}
              </button>
            </div>
          </div>
        </section>

        {/* Adjustable Vertical Split-Pane Handle (Desktop) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize project instructions and terminal"
          aria-valuemin={25}
          aria-valuemax={68}
          aria-valuenow={Math.round(leftPanePct)}
          tabIndex={0}
          onPointerDown={(e) => {
            e.preventDefault();
            setIsDraggingSplit(true);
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

        {/* RIGHT PANE: Full-Height Editor + Draggable Splitter + Slate-Blue Terminal */}
        <section
          ref={rightColRef}
          aria-label="Project code editor and terminal"
          className="flex min-h-[560px] min-w-0 flex-1 flex-col bg-[#FAF9F7] lg:min-h-0"
        >
          {showGithubModal && (
            <div className="shrink-0 space-y-2.5 border-b border-[#C6DAEB] bg-[#F4F8FC] p-3.5 text-xs text-text-primary">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-text-heading">
                  <Github className="h-4 w-4 text-[#3583C6]" />
                  Push Project Directly to GitHub
                </div>
                <button
                  type="button"
                  onClick={() => setShowGithubModal(false)}
                  aria-label="Close GitHub panel"
                  className="rounded-lg p-1 text-text-muted hover:bg-white hover:text-text-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={ghRepo}
                  onChange={(e) => setGhRepo(e.target.value)}
                  placeholder="owner/repo (e.g., nithin/python-projects)"
                  className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs focus:border-[#3583C6] focus:outline-none"
                />
                <input
                  type="text"
                  value={ghPath}
                  onChange={(e) => setGhPath(e.target.value)}
                  placeholder="File path"
                  className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 font-mono text-xs focus:border-[#3583C6] focus:outline-none"
                />
                <input
                  type="text"
                  value={ghBranch}
                  onChange={(e) => setGhBranch(e.target.value)}
                  placeholder="Branch (main)"
                  className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs focus:border-[#3583C6] focus:outline-none"
                />
                <input
                  type="text"
                  value={ghMessage}
                  onChange={(e) => setGhMessage(e.target.value)}
                  placeholder="Commit message"
                  className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs focus:border-[#3583C6] focus:outline-none"
                />
              </div>
              <input
                type="password"
                value={ghToken}
                onChange={(e) => setGhToken(e.target.value)}
                placeholder="GitHub Personal Access Token (repo scope — sent straight to GitHub, never stored)"
                className="w-full rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs focus:border-[#3583C6] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handlePushToGitHub()}
                  disabled={ghPushing}
                  className="template-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  {ghPushing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Github className="h-3.5 w-3.5" />}
                  {ghPushing ? 'Pushing...' : 'Commit & Push'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(gitCliSnippet);
                    setCopiedCmd(true);
                    window.setTimeout(() => setCopiedCmd(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text-heading hover:bg-bg-elevated"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedCmd ? 'Copied Git Commands!' : 'Copy Git CLI Commands'}
                </button>
              </div>
              {ghStatus && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                    ghStatus.ok
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-rose-300 bg-rose-50 text-rose-800'
                  }`}
                >
                  <span>{ghStatus.msg}</span>
                  {ghStatus.url && (
                    <a
                      href={ghStatus.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                    >
                      View on GitHub <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Full Remaining Height Editor */}
          <div className="min-h-[180px] flex-1">
            <CodeEditor
              language={project.language}
              value={code}
              onChange={setCode}
              onRunShortcut={handleRun}
              highlightedLine={highlightedLine}
              height="100%"
              frameless
            />
          </div>

          {/* Draggable Horizontal Splitter */}
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize project terminal panel"
            onPointerDown={handleOutputResizeStart}
            onDoubleClick={() => setOutputHeight(260)}
            title="Drag to resize terminal (double-click to reset)"
            className="group flex h-2.5 shrink-0 cursor-row-resize touch-none items-center justify-center border-y border-[#5F7E93] bg-[#6B8AA0] hover:bg-[#5E7D93]"
          >
            <span
              className={`h-0.5 w-12 rounded-full ${
                isDraggingOutput ? 'bg-[#F2B8B5]' : 'bg-white/45 group-hover:bg-[#F2B8B5]'
              }`}
            />
          </div>

          {/* Integrated Slate-Blue Terminal / Flowchart / Visualizer */}
          <div
            style={{ height: `${outputHeight}px` }}
            className="flex shrink-0 flex-col bg-[#7C9BAE] text-[#F4F8FB]"
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/25 bg-[#6E8EA3] px-4 py-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBottomTab('terminal')}
                  className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                    bottomTab === 'terminal'
                      ? 'border-[#F2B8B5] bg-white/15 text-white'
                      : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5" /> Terminal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBottomTab('flowchart');
                    setOutputHeight((h) => Math.max(h, 360));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-t-md border-b-2 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                    bottomTab === 'flowchart'
                      ? 'border-[#F2B8B5] bg-white/15 text-white'
                      : 'border-transparent text-[#DFECF4] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" /> Flowchart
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
                  <Play className="h-3 w-3" /> Visualizer
                </button>
              </div>
              {execResult && (
                <span className="font-mono text-[11px] text-[#E3EFF6]">
                  {execResult.runner} · {execResult.durationMs}ms
                </span>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
              {bottomTab === 'visualizer' ? (
                <div className="h-full min-h-[260px]">
                  <TerminalVisualizerPanel
                    language={project.language}
                    code={code}
                    stdin={stdin}
                    onHighlightLine={setHighlightedLine}
                    onClose={() => setBottomTab('terminal')}
                  />
                </div>
              ) : bottomTab === 'flowchart' ? (
                <div className="rounded-lg bg-[#FAF9F7] p-2 text-[#1E293B]">
                  <CodeVisualizerPane
                    language={project.language}
                    code={code}
                    execResult={execResult}
                    onSelectLine={setHighlightedLine}
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="projStdin"
                      className="block text-[10px] font-semibold uppercase tracking-wider text-[#DCEAF2]"
                    >
                      Optional Stdin Input (one line per input() / scanf() / Scanner)
                    </label>
                    <textarea
                      id="projStdin"
                      rows={2}
                      value={stdin}
                      onChange={(e) => setStdin(e.target.value)}
                      placeholder="Enter input lines (one per prompt, e.g. 12↵30)..."
                      className="mt-1 w-full rounded-lg border border-white/25 bg-[#628094] px-3 py-1.5 font-mono text-xs text-white placeholder-[#DCEAF2]/70 focus:border-[#F2B8B5] focus:outline-none"
                    />
                  </div>
                  {inputPromptModal && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const nextStdin = inputPromptModal.values.join('\n');
                        setStdin(nextStdin);
                        setInputPromptModal(null);
                        void executeProjectRun(nextStdin);
                      }}
                      className="rounded-lg border border-[#F2B8B5]/60 bg-[#5C788B] p-3 text-xs text-white"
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
                            void executeProjectRun('');
                          }}
                          className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-medium text-[#E8F2F8] hover:bg-white/10"
                        >
                          Run without Input
                        </button>
                      </div>
                    </form>
                  )}
                  {!execResult ? (
                    <p className="font-mono text-xs text-[#E8F2F8]">
                      $ Click <span className="font-semibold text-[#FFE0DD]">Run Code</span> to
                      execute your project program.
                    </p>
                  ) : (
                    <>
                      {execResult.stdout && (
                        <pre className="whitespace-pre-wrap rounded-lg border border-white/25 bg-[#628094] p-3 font-mono text-xs text-[#F5FAF8]">
                          {execResult.stdout}
                        </pre>
                      )}
                      {execResult.stderr && (
                        <div className="space-y-2">
                          <pre className="whitespace-pre-wrap rounded-lg border border-[#F2B8B5]/60 bg-[#7A4E52] p-3 font-mono text-xs text-[#FFE9E7]">
                            {execResult.stderr}
                          </pre>
                          {execResult.friendlyHint && (
                            <div className="flex items-start gap-2 rounded-lg border border-[#E8EFC2]/50 bg-[#4E6950] px-3 py-2 text-xs text-[#F5F9EB]">
                              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8EFC2]" />
                              <span>{execResult.friendlyHint}</span>
                            </div>
                          )}
                        </div>
                      )}
                      {!execResult.stdout && !execResult.stderr && (
                        <p className="font-mono text-xs text-[#E8F2F8]">
                          (Program finished with no stdout output)
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
