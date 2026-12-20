'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Loader2, Save, ShieldCheck, Sparkles } from 'lucide-react';
import { BarDistributionChart } from '@/components/admin/AdminCharts';
import { PdfCourseGeneratorPanel } from '@/components/admin/PdfCourseGeneratorPanel';
import type { PlatformAiSettings } from '@/types/database';

interface AiControlPayload {
  providerConfigured: boolean;
  activeProvider: string;
  activeModel: string;
  settings: PlatformAiSettings;
  totalCalls: number;
  byAction: { action: string; count: number }[];
  byModel: { model: string; count: number }[];
  topUsers: { uid: string; name: string; count: number }[];
  recentLogs: {
    id: string;
    user_name: string;
    provider: string;
    model: string;
    action_type: string;
    prompt_chars: number;
    response_chars: number;
    created_at: string;
  }[];
}

const ALL_ACTIONS = ['explain', 'hint', 'debug', 'practice', 'alternative', 'translate'] as const;

export default function AdminAiControlPage() {
  const [data, setData] = useState<AiControlPayload | null>(null);
  const [settings, setSettings] = useState<PlatformAiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'generator' | 'policies'>('generator');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ai-control', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        setSettings(json.settings);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/ai-control', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (res.ok) {
        setSettings(json.settings);
        setMsg('AI Control Centre policies updated and active immediately across /api/ai/mentor.');
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleAction = (action: (typeof ALL_ACTIONS)[number]) => {
    if (!settings) return;
    const exists = settings.allowed_actions.includes(action);
    const next = exists
      ? settings.allowed_actions.filter((a) => a !== action)
      : [...settings.allowed_actions, action];
    if (next.length === 0) return;
    setSettings({ ...settings, allowed_actions: next });
  };

  if (loading || !data || !settings) {
    return (
      <div className="template-card p-10 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#3583C6]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="template-hero-banner flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
            <Bot className="h-4 w-4" /> AI Governance &amp; Course Generation
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            AI Control Centre
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Convert educational PDFs into Basic-to-Advanced courses, govern AI Mentor policies, and inspect AI telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              data.providerConfigured ? 'bg-[#EAF4DF] text-[#4C7A2B]' : 'bg-[#FEF7E6] text-[#9A6700]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {data.providerConfigured
              ? `${data.activeProvider.toUpperCase()} • ${data.activeModel}`
              : 'Offline Fallback Mode (API key unset)'}
          </span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('generator')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'generator'
              ? 'template-nav-active'
              : 'border border-border-subtle bg-bg-secondary text-text-secondary hover:text-text-heading'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" /> PDF → Course Generator
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('policies')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'policies'
              ? 'template-nav-active'
              : 'border border-border-subtle bg-bg-secondary text-text-secondary hover:text-text-heading'
          }`}
        >
          <Bot className="h-3.5 w-3.5" /> AI Mentor Policies &amp; Telemetry ({data.totalCalls})
        </button>
      </div>

      {activeTab === 'generator' ? (
        <PdfCourseGeneratorPanel providerConfigured={data.providerConfigured} />
      ) : (
        <>
          {msg && (
            <div className="rounded-xl border border-[#DCE6C8] bg-[#F5F9EB] p-3.5 text-xs font-medium text-[#2C3A1D]">
              {msg}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Live Policy Form */}
            <form onSubmit={handleSave} className="template-card space-y-4 p-6 lg:col-span-5">
              <h2 className="font-display text-lg font-bold text-text-heading">Live AI Policies</h2>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3.5 text-xs">
                <div>
                  <p className="font-semibold text-text-heading">Enable AI Learning Mentor</p>
                  <p className="text-[11px] text-text-muted">Pause or allow student AI requests globally</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.ai_enabled}
                  onChange={(e) => setSettings({ ...settings, ai_enabled: e.target.checked })}
                  className="h-4 w-4 accent-[#3583C6]"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-text-muted">Rate Limit (per 10 min)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.rate_limit_per_10min}
                    onChange={(e) =>
                      setSettings({ ...settings, rate_limit_per_10min: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-text-muted">Max Output Tokens</label>
                  <input
                    type="number"
                    min={200}
                    max={2000}
                    value={settings.max_output_tokens}
                    onChange={(e) =>
                      setSettings({ ...settings, max_output_tokens: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-text-muted">Allowed Student AI Actions</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_ACTIONS.map((a) => {
                    const active = settings.allowed_actions.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAction(a)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                          active
                            ? 'template-nav-active'
                            : 'border border-border-subtle bg-bg-primary text-text-muted'
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-text-muted">
                  Faculty System Prompt Addendum
                </label>
                <textarea
                  rows={3}
                  value={settings.system_prompt_addendum}
                  onChange={(e) => setSettings({ ...settings, system_prompt_addendum: e.target.value })}
                  placeholder="e.g. Always encourage students to write pseudocode before printing full solutions."
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="template-btn-blue inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save AI Policies
              </button>
            </form>

            {/* Telemetry */}
            <div className="space-y-6 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="template-card p-5">
                  <h3 className="font-display text-sm font-bold text-text-heading">
                    Requests by Action Type ({data.totalCalls})
                  </h3>
                  <div className="mt-3">
                    <BarDistributionChart
                      items={data.byAction.map((x) => ({ label: x.action, value: x.count }))}
                    />
                  </div>
                </div>
                <div className="template-card p-5">
                  <h3 className="font-display text-sm font-bold text-text-heading">
                    Top AI Mentor Users
                  </h3>
                  <div className="mt-3">
                    <BarDistributionChart
                      items={data.topUsers.map((u) => ({ label: u.name, value: u.count }))}
                    />
                  </div>
                </div>
              </div>

              <div className="template-card overflow-x-auto p-5">
                <h3 className="font-display text-base font-bold text-text-heading">
                  Recent AI Usage Logs
                </h3>
                <table className="mt-3 w-full text-left text-xs">
                  <thead className="border-b border-border-subtle text-[11px] uppercase text-text-muted">
                    <tr>
                      <th className="py-2 pr-3">Student</th>
                      <th className="py-2 pr-3">Action</th>
                      <th className="py-2 pr-3">Model</th>
                      <th className="py-2 pr-3">Chars (In/Out)</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {data.recentLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-text-muted">
                          No AI Mentor calls logged yet.
                        </td>
                      </tr>
                    ) : (
                      data.recentLogs.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2 pr-3 font-medium text-text-heading">{l.user_name}</td>
                          <td className="py-2 pr-3 capitalize">{l.action_type}</td>
                          <td className="py-2 pr-3 font-mono text-[11px]">{l.model}</td>
                          <td className="py-2 pr-3 font-mono text-[11px]">
                            {l.prompt_chars}/{l.response_chars}
                          </td>
                          <td className="py-2 text-text-muted">
                            {new Date(l.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
