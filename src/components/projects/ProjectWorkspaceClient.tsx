'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Play,
  Save,
  Terminal,
} from 'lucide-react';
import { CodeEditor } from '@/components/coding/CodeEditor';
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
  const [reflection, setReflection] = useState(initialReflection);
  const [completedMilestones, setCompletedMilestones] = useState<string[]>(
    initialCompletedMilestones
  );
  const [status, setStatus] = useState(initialStatus);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [execResult, setExecResult] = useState<ExtendedExecutionResult | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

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
          <span className="rounded-full border border-border-subtle bg-bg-elevated px-3 py-1 text-xs font-semibold capitalize">
            Status: {status.replace('_', ' ')}
          </span>
          <span className="rounded-full bg-indigo-500/15 px-3 py-1 font-mono text-xs font-semibold text-indigo-300">
            +{project.xp_reward} XP
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Milestones, Acceptance Criteria & Reflection */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold">Project Milestones</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Verify each acceptance criterion in your sandbox before checking off.
              </p>
              <div className="mt-3 space-y-2.5">
                {project.milestones.map((ms) => {
                  const checked = completedMilestones.includes(ms.key);
                  return (
                    <label
                      key={ms.key}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        checked
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-border-subtle bg-bg-primary'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMilestone(ms.key)}
                        className="mt-1 h-4 w-4 rounded border-border-strong accent-emerald-500"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-text-primary">{ms.title}</p>
                        <p className="mt-0.5 text-text-secondary">{ms.description}</p>
                        <p className="mt-1 text-[11px] text-emerald-300">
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
                className="mt-2 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs text-text-primary focus:border-brand-indigo focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveProgress}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-2.5 text-xs font-semibold text-white shadow-glow disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving Project...' : 'Save Workspace & Progress'}
            </button>

            {saveFeedback && (
              <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveFeedback}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Code Workspace & Sandbox Output */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                <Terminal className="h-4 w-4 text-cyan-400" />
                Project Sandbox ({project.language.toUpperCase()})
              </span>
              <button
                type="button"
                onClick={handleRun}
                disabled={running}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                {running ? 'Running...' : 'Run Project Code'}
              </button>
            </div>

            <CodeEditor
              language={project.language}
              value={code}
              onChange={setCode}
              onRunShortcut={handleRun}
              height="360px"
            />

            <div className="mt-4 rounded-xl border border-border-subtle bg-bg-primary p-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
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
                <pre className="mt-2 max-h-60 min-h-[100px] overflow-auto font-mono text-xs leading-6 text-text-primary">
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
