'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  MailCheck,
  Minus,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Zap,
} from 'lucide-react';
import type {
  BlockedDomainAccount,
  IndividualStudentAnalysis,
  StudentPerformanceTier,
  StudentVerificationStatus,
  XpTrendDirection,
} from '@/lib/admin/student-analytics';

function formatShortDate(iso?: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function VerificationBadge({ status }: { status: StudentVerificationStatus }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" /> Verified
      </span>
    );
  }
  if (status === 'blocked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
        <Ban className="h-3 w-3" /> Blocked
      </span>
    );
  }
  if (status === 'needs_review') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
        <AlertTriangle className="h-3 w-3" /> Needs Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <Clock className="h-3 w-3" /> Pending
    </span>
  );
}

function XpTrendBadge({
  trend,
  delta,
}: {
  trend: XpTrendDirection;
  delta: number;
}) {
  if (trend === 'increasing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        <TrendingUp className="h-3 w-3" /> +{delta} XP
      </span>
    );
  }
  if (trend === 'decreasing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
        <TrendingDown className="h-3 w-3" /> {delta} XP
      </span>
    );
  }
  if (trend === 'steady') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F1FA] px-2 py-0.5 text-[11px] font-semibold text-[#1D5B9B] dark:bg-sky-950/60 dark:text-sky-300">
        <Minus className="h-3 w-3" /> Steady
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
      <Minus className="h-3 w-3" /> Inactive
    </span>
  );
}

