'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, Flame, Loader2, Trash2, Trophy, Zap } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';

interface GamificationPayload {
  badges: { slug: string; title: string; category: string; xp_bonus: number; unlockedCount: number }[];
  recentXp: {
    id: string;
    user_name: string;
    amount: number;
    source_type: string;
    source_ref: string;
    created_at: string;
  }[];
  certificates: {
    certificate_code: string;
    student_name: string;
    course_title: string;
    issued_at: string;
  }[];
  leaderboard: {
    uid: string;
    rank: number;
    display_alias: string;
    branch: string;
    year_of_study: number;
    total_xp: number;
    current_streak: number;
  }[];
  topStreaks: {
    uid: string;
    full_name: string;
    current_streak: number;
    longest_streak: number;
  }[];
  studentsList: { uid: string; full_name: string; roll_number: string }[];
}

export default function AdminGamificationPage() {
  const [data, setData] = useState<GamificationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState(50);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/gamification', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (!userId && json.studentsList?.[0]) {
          setUserId(json.studentsList[0].uid);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAwardXp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch('/api/admin/gamification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'award_xp', userId, amount, reason }),
    });
    if (res.ok) {
      setMsg(`Awarded +${amount} XP successfully and synced leaderboard!`);
      setReason('');
      await loadData();
    }
  };

  const handleRevokeCert = async (code: string) => {
    if (!window.confirm(`Revoke certificate ${code}?`)) return;
    await fetch('/api/admin/gamification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revoke_certificate', certificateCode: code }),
    });
    await loadData();
  };

  if (loading || !data) {
    return (
      <div className="template-card p-10 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#3583C6]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="template-hero-banner p-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
          <Award className="h-4 w-4" /> XP, Badges &amp; Credentials
        </span>
        <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
          Gamification Management
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Audit XP transactions, award bonus recognition XP, track learning streaks, and manage certificates.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#DCE6C8] bg-[#F5F9EB] p-3.5 text-xs font-medium text-[#2C3A1D]">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Manual XP Grant */}
        <form onSubmit={handleAwardXp} className="template-card space-y-4 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-text-heading">
            <Zap className="h-4 w-4 text-[#4C7A2B]" /> Award Recognition XP
          </h2>
          <div>
            <label className="text-xs font-semibold text-text-muted">Student</label>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            >
              {data.studentsList.map((s) => (
                <option key={s.uid} value={s.uid}>
                  {s.full_name} ({s.roll_number || s.uid.slice(0, 6)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted">XP Amount (5–1000)</label>
            <input
              type="number"
              min={5}
              max={1000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted">Reason *</label>
            <input
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Lab Hackathon Winner"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            />
          </div>
          <SpecularButton type="submit" variant="blue" size="custom" className="w-full rounded-full px-5 py-2.5 text-xs font-semibold">
            Award XP &amp; Sync Leaderboard
          </SpecularButton>
        </form>

        {/* Badges Unlock Summary */}
        <div className="template-card p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-text-heading">
            <Trophy className="h-4 w-4 text-[#9A6700]" /> Academy Badges Unlock Telemetry
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {data.badges.map((b) => (
              <div
                key={b.slug}
                className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-text-heading">{b.title}</p>
                  <p className="text-[11px] text-text-muted">
                    {b.category} • +{b.xp_bonus} XP
                  </p>
                </div>
                <span className="rounded-full bg-[#E8F2FC] px-2.5 py-0.5 font-mono font-bold text-[#3583C6]">
                  {b.unlockedCount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Certificates + Top Streaks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="template-card p-6">
          <h2 className="font-display text-base font-bold text-text-heading">
            Issued Course Certificates ({data.certificates.length})
          </h2>
          {data.certificates.length === 0 ? (
            <p className="mt-3 text-xs text-text-muted">No certificates issued yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {data.certificates.map((c) => (
                <div
                  key={c.certificate_code}
                  className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-text-heading">{c.student_name}</p>
                    <p className="text-[11px] text-text-muted">
                      {c.course_title} • <span className="font-mono">{c.certificate_code}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevokeCert(c.certificate_code)}
                    className="rounded-lg p-1.5 text-[#B42318] hover:bg-[#FEECEC]"
                    title="Revoke certificate"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="template-card p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-text-heading">
            <Flame className="h-4 w-4 text-[#9A6700]" /> Top Learning Streaks
          </h2>
          {data.topStreaks.length === 0 ? (
            <p className="mt-3 text-xs text-text-muted">No active streaks recorded yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {data.topStreaks.map((s) => (
                <div
                  key={s.uid}
                  className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-xs"
                >
                  <span className="font-semibold text-text-heading">{s.full_name}</span>
                  <span className="font-mono text-[#9A6700]">
                    {s.current_streak}d current (best {s.longest_streak}d)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* XP Transactions Ledger */}
      <div className="template-card overflow-x-auto p-6">
        <h2 className="font-display text-base font-bold text-text-heading">Recent XP Transactions</h2>
        <table className="mt-3 w-full text-left text-xs">
          <thead className="border-b border-border-subtle text-[11px] uppercase text-text-muted">
            <tr>
              <th className="py-2 pr-3">Student</th>
              <th className="py-2 pr-3">Source</th>
              <th className="py-2 pr-3">Reference</th>
              <th className="py-2 pr-3">Amount</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {data.recentXp.map((tx) => (
              <tr key={tx.id}>
                <td className="py-2 pr-3 font-medium text-text-heading">{tx.user_name}</td>
                <td className="py-2 pr-3 capitalize">{tx.source_type.replace('_', ' ')}</td>
                <td className="py-2 pr-3 text-text-secondary">{tx.source_ref}</td>
                <td className="py-2 pr-3 font-mono font-bold text-[#4C7A2B]">+{tx.amount} XP</td>
                <td className="py-2 text-text-muted">{new Date(tx.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
