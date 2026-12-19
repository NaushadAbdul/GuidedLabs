'use client';

import React, { useState } from 'react';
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
  ListChecks,
  Loader2,
  Play,
  Save,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { CodeEditor } from '@/components/coding/CodeEditor';
import { BEGINNER_PROJECT_ENRICHMENTS } from '@/data/projects-beginner';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import type { ProjectDefinition } from '@/types/database';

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
  const [reflection, setReflection] = useState(initialReflection);
  const [completedMilestones, setCompletedMilestones] = useState<string[]>(
    initialCompletedMilestones
  );
  const [status, setStatus] = useState(initialStatus);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [execResult, setExecResult] = useState<ExtendedExecutionResult | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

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
    const repo = ghRepo.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/$/, '');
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

      // Check existing file SHA so re-pushes update cleanly instead of failing with 422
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

  const enriched = BEGINNER_PROJECT_ENRICHMENTS[project.slug];
  const problemStatement = project.problem_statement ?? enriched?.problem_statement;
  const requirements = project.requirements ?? enriched?.requirements;
  const stepPlan = project.step_plan ?? enriched?.step_plan;
  const flowchartSteps = project.flowchart_steps ?? enriched?.flowchart_steps;
  const lineExplanations = project.line_explanations ?? enriched?.line_explanations;
  const sampleIo = project.sample_io ?? enriched?.sample_io;
  const extensionChallenges = project.extension_challenges ?? enriched?.extension_challenges;

  const toggleMilestone = (key: string) => {
    setCompletedMilestones((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleRun = async () => {
    setRunning(true);
    const res = await executeStudentCode({
      language: project.language,
      code,
      stdin,
    });
    setExecResult(res);
    setRunning(false);
  };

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-bg-secondary p-5">
        <div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Project Studio
          </Link>
          <h1 className="mt-1.5 font-display text-2xl font-bold">{project.title}</h1>
          <p className="mt-1 text-sm text-text-secondary">{project.summary}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="rounded-md border border-border-subtle bg-bg-elevated px-3 py-1 text-xs font-semibold capitalize text-text-primary">
            Status: {status.replace('_', ' ')}
          </span>
          <span className="rounded-md border border-[#2D6BA3]/25 bg-[#DBE3E9] px-3 py-1 font-mono text-xs font-semibold text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300">
            +{project.xp_reward} XP
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Structured Guide, Milestones, Acceptance Criteria & Reflection */}
        <div className="space-y-5 lg:col-span-5">
          {(problemStatement ||
            (requirements && requirements.length > 0) ||
            (stepPlan && stepPlan.length > 0) ||
            (flowchartSteps && flowchartSteps.length > 0)) && (
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5 space-y-4">
              {problemStatement && (
                <div>
                  <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                    Problem Statement
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                    {problemStatement}
                  </p>
                </div>
              )}

              {requirements && requirements.length > 0 && (
                <div className="border-t border-border-subtle pt-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#245FA6] dark:text-[#60A5FA]">
                    <ListChecks className="h-3.5 w-3.5" /> Requirements
                  </h3>
                  <ul className="mt-1.5 space-y-1 text-xs text-text-secondary">
                    {requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#245FA6]" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {stepPlan && stepPlan.length > 0 && (
                <div className="border-t border-border-subtle pt-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-emerald-300">
                    Step-by-Step Build Plan
                  </h3>
                  <ul className="mt-1.5 space-y-1 text-xs text-text-secondary">
                    {stepPlan.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {flowchartSteps && flowchartSteps.length > 0 && (
                <div className="border-t border-border-subtle pt-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                    <GitBranch className="h-3.5 w-3.5" /> Logic Flowchart
                  </h3>
                  <div className="mt-2 flex flex-col items-stretch gap-1">
                    {flowchartSteps.map((node, idx) => (
                      <React.Fragment key={idx}>
                        <div className="rounded-lg border border-[#2D6BA3]/25 bg-bg-primary px-3 py-1.5 font-mono text-[11px] text-text-primary">
                          {node}
                        </div>
                        {idx < flowchartSteps.length - 1 && (
                          <div className="flex justify-center text-[#6AA6DA]">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {sampleIo && (
                <div className="border-t border-border-subtle pt-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9A6700] dark:text-amber-300">
                    Sample Input / Output
                  </h3>
                  <div className="mt-1.5 rounded-lg border border-white/10 bg-[#131C18] p-2.5 font-mono text-[11px]">
                    <p className="text-[#94A3B8]">In: {sampleIo.input}</p>
                    <p className="mt-1 whitespace-pre-wrap text-[#4ADE80]">
                      Out: {sampleIo.output}
                    </p>
                  </div>
                </div>
              )}

              {lineExplanations && lineExplanations.length > 0 && (
                <div className="border-t border-border-subtle pt-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
                    <Code2 className="h-3.5 w-3.5" /> Line-by-Line Explanation
                  </h3>
                  <div className="mt-1.5 space-y-1.5">
                    {lineExplanations.map((le, idx) => (
                      <div key={idx} className="rounded-lg border border-border-subtle bg-bg-primary p-2 text-xs">
                        <code className="font-mono font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">{le.line}</code>
                        <p className="mt-0.5 text-[11px] text-text-secondary">{le.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {extensionChallenges && extensionChallenges.length > 0 && (
                <div className="border-t border-border-subtle pt-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A6700] dark:text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" /> Extension Challenges
                  </h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-text-secondary">
                    {extensionChallenges.map((ext, idx) => (
                      <li key={idx}>{ext}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-text-primary">Project Milestones</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Verify each acceptance criterion in your sandbox before checking off.
              </p>
              <div className="mt-3 space-y-2.5">
                {project.milestones.map((ms) => {
                  const checked = completedMilestones.includes(ms.key);
                  return (
                    <label
                      key={ms.key}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                        checked
                          ? 'border-[#2D6BA3]/40 bg-[#DBE3E9] dark:border-emerald-500/40 dark:bg-emerald-500/10'
                          : 'border-border-subtle bg-bg-primary'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMilestone(ms.key)}
                        className="mt-1 h-4 w-4 rounded border-border-strong accent-[#2D6BA3]"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-text-primary">{ms.title}</p>
                        <p className="mt-0.5 text-text-secondary">{ms.description}</p>
                        <p className="mt-1 font-medium text-[#2D6BA3] dark:text-emerald-300">
                          Acceptance: {ms.acceptance_criterion}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border-subtle pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Testing Instructions
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                {project.testing_instructions}
              </p>
            </div>

            <div className="border-t border-border-subtle pt-4">
              <label
                htmlFor="projectReflection"
                className="block text-xs font-semibold uppercase tracking-wider text-text-muted"
              >
                Learning Reflection (Required to complete)
              </label>
              <textarea
                id="projectReflection"
                rows={4}
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Summarize what you built, edge cases you handled, and what you learned..."
                className="mt-2 w-full rounded-lg border border-border-subtle bg-bg-primary p-3 text-xs text-text-primary focus:border-[#1769AA] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveProgress}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2D6BA3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#215382] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving Project...' : 'Save Workspace & Progress'}
            </button>

            {saveFeedback && (
              <div className="flex items-center gap-2 rounded-lg border border-[#2D6BA3]/30 bg-[#DBE3E9] p-3 text-xs text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveFeedback}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Code Workspace & Sandbox Output */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                <Terminal className="h-4 w-4 text-[#2D6BA3] dark:text-[#4ADE80]" />
                Project Sandbox ({project.language.toUpperCase()})
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs font-semibold text-text-heading transition hover:bg-bg-elevated"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowGithubModal((v) => !v);
                    setGhStatus(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DAEB] bg-[#EAF3FC] px-3 py-1.5 text-xs font-semibold text-[#1E4B73] transition hover:bg-[#D9EAF9]"
                >
                  <Github className="h-3.5 w-3.5" />
                  Push to GitHub
                </button>
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running}
                  className="template-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  {running ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                  {running ? 'Running...' : 'Run Project Code'}
                </button>
              </div>
            </div>

            {showGithubModal && (
              <div className="mb-3 space-y-3 rounded-xl border border-[#C6DAEB] bg-[#F4F8FC] p-4 text-xs text-text-primary">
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

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={ghRepo}
                    onChange={(e) => setGhRepo(e.target.value)}
                    placeholder="owner/repo (e.g., nithin/python-projects)"
                    className="rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={ghPath}
                    onChange={(e) => setGhPath(e.target.value)}
                    placeholder="File path (e.g., calculator.py)"
                    className="rounded-lg border border-border-subtle bg-white px-3 py-2 font-mono text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={ghBranch}
                    onChange={(e) => setGhBranch(e.target.value)}
                    placeholder="Branch (default: main)"
                    className="rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={ghMessage}
                    onChange={(e) => setGhMessage(e.target.value)}
                    placeholder="Commit message"
                    className="rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                </div>

                <input
                  type="password"
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="GitHub Personal Access Token (repo scope — sent directly to GitHub, never stored)"
                  className="w-full rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePushToGitHub()}
                    disabled={ghPushing}
                    className="template-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                  >
                    {ghPushing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Github className="h-3.5 w-3.5" />
                    )}
                    {ghPushing ? 'Pushing...' : 'Commit & Push to GitHub'}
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
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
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

            <CodeEditor
              language={project.language}
              value={code}
              onChange={setCode}
              onRunShortcut={handleRun}
              height="360px"
            />

            {(project.language === 'python' ||
              project.language === 'c' ||
              project.language === 'cpp' ||
              project.language === 'java') && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2">
                <label
                  htmlFor="project-stdin"
                  className="shrink-0 font-mono text-[11px] font-semibold text-text-muted"
                >
                  stdin:
                </label>
                <input
                  id="project-stdin"
                  type="text"
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder="Optional console input values (newline or comma separated)"
                  className="w-full bg-transparent font-mono text-xs text-text-primary placeholder:text-text-muted focus:outline-none"
                />
              </div>
            )}

            <div className="mt-4 rounded-xl border border-white/10 bg-[#131C18] p-3.5 text-[#E2E8F0]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                {project.language === 'html' ? 'Isolated Live Preview' : 'Console Output'}
              </span>
              {project.language === 'html' ? (
                <iframe
                  title="Project Preview"
                  sandbox="allow-scripts"
                  srcDoc={code}
                  className="mt-2 h-60 w-full rounded-lg border border-border-subtle bg-white"
                />
              ) : (
                <pre className="mt-2 max-h-60 min-h-[100px] overflow-auto font-mono text-xs leading-6 text-[#E2E8F0]">
                  {!execResult
                    ? 'Click "Run Project Code" to test your build.'
                    : execResult.stderr
                      ? `Error:\n${execResult.stderr}`
                      : execResult.stdout || '(No output)'}
                </pre>
              )}
            </div>

            <p className="mt-3 text-[11px] text-text-muted">
              Note: Projects are saved to your portfolio workspace in Cloud Firestore and run locally in
              browser sandboxes (public cloud deployment is not auto-provisioned).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
