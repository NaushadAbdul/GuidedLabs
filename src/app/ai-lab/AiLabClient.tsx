'use client';

import React, { useMemo, useState } from 'react';
import { Bot, Cpu, Database, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { AiMentorDrawer } from '@/components/shared/coding/AiMentorDrawer';

const KNOWLEDGE_CHUNKS = [
  {
    id: 'doc-1',
    title: 'Amrita Sai Python Lab Rules',
    text: 'Python exercises run inside isolated Pyodide WebAssembly workers with deterministic automated tests and 25 second startup limits.',
  },
  {
    id: 'doc-2',
    title: 'Firestore Security Rules Guide',
    text: 'Student profiles, roll numbers, and XP transactions are protected by Cloud Firestore Security Rules so users only view their own private records.',
  },
  {
    id: 'doc-3',
    title: 'Retrieval-Augmented Generation Overview',
    text: 'RAG splits reference documents into chunks, computes vector similarity against the user query, and feeds top-k grounded excerpts into the LLM prompt.',
  },
  {
    id: 'doc-4',
    title: 'Safe AI Tool Calling Guardrails',
    text: 'AI agents must validate every tool name against a strict server allowlist and reject unapproved or malformed parameters before execution.',
  },
];

function bagOfWordsVector(text: string): Map<string, number> {
  const vec = new Map<string, number>();
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
  for (const tok of tokens) {
    vec.set(tok, (vec.get(tok) ?? 0) + 1);
  }
  return vec;
}

function cosineSim(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [, v] of a) normA += v * v;
  for (const [, v] of b) normB += v * v;
  for (const [k, v] of a) {
    dot += v * (b.get(k) ?? 0);
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const SAMPLE_AGENT_TOOLS = ['search_curriculum', 'run_unit_check', 'calculate_gpa'];

export function AiLabClient({ aiConfigured }: { aiConfigured: boolean }) {
  const [ragQuery, setRagQuery] = useState('How does RAG retrieve relevant documents?');
  const [systemRole, setSystemRole] = useState(
    'You are a patient computer science mentor. Guide with hints before showing code.'
  );
  const [userPrompt, setUserPrompt] = useState(
    'Explain binary search time complexity to a 2nd-year student.'
  );
  const [selectedTool, setSelectedTool] = useState('search_curriculum');
  const [toolArg, setToolArg] = useState('cosine similarity');

  const rankedChunks = useMemo(() => {
    const qVec = bagOfWordsVector(ragQuery);
    return KNOWLEDGE_CHUNKS.map((chunk) => ({
      ...chunk,
      score: Number(cosineSim(qVec, bagOfWordsVector(`${chunk.title} ${chunk.text}`)).toFixed(3)),
    })).sort((a, b) => b.score - a.score);
  }, [ragQuery]);

  const tokenEstimate = Math.ceil((systemRole.length + userPrompt.length) / 4);
  const toolAllowed = SAMPLE_AGENT_TOOLS.includes(selectedTool);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2D6BA3] dark:text-[#4ADE80]">
              <Sparkles className="h-3.5 w-3.5" /> Interactive AI Engineering Lab
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#2D6BA3] dark:text-text-primary sm:text-[32px] sm:leading-tight">
              Explore Prompts, RAG Retrieval &amp; Safe AI Agents
            </h1>
            <p className="mt-1.5 font-sans text-base font-normal text-text-secondary sm:text-[17px]">
              Hands-on interactive simulations built to teach core AI engineering mechanics—working
              100% deterministically even without paid API keys.
            </p>
          </div>
          <span
            className={`rounded-md px-3 py-1 text-xs font-semibold ${
              aiConfigured
                ? 'border border-[#2D6BA3]/30 bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border border-[#C5CA84]/35 bg-[#FEF7E6] text-[#9A6700] dark:bg-amber-500/15 dark:text-amber-300'
            }`}
          >
            {aiConfigured ? 'Live Gemini Mentor Connected' : 'Offline Deterministic Lab Mode'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Lab 1: RAG Cosine Similarity Explorer */}
        <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#2D6BA3] dark:text-[#4ADE80]" />
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Lab 1: RAG Similarity Search Inspector
            </h2>
          </div>
          <p className="mt-1 text-xs text-text-muted">
            Type a search query below to see how vector cosine similarity scores and ranks knowledge
            chunks before building a grounded prompt.
          </p>

          <input
            type="text"
            value={ragQuery}
            onChange={(e) => setRagQuery(e.target.value)}
            aria-label="RAG similarity search query"
            className="mt-3 w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
          />

          <div className="mt-4 space-y-2.5">
            {rankedChunks.map((chunk, idx) => (
              <div
                key={chunk.id}
                className={`rounded-lg border p-3.5 ${
                  idx === 0 && chunk.score > 0
                    ? 'border-[#2D6BA3]/40 bg-[#DBE3E9] dark:border-emerald-500/40 dark:bg-emerald-500/10'
                    : 'border-border-subtle bg-bg-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-primary">
                    #{idx + 1} • {chunk.title}
                  </span>
                  <span className="rounded border border-border-subtle bg-bg-elevated px-2 py-0.5 font-mono text-xs font-semibold text-[#2D6BA3] dark:text-[#4ADE80]">
                    cos = {chunk.score}
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-secondary">{chunk.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Lab 2: Prompt Architecture & Agent Guardrails */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#245FA6]" />
                <h2 className="font-display text-base font-semibold text-text-primary">
                  Lab 2: Prompt & Token Estimator
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[#245FA6] dark:text-[#60A5FA]">~{tokenEstimate} tokens</span>
            </div>

            <div className="mt-3 space-y-2.5">
              <label className="block text-[11px] font-semibold uppercase text-text-muted">
                System Instruction
              </label>
              <textarea
                rows={2}
                value={systemRole}
                onChange={(e) => setSystemRole(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-bg-primary p-2.5 text-xs text-text-primary"
              />
              <label className="block text-[11px] font-semibold uppercase text-text-muted">
                User Prompt
              </label>
              <textarea
                rows={2}
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-bg-primary p-2.5 text-xs text-text-primary"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#2D6BA3]" />
              <h2 className="font-display text-base font-semibold text-text-primary">
                Lab 3: Agent Tool-Call Allowlist Check
              </h2>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <select
                aria-label="Select tool call"
                value={selectedTool}
                onChange={(e) => setSelectedTool(e.target.value)}
                className="rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
              >
                <option value="search_curriculum">search_curriculum (Allowed)</option>
                <option value="run_unit_check">run_unit_check (Allowed)</option>
                <option value="calculate_gpa">calculate_gpa (Allowed)</option>
                <option value="drop_database">drop_database (Blocked)</option>
                <option value="read_env_secrets">read_env_secrets (Blocked)</option>
              </select>
              <input
                type="text"
                value={toolArg}
                onChange={(e) => setToolArg(e.target.value)}
                aria-label="Tool argument"
                className="rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-xs text-text-primary"
              />
            </div>
            <div
              className={`mt-3 flex items-start gap-2 rounded-lg border p-3 text-xs ${
                toolAllowed
                  ? 'border-[#2D6BA3]/30 bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-[#B42318]/30 bg-[#FEECEC] text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
              }`}
            >
              {toolAllowed ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>
                {toolAllowed
                  ? `ALLOWLIST PASS: Tool "${selectedTool}" validated with argument "${toolArg}".`
                  : `GUARDRAIL BLOCKED: "${selectedTool}" is not in the server allowlist and will never execute.`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live AI Mentor Test Bench */}
      <AiMentorDrawer
        language="python"
        code={`# Top retrieved RAG context:\n# ${rankedChunks[0]?.title}: ${rankedChunks[0]?.text}`}
        lessonTitle="AI Engineering Lab"
        lessonConcept="Prompt engineering, embeddings, RAG retrieval, and safe tool calling"
      />
    </div>
  );
}