function PerformanceTierBadge({ tier }: { tier: StudentPerformanceTier }) {
  const styles: Record<StudentPerformanceTier, { label: string; cls: string }> = {
    excellent: {
      label: 'Excellent Standing',
      cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    on_track: {
      label: 'On Track',
      cls: 'bg-[#E8F1FA] text-[#1D5B9B] dark:bg-sky-950/60 dark:text-sky-300',
    },
    needs_attention: {
      label: 'Needs Attention',
      cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    },
    at_risk: {
      label: 'At Risk / Inactive',
      cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    },
  };
  const info = styles[tier];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

function StudentXpChart({
  timeline,
  mode,
}: {
  timeline: IndividualStudentAnalysis['xpTimeline14d'];
  mode: 'daily' | 'cumulative';
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (timeline.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-text-muted">
        No XP history recorded yet.
      </div>
    );
  }

  const width = 640;
  const height = 210;
  const padX = 36;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  if (mode === 'daily') {
    const maxAbs = Math.max(10, ...timeline.map((d) => Math.abs(d.dailyXp)));
    const hasNeg = timeline.some((d) => d.dailyXp < 0);
    const baselineY = hasNeg ? padY + innerH / 2 : padY + innerH;
    const scaleH = hasNeg ? innerH / 2 : innerH;
    const slotW = innerW / timeline.length;
    const barW = Math.max(10, slotW * 0.58);

    return (
      <div className="relative w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full overflow-visible">
          {[0, 0.5, 1].map((t) => {
            const y = padY + (hasNeg ? (1 - t) * (innerH / 2) : (1 - t) * innerH);
            const val = Math.round(t * maxAbs);
            return (
              <g key={t}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                />
                <text x={padX - 6} y={y + 3} textAnchor="end" className="fill-[var(--text-muted)] text-[10px]">
                  {val}
                </text>
              </g>
            );
          })}
          <line x1={padX} y1={baselineY} x2={width - padX} y2={baselineY} stroke="var(--border-subtle)" />

          {timeline.map((pt, idx) => {
            const x = padX + idx * slotW + (slotW - barW) / 2;
            const barH = Math.max(pt.dailyXp === 0 ? 2 : 4, (Math.abs(pt.dailyXp) / maxAbs) * scaleH);
            const y = pt.dailyXp >= 0 ? baselineY - barH : baselineY;
            const fill =
              pt.dailyXp > 0
                ? hoveredIdx === idx
                  ? '#296fab'
                  : '#3583C6'
                : pt.dailyXp < 0
                  ? '#E11D48'
                  : 'var(--border-subtle)';
            return (
              <g
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect x={x} y={y} width={barW} height={barH} rx={4} fill={fill} />
                {(idx % 2 === 0 || idx === timeline.length - 1) && (
                  <text
                    x={x + barW / 2}
                    y={height - 3}
                    textAnchor="middle"
                    className="fill-[var(--text-muted)] text-[10px]"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && timeline[hoveredIdx] && (
          <div className="pointer-events-none absolute right-2 top-1 rounded-xl border border-border-subtle bg-bg-secondary px-3 py-1.5 text-xs shadow-sm">
            <span className="font-semibold text-text-heading">{timeline[hoveredIdx].date}</span>
            <span className="ml-2 font-mono text-[#3583C6]">
              {timeline[hoveredIdx].dailyXp >= 0 ? '+' : ''}
              {timeline[hoveredIdx].dailyXp} XP
            </span>
            <span className="ml-2 text-text-muted">
              (Total: {timeline[hoveredIdx].cumulativeXp} XP)
            </span>
          </div>
        )}
      </div>
    );
  }

  const values = timeline.map((d) => d.cumulativeXp);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(minVal + 10, ...values);
  const span = maxVal - minVal;

  const points = timeline.map((d, idx) => {
    const x = padX + (timeline.length === 1 ? innerW / 2 : (idx / (timeline.length - 1)) * innerW);
    const y = padY + innerH - ((d.cumulativeXp - minVal) / span) * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padY + innerH} L ${points[0].x} ${padY + innerH} Z`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full overflow-visible">
        <defs>
          <linearGradient id="studentXpCumulGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4C7A2B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#4C7A2B" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + innerH - t * innerH;
          const val = Math.round(minVal + t * span);
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
              />
              <text x={padX - 6} y={y + 3} textAnchor="end" className="fill-[var(--text-muted)] text-[10px]">
                {val}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#studentXpCumulGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#4C7A2B"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <g key={p.date}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5.5 : 3.5}
              fill={hoveredIdx === idx ? '#3583C6' : '#4C7A2B'}
              stroke="var(--bg-secondary)"
              strokeWidth="2"
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
            {(idx % 2 === 0 || idx === points.length - 1) && (
              <text
                x={p.x}
                y={height - 3}
                textAnchor="middle"
                className="fill-[var(--text-muted)] text-[10px]"
              >
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="pointer-events-none absolute right-2 top-1 rounded-xl border border-border-subtle bg-bg-secondary px-3 py-1.5 text-xs shadow-sm">
          <span className="font-semibold text-text-heading">{points[hoveredIdx].date}</span>
          <span className="ml-2 font-mono text-[#4C7A2B]">{points[hoveredIdx].cumulativeXp} Total XP</span>
          <span className="ml-2 text-text-muted">
            ({points[hoveredIdx].dailyXp >= 0 ? '+' : ''}
            {points[hoveredIdx].dailyXp} today)
          </span>
        </div>
      )}
    </div>
  );
}

export function IndividualStudentBoard({
  students,
  blockedAccounts,
  onRefresh,
}: {
  students: IndividualStudentAnalysis[];
  blockedAccounts: BlockedDomainAccount[];
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentVerificationStatus>('all');
  const [trendFilter, setTrendFilter] = useState<'all' | XpTrendDirection>('all');
  const [selectedUid, setSelectedUid] = useState<string>(students[0]?.uid ?? '');
  const [chartMode, setChartMode] = useState<'daily' | 'cumulative'>('daily');
  const [noteInput, setNoteInput] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.verification_status !== statusFilter) return false;
      if (trendFilter !== 'all' && s.xpTrend !== trendFilter) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.roll_number.toLowerCase().includes(q) ||
        s.branch.toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter, trendFilter]);

  const selectedStudent = useMemo(() => {
    return (
      filteredStudents.find((s) => s.uid === selectedUid) ??
      students.find((s) => s.uid === selectedUid) ??
      filteredStudents[0] ??
      students[0] ??
      null
    );
  }, [filteredStudents, students, selectedUid]);

  const activeNonCollegeAccounts = blockedAccounts.filter((b) => !b.disabled);

  const summaryCounts = useMemo(() => {
    return {
      total: students.length,
      verified: students.filter((s) => s.verification_status === 'verified').length,
      increasing: students.filter((s) => s.xpTrend === 'increasing').length,
      decreasing: students.filter((s) => s.xpTrend === 'decreasing').length,
    };
  }, [students]);

  const runAction = async (payload: Record<string, unknown>, label: string) => {
    setBusyAction(label);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error || 'Action failed.' });
      } else {
        setFeedback({
          ok: true,
          msg:
            label === 'block-domain'
              ? `Blocked ${json.blockedCount ?? 0} non-@amritasai.org.in account(s).`
              : 'Student verification status updated.',
        });
        setNoteInput('');
        await onRefresh();
      }
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Domain Guard & Summary Banner */}
      <div className="template-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F1FA] px-3 py-1 text-[11px] font-semibold text-[#1D5B9B] dark:bg-sky-950/60 dark:text-sky-300">
                <MailCheck className="h-3.5 w-3.5" /> @amritasai.org.in Only Policy Enforced
              </span>
              {blockedAccounts.length === 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> 0 Unauthorized Email Domains
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                  <ShieldAlert className="h-3.5 w-3.5" /> {blockedAccounts.length} Non-College Account(s) Detected
                  ({activeNonCollegeAccounts.length} unblocked)
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-lg font-bold text-text-heading">
              Individual Student Analysis &amp; Verification Board
            </h2>
            <p className="text-xs text-text-muted">
              Showing {summaryCounts.total} @amritasai.org.in login members · {summaryCounts.verified} verified ·{' '}
              {summaryCounts.increasing} XP increasing · {summaryCounts.decreasing} XP decreasing
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeNonCollegeAccounts.length > 0 && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction({ action: 'block_non_college_accounts' }, 'block-domain')}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {busyAction === 'block-domain' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Ban className="h-3.5 w-3.5" />
                )}
                Block All Non-College Emails ({activeNonCollegeAccounts.length})
              </button>
            )}
            <a
              href="/api/admin/analytics?format=csv&scope=students"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-primary px-4 py-2 text-xs font-semibold text-text-heading hover:bg-bg-elevated"
            >
              Export Student CSV
            </a>
          </div>
        </div>

        {blockedAccounts.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs dark:border-rose-900/50 dark:bg-rose-950/30">
            <p className="font-semibold text-rose-800 dark:text-rose-300">
              Non-@amritasai.org.in Accounts (Excluded from Student Analytics &amp; Blocked from Login):
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {blockedAccounts.map((acc) => (
                <div
                  key={acc.uid}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-2.5 py-1 dark:border-rose-900/60 dark:bg-bg-secondary"
                >
                  <span className="font-mono text-[11px] text-text-heading">{acc.email}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      acc.disabled
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {acc.disabled ? 'Blocked' : 'Active — Block'}
                  </span>
                  {!acc.disabled && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction(
                          {
                            action: 'toggle_block_student',
                            uid: acc.uid,
                            disabled: true,
                            note: 'Non-@amritasai.org.in email blocked',
                          },
                          `block-${acc.uid}`
                        )
                      }
                      className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-700"
                    >
                      Block
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-3 rounded-xl border p-3 text-xs font-medium ${
              feedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </div>

      {/* Master-Detail Individual Student Board */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Roster: @amritasai.org.in Login Members */}
        <div className="template-card flex flex-col p-5 lg:col-span-4">
          <h3 className="font-display text-sm font-bold text-text-heading">
            @amritasai.org.in Login Members ({filteredStudents.length})
          </h3>

          <div className="mt-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, roll no, email..."
                className="w-full rounded-xl border border-border-subtle bg-bg-primary py-2 pl-8 pr-3 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | StudentVerificationStatus)}
                aria-label="Filter by verification status"
                className="rounded-xl border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="verified">Verified</option>
                <option value="pending">Pending</option>
                <option value="needs_review">Needs Review</option>
                <option value="blocked">Blocked</option>
              </select>

              <select
                value={trendFilter}
                onChange={(e) => setTrendFilter(e.target.value as 'all' | XpTrendDirection)}
                aria-label="Filter by XP trend"
                className="rounded-xl border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
              >
                <option value="all">All XP Trends</option>
                <option value="increasing">XP Increasing</option>
                <option value="decreasing">XP Decreasing</option>
                <option value="steady">XP Steady</option>
                <option value="inactive">Inactive (0 XP)</option>
              </select>
            </div>
          </div>

          <div className="mt-4 max-h-[680px] space-y-2 overflow-y-auto pr-1">
            {filteredStudents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-subtle p-6 text-center text-xs text-text-muted">
                No @amritasai.org.in members match your current filters.
              </div>
            ) : (
              filteredStudents.map((s) => {
                const isSelected = selectedStudent?.uid === s.uid;
                return (
                  <button
                    key={s.uid}
                    type="button"
                    onClick={() => {
                      setSelectedUid(s.uid);
                      setNoteInput(s.verification_note || '');
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#3583C6] bg-[#E8F1FA]/70 shadow-sm dark:bg-sky-950/30'
                        : 'border-border-subtle bg-bg-primary hover:border-[#9EC4E6] hover:bg-bg-elevated'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-text-heading">{s.full_name}</p>
                        <p className="truncate font-mono text-[11px] text-[#3583C6]">{s.email}</p>
                      </div>
                      <VerificationBadge status={s.verification_status} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-text-muted">
                        {s.roll_number} · Yr {s.year_of_study}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-text-heading">
                          {s.totalXp} XP
                        </span>
                        <XpTrendBadge trend={s.xpTrend} delta={s.xpDelta7d} />
                      </div>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg-elevated">
                        <div
                          className="template-progress-fill h-full rounded-full"
                          style={{ width: `${Math.max(2, s.overallCourseProgressPercent)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-text-muted">
                        {s.overallCourseProgressPercent}%
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Panel: Individual Student Analysis Board */}
        <div className="space-y-6 lg:col-span-8">
          {!selectedStudent ? (
            <div className="template-card p-10 text-center text-sm text-text-muted">
              Select an @amritasai.org.in student from the list to inspect their individual performance, XP trajectory, and verification status.
            </div>
          ) : (
            <>
              {/* Identity & Verification Control Card */}
              <div className="template-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-text-heading">
                        {selectedStudent.full_name}
                      </h3>
                      <VerificationBadge status={selectedStudent.verification_status} />
                      <PerformanceTierBadge tier={selectedStudent.performanceTier} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#3583C6]">{selectedStudent.email}</p>
                    <p className="mt-1 text-xs text-text-secondary">
                      Roll: <span className="font-semibold text-text-heading">{selectedStudent.roll_number}</span> ·{' '}
                      {selectedStudent.branch} · Year {selectedStudent.year_of_study} · Role:{' '}
                      <span className="uppercase">{selectedStudent.role}</span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 text-right text-[11px] text-text-muted">
                    <span>
                      Last Login:{' '}
                      <strong className="text-text-heading">
                        {formatShortDate(selectedStudent.lastSignInTime)}
                      </strong>
                    </span>
                    <span>
                      Email Verified:{' '}
                      <strong className={selectedStudent.emailVerified ? 'text-emerald-600' : 'text-amber-600'}>
                        {selectedStudent.emailVerified ? 'Yes' : 'Pending'}
                      </strong>{' '}
                      · Onboarding:{' '}
                      <strong className="text-text-heading">
                        {selectedStudent.onboarding_completed ? 'Complete' : 'Pending'}
                      </strong>
                    </span>
                    {selectedStudent.verified_at && (
                      <span>
                        Verified on {formatShortDate(selectedStudent.verified_at)} by{' '}
                        {selectedStudent.verified_by}
                      </span>
                    )}
                  </div>
                </div>

                {/* Admin Verification & Status Controls */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add verification remark (optional)..."
                    className="min-w-[200px] flex-1 rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busyAction !== null || selectedStudent.disabled}
                    onClick={() =>
                      runAction(
                        {
                          action: 'verify_student',
                          uid: selectedStudent.uid,
                          status: 'verified',
                          note: noteInput,
                        },
                        'verify'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4C7A2B] px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Verify Student
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null || selectedStudent.disabled}
                    onClick={() =>
                      runAction(
                        {
                          action: 'verify_student',
                          uid: selectedStudent.uid,
                          status: 'needs_review',
                          note: noteInput,
                        },
                        'review'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> Flag Review
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      runAction(
                        {
                          action: 'toggle_block_student',
                          uid: selectedStudent.uid,
                          disabled: !selectedStudent.disabled,
                          note: noteInput,
                        },
                        'block'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                      selectedStudent.disabled
                        ? 'bg-[#3583C6] text-white hover:brightness-110'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {selectedStudent.disabled ? 'Unblock Account' : 'Block Login'}
                  </button>
                </div>
              </div>

              {/* 4 Individual KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="template-card p-4">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>Total XP &amp; Level</span>
                    <Zap className="h-4 w-4 text-[#3583C6]" />
                  </div>
                  <p className="mt-1.5 font-display text-2xl font-bold text-text-heading">
                    {selectedStudent.totalXp} XP
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    Level {selectedStudent.level} · {selectedStudent.levelTitle}
                  </p>
                </div>

                <div className="template-card p-4">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>XP Momentum (7d)</span>
                    {selectedStudent.xpTrend === 'decreasing' ? (
                      <TrendingDown className="h-4 w-4 text-rose-600" />
                    ) : (
                      <TrendingUp className="h-4 w-4 text-[#4C7A2B]" />
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="font-display text-2xl font-bold text-text-heading">
                      {selectedStudent.xpLast7d} XP
                    </span>
                    <XpTrendBadge trend={selectedStudent.xpTrend} delta={selectedStudent.xpDelta7d} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    Prev 7d: {selectedStudent.xpPrev7d} XP
                    {selectedStudent.xpChangePercent !== null
                      ? ` (${selectedStudent.xpChangePercent >= 0 ? '+' : ''}${selectedStudent.xpChangePercent}%)`
                      : ''}
                  </p>
                </div>

                <div className="template-card p-4">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>Course Progress</span>
                    <BookOpen className="h-4 w-4 text-[#3583C6]" />
                  </div>
                  <p className="mt-1.5 font-display text-2xl font-bold text-text-heading">
                    {selectedStudent.overallCourseProgressPercent}%
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    {selectedStudent.totalLessonsCompleted}/{selectedStudent.totalPublishedLessons} lessons ·{' '}
                    {selectedStudent.completedCoursesCount} completed
                  </p>
                </div>

                <div className="template-card p-4">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>Accuracy &amp; Streak</span>
                    <Flame className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-1.5 font-display text-2xl font-bold text-text-heading">
                    {selectedStudent.exercisePassRate}%
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    {selectedStudent.exercisesPassed}/{selectedStudent.exercisesAttempted} labs · Streak{' '}
                    {selectedStudent.currentStreak}d (Best {selectedStudent.longestStreak}d)
                  </p>
                </div>
              </div>

              {/* XP Progression Chart & Ledger */}
              <div className="template-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-base font-bold text-text-heading">
                      XP Progression — Increasing &amp; Decreasing Trend (14 Days)
                    </h4>
                    <p className="text-xs text-text-muted">
                      Compares last 7 days ({selectedStudent.xpLast7d} XP) vs previous 7 days (
                      {selectedStudent.xpPrev7d} XP)
                    </p>
                  </div>
                  <div className="inline-flex rounded-full border border-border-subtle bg-bg-primary p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setChartMode('daily')}
                      className={`rounded-full px-3 py-1 font-semibold transition ${
                        chartMode === 'daily'
                          ? 'bg-[#3583C6] text-white'
                          : 'text-text-secondary hover:text-text-heading'
                      }`}
                    >
                      Daily XP
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('cumulative')}
                      className={`rounded-full px-3 py-1 font-semibold transition ${
                        chartMode === 'cumulative'
                          ? 'bg-[#4C7A2B] text-white'
                          : 'text-text-secondary hover:text-text-heading'
                      }`}
                    >
                      Cumulative XP
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <StudentXpChart timeline={selectedStudent.xpTimeline14d} mode={chartMode} />
                </div>

                <div className="mt-5 grid gap-4 border-t border-border-subtle pt-4 md:grid-cols-2">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      XP Breakdown by Source
                    </h5>
                    {selectedStudent.xpBySource.length === 0 ? (
                      <p className="mt-2 text-xs text-text-muted">No XP earned yet.</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedStudent.xpBySource.map((src) => (
                          <span
                            key={src.source}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1 text-xs"
                          >
                            <span className="capitalize text-text-secondary">
                              {src.source.replace(/_/g, ' ')}
                            </span>
                            <span className="font-mono font-bold text-text-heading">
                              {src.amount >= 0 ? `+${src.amount}` : src.amount}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      Recent XP Activity
                    </h5>
                    {selectedStudent.recentXpTransactions.length === 0 ? (
                      <p className="mt-2 text-xs text-text-muted">No XP transactions recorded.</p>
                    ) : (
                      <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                        {selectedStudent.recentXpTransactions.slice(0, 6).map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-bg-primary px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium capitalize text-text-heading">
                                {tx.source_type.replace(/_/g, ' ')}
                              </span>
                              {tx.source_ref && (
                                <span className="ml-1.5 truncate text-text-muted">· {tx.source_ref}</span>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span
                                className={`font-mono font-bold ${
                                  tx.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} XP
                              </span>
                              <span className="text-[10px] text-text-muted">
                                {formatShortDate(tx.created_at)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Performance Over Courses */}
              <div className="template-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-base font-bold text-text-heading">
                      Performance Over Courses
                    </h4>
                    <p className="text-xs text-text-muted">
                      Lesson completion, lab exercises, module exams, grand test, and certificates per course
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <Award className="h-4 w-4 text-[#4C7A2B]" />
                    <span>{selectedStudent.certificatesCount} Certificate(s)</span>
                  </div>
                </div>

                {selectedStudent.coursePerformance.length === 0 ? (
                  <p className="mt-4 text-xs text-text-muted">No published courses found.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wider text-text-muted">
                          <th className="pb-2 pr-3">Course</th>
                          <th className="pb-2 pr-3">Lessons</th>
                          <th className="pb-2 pr-3">Labs Pass</th>
                          <th className="pb-2 pr-3">Module Exams</th>
                          <th className="pb-2 pr-3">Grand Test</th>
                          <th className="pb-2">Status / Cert</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {selectedStudent.coursePerformance.map((cp) => (
                          <tr key={cp.courseSlug}>
                            <td className="py-3 pr-3">
                              <p className="font-semibold text-text-heading">{cp.courseTitle}</p>
                              <p className="text-[11px] text-text-muted">{cp.category}</p>
                            </td>
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-2">
                                <div className="h-2 w-20 overflow-hidden rounded-full bg-bg-elevated">
                                  <div
                                    className="template-progress-fill h-full rounded-full"
                                    style={{ width: `${Math.max(3, cp.progressPercent)}%` }}
                                  />
                                </div>
                                <span className="font-mono font-semibold text-text-heading">
                                  {cp.completedLessons}/{cp.totalLessons} ({cp.progressPercent}%)
                                </span>
                              </div>
                            </td>
                            <td className="py-3 pr-3 font-mono">
                              {cp.exercisesAttempted > 0
                                ? `${cp.exercisesPassed}/${cp.exercisesAttempted} (${cp.exercisePassRate}%)`
                                : '—'}
                            </td>
                            <td className="py-3 pr-3 font-mono">
                              {cp.moduleExamsPassed}/{cp.moduleExamsTotal}
                              {cp.avgModuleExamScore !== null ? ` (${cp.avgModuleExamScore}%)` : ''}
                            </td>
                            <td className="py-3 pr-3 font-mono">
                              {cp.grandExamScore !== null
                                ? `${cp.grandExamScore}% ${cp.grandExamPassed ? '✓' : ''}`
                                : '—'}
                            </td>
                            <td className="py-3">
                              {cp.certificateCode ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  <Award className="h-3 w-3" /> {cp.certificateCode}
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    cp.status === 'completed'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : cp.status === 'in_progress'
                                        ? 'bg-[#E8F1FA] text-[#1D5B9B] dark:bg-sky-950/60 dark:text-sky-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                  }`}
                                >
                                  {cp.status === 'completed'
                                    ? 'Completed'
                                    : cp.status === 'in_progress'
                                      ? 'In Progress'
                                      : 'Not Started'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Assignments & Diagnostic Snapshot */}
              <div className="template-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-text-heading">
                    Assignments &amp; Assessment Summary
                  </h4>
                  <div className="flex flex-wrap gap-3 text-xs text-text-muted">
                    <span>
                      Diagnostic Score:{' '}
                      <strong className="text-text-heading">
                        {selectedStudent.diagnosticScore !== null
                          ? `${selectedStudent.diagnosticScore}%`
                          : 'Not Taken'}
                      </strong>
                    </span>
                    <span>
                      Avg Exam Score:{' '}
                      <strong className="text-text-heading">
                        {selectedStudent.avgExamScore !== null
                          ? `${selectedStudent.avgExamScore}%`
                          : '—'}
                      </strong>
                    </span>
                    <span>
                      Avg Assignment Score:{' '}
                      <strong className="text-text-heading">
                        {selectedStudent.avgAssignmentScore !== null
                          ? `${selectedStudent.avgAssignmentScore}%`
                          : '—'}
                      </strong>
                    </span>
                  </div>
                </div>

                {selectedStudent.recentAssignments.length === 0 ? (
                  <p className="mt-3 text-xs text-text-muted">No assignment submissions recorded yet.</p>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {selectedStudent.recentAssignments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-text-heading">{a.title}</p>
                          <p className="text-[11px] text-text-muted">
                            {a.language} · {formatShortDate(a.submitted_at)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            a.status === 'reviewed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {a.score !== null ? `${a.score}%` : a.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
