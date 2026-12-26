'use client';

import React, { useState } from 'react';
import { Bot, Loader2, Send, Sparkles } from 'lucide-react';
import { getClientAuthHeaders } from '@/lib/firebase/client-headers';

type MentorAction = 'explain' | 'hint' | 'debug' | 'practice' | 'alternative' | 'translate';

export function AiMentorDrawer({
  language,
  code,
  lessonTitle,
  lessonConcept,
  errorMessage,
  experienceLevel = 'beginner',
}: {
  language: string;
  code: string;
  lessonTitle: string;
  lessonConcept?: string;
  errorMessage?: string;
  experienceLevel?: string;
}) {
  const [action, setAction] = useState<MentorAction>('hint');
  const [question, setQuestion] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{
    available: boolean;
    reply: string;
    disclaimer: string;
  } | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const askMentor = async (customAction?: MentorAction, customQ?: string) => {
    const activeAction = customAction ?? action;
    const activeQ =
      (customQ ?? question).trim() ||
      (activeAction === 'debug'
        ? 'Why is my code failing or producing the wrong result?'
        : activeAction === 'hint'
          ? 'Give me a subtle hint for my next step without spoiling the full answer.'
          : activeAction === 'practice'
            ? 'Give me 2 extra practice questions on this topic.'
            : activeAction === 'alternative'
              ? 'Is there another clean way to write this?'
              : `Explain ${lessonTitle} clearly.`);

    setLoading(true);
    setErrMsg(null);
    try {
      const authHeaders = await getClientAuthHeaders();
      const res = await fetch('/api/ai/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          action: activeAction,
          question: activeQ,
          code,
          language,
          lessonTitle,
          lessonConcept: lessonConcept || '',
          errorMessage: errorMessage || '',
          targetLanguage,
          experienceLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.error || 'Unable to reach AI Mentor.');
      } else {
        setResponse({
          available: Boolean(data.available),
          reply: data.reply,
          disclaimer: data.disclaimer,
        });
      }
    } catch {
      setErrMsg('Network error reaching AI Mentor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DBE3E9] text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-text-primary">AI Learning Mentor</h3>
            <p className="text-[11px] text-text-muted">
              Context-aware hints, debugging & explanations
            </p>
          </div>
        </div>

        <select
          aria-label="Explanation language"
          value={targetLanguage}
          onChange={(e) => setTargetLanguage(e.target.value)}
          className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1 text-xs text-text-secondary"
        >
          <option value="English">English</option>
          <option value="Telugu">Telugu (తెలుగు)</option>
          <option value="Hindi">Hindi (हिन्दी)</option>
        </select>
      </div>

      {/* Quick Actions */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'hint', label: 'Hint' },
            { id: 'debug', label: 'Debug Error' },
            { id: 'explain', label: 'Explain Concept' },
            { id: 'alternative', label: 'Alternative Approach' },
            { id: 'practice', label: 'Extra Practice' },
            { id: 'translate', label: `Explain in ${targetLanguage}` },
          ] as const
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            disabled={loading}
            onClick={() => {
              setAction(btn.id);
              askMentor(btn.id);
            }}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              action === btn.id
                ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Custom Question Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askMentor();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about your code, error, or concept..."
          className="flex-1 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-[#1769AA] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6BA3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#215382] disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          <span>Ask</span>
        </button>
      </form>

      {errMsg && (
        <div className="mt-3 rounded-lg border border-[#B42318]/25 bg-[#FEECEC] p-3 text-xs text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {errMsg}
        </div>
      )}

      {response && (
        <div className="mt-3 rounded-lg border border-border-subtle bg-bg-primary p-3.5 text-xs leading-relaxed text-text-secondary">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#2D6BA3] dark:text-[#4ADE80]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{response.available ? 'AI Mentor Response' : 'Built-in Fallback Guidance'}</span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-text-primary">
            {response.reply}
          </pre>
          <p className="mt-2 border-t border-border-subtle pt-2 text-[10px] text-text-muted">
            {response.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}
