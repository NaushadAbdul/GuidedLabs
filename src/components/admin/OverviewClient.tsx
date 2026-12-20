'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  History,
  Monitor,
  Plus,
  RefreshCw,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { AreaLineChart, BarDistributionChart, CompletionRing } from '@/components/admin/AdminCharts';

interface OverviewData {
  kpis: {
    totalRegisteredUsers: number;
    totalStudents: number;
    activeStudents7d: number;
    facultyMembers: number;
    adminUsers: number;
    publishedCourses: number;
    totalCourses: number;
    totalLessons: number;
    publishedLessons: number;
    exerciseSubmissions: number;
    assignmentSubmissions: number;
    totalSubmissions: number;
    exercisePassRate: number;
    avgCourseCompletionRate: number;
    aiMentorCalls: number;
    codingLabExecutions: number;
    certificatesIssued: number;
    assessmentsCompleted: number;
    avgAssessmentScore: number;
    totalXpAwarded: number;
  };
  courseCompletionRates: {
    slug: string;
    title: string;
    enrolledStudents: number;
    completedStudents: number;
    completionRate: number;
    avgProgressPercent: number;
  }[];
  dailyActivity: {
    date: string;
    label: string;
    activeUsers: number;
    submissions: number;
    aiCalls: number;
    executions: number;
    xpAwarded: number;
  }[];
  monthlyActivity: {
    month: string;
    registrations: number;
    activeUsers: number;
    submissions: number;
    aiCalls: number;
  }[];
  branchBreakdown: { branch: string; count: number }[];
  recentActivity: {
    id: string;
    type: string;
    title: string;
    subtitle: string;
    timestamp: string;
  }[];
}

export function OverviewClient({ initialData }: { initialData: OverviewData }) {
  const [data, setData] = useState<OverviewData>(initialData);
  const [liveSync, setLiveSync] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [nowClock, setNowClock] = useState<Date>(() => new Date());
  const [chartMetric, setChartMetric] = useState<'activeUsers' | 'submissions' | 'aiCalls' | 'xpAwarded'>('activeUsers');

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.ok) {
        const next = await res.json();
        setData(next);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowClock(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!liveSync) return;
    const id = setInterval(refresh, 15_000);
    return () => clearInterval(id);
  }, [liveSync, refresh]);

  const k = data.kpis;
  const activeRatio =
    k.totalStudents > 0 ? Math.min(100, Math.round((k.activeStudents7d / k.totalStudents) * 100)) : 0;

  const statCards = [
    {
      label: 'Total Students',
      value: k.totalStudents.toLocaleString(),
      sub: `${k.totalRegisteredUsers} accounts`,
      trend: `${k.activeStudents7d} active (7d)`,
      icon: Users,
      tint: 'bg-[#E1EEFC] text-[#2272C4]',
      trendColor: 'text-[#2D7A4D]',
    },
    {
      label: 'Published Courses',
      value: k.publishedCourses.toLocaleString(),
      sub: `${k.totalCourses} total • ${k.totalLessons} lessons`,
      trend: `${k.publishedLessons} live lessons`,
      icon: BookOpen,
      tint: 'bg-[#E6F4E7] text-[#2D8247]',
      trendColor: 'text-[#2D7A4D]',
    },
    {
      label: 'Total Submissions',
      value: k.totalSubmissions.toLocaleString(),
      sub: `${k.exerciseSubmissions} exercise • ${k.assignmentSubmissions} assign`,
      trend: `${k.exercisePassRate}% pass`,
      icon: ClipboardCheck,
      tint: 'bg-[#E9EAFC] text-[#4C54C7]',
      trendColor: 'text-[#2977C7]',
    },
    {
      label: 'AI & Coding Labs',
      value: (k.aiMentorCalls + k.codingLabExecutions).toLocaleString(),
      sub: `${k.aiMentorCalls} AI • ${k.codingLabExecutions} runs`,
      trend: `${k.certificatesIssued} certs`,
      icon: BarChart3,
      tint: 'bg-[#E1F4F1] text-[#1D8276]',
      trendColor: 'text-[#2D7A4D]',
    },
  ];

  const quickActionTiles = [
    {
      href: '/admin/users',
      label: 'Add Student',
      icon: UserPlus,
      tileBg: 'from-[#E5F0FC] to-[#D6E7FA]',
      iconBg: 'bg-[#C9E0F8] text-[#1C6BBF]',
    },
    {
      href: '/admin/courses',
      label: 'Add Course',
      icon: Plus,
      tileBg: 'from-[#E6F5E8] to-[#D7EEDC]',
      iconBg: 'bg-[#C5E8CC] text-[#267D42]',
    },
    {
      href: '/admin/assignments',
      label: 'Assignments',
      icon: ClipboardCheck,
      tileBg: 'from-[#ECEBFA] to-[#DFDDF6]',
      iconBg: 'bg-[#D3D1F4] text-[#4E4AC2]',
    },
    {
      href: '/admin/analytics',
      label: 'View Reports',
      icon: BarChart3,
      tileBg: 'from-[#FDF1DD] to-[#F9E7C9]',
      iconBg: 'bg-[#F5D6A0] text-[#B06C16]',
    },
  ];

  const chartSeriesLabel =
    chartMetric === 'activeUsers'
      ? 'Active Users'
      : chartMetric === 'submissions'
        ? 'Submissions'
        : chartMetric === 'aiCalls'
          ? 'AI Requests'
          : 'XP Awarded';

  const dateLabel = nowClock.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeLabel = nowClock.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-5">
      {/* Row 1: Welcome Back Banner w/ Campus Skyline + Live Date & Clock Card */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="template-hero-banner relative overflow-hidden p-6 sm:p-7 lg:col-span-9">
          {/* Right-side Faded Campus Building Skyline matching reference image */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] overflow-hidden sm:block"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 35%, black 85%, black 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 35%, black 85%, black 100%)',
            }}
          >
            <Image
              src="/images/campus-building.jpg"
              alt=""
              fill
              sizes="420px"
              className="object-cover object-center opacity-85"
            />
          </div>

          <div className="relative z-10 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6C8] bg-[#EEF5DE] px-3 py-0.5 text-[11px] font-semibold text-[#2C3A1D]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      liveSync ? 'animate-pulse bg-[#4C7A2B]' : 'bg-slate-400'
                    }`}
                  />
                  {liveSync ? 'Live Sync (15s)' : 'Paused'}
                </span>
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#2977C7]">
                  {k.totalXpAwarded.toLocaleString()} XP across platform
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-[#0A2D57] sm:text-[32px]">
                Welcome back, Admin!
              </h1>
              <p className="mt-1 max-w-lg text-sm text-[#48627E]">
                Here&apos;s real-time academic telemetry, curriculum activity, and student progress today.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLiveSync((v) => !v)}
                className="rounded-full border border-white/85 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#0A3566] shadow-sm transition hover:bg-white"
              >
                {liveSync ? 'Pause Auto-Sync' : 'Enable Auto-Sync'}
              </button>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#0A3566] shadow-sm transition hover:bg-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <Link
                href="/admin/courses"
                className="template-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> New Course
              </Link>
            </div>
          </div>
        </div>

        <div className="template-card flex flex-col justify-center p-5 lg:col-span-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#48627E]">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E5F0FC] text-[#2977C7]">
              <Calendar className="h-4 w-4" />
            </span>
            <span className="truncate">{dateLabel}</span>
          </div>
          <p className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#0A2D57]">
            {timeLabel}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#6E859C]">
            {k.facultyMembers} faculty • {k.adminUsers} admins active
          </p>
        </div>
      </section>

      {/* Row 2: 4 KPI Cards matching template */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="template-card flex items-center justify-between gap-3 p-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.tint}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-bold text-[#0A2D57]">{card.value}</p>
                  <p className="truncate text-xs font-semibold text-[#48627E]">{card.label}</p>
                  <p className="truncate text-[10px] text-[#6E859C]">{card.sub}</p>
                </div>
              </div>
              <span className={`shrink-0 text-[11px] font-semibold ${card.trendColor}`}>
                {card.trend}
              </span>
            </div>
          );
        })}
      </section>

      {/* Row 3: 3-Column Analytics + Quick Actions (2x2) + Recent Activity */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Learning Analytics */}
        <div className="template-card p-5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0A2D57]">
              <BarChart3 className="h-4 w-4 text-[#2977C7]" />
              Learning Analytics
            </h2>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['activeUsers', 'Active'],
                  ['submissions', 'Subs'],
                  ['aiCalls', 'AI'],
                  ['xpAwarded', 'XP'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMetric(key)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                    chartMetric === key
                      ? 'template-btn-blue'
                      : 'border border-white/80 bg-white/75 text-[#48627E] hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <AreaLineChart
              seriesLabel={chartSeriesLabel}
              data={data.dailyActivity.map((d) => ({
                label: d.label,
                value: d[chartMetric],
              }))}
            />
          </div>
        </div>

        {/* Quick Actions (Exact 2x2 Pastel Colored Squares matching template) */}
        <div className="template-card p-5 lg:col-span-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0A2D57]">
            <Zap className="h-4 w-4 text-[#2977C7]" />
            Quick Actions
          </h2>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {quickActionTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className={`flex flex-col items-center justify-center rounded-2xl border border-white/90 bg-gradient-to-br ${tile.tileBg} p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${tile.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-2.5 text-xs font-semibold text-[#0A2D57]">{tile.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="template-card p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0A2D57]">
              <History className="h-4 w-4 text-[#2977C7]" />
              Recent Activity
            </h2>
            <Link
              href="/admin/analytics"
              className="text-xs font-semibold text-[#2977C7] hover:underline"
            >
              View All →
            </Link>
          </div>

          {data.recentActivity.length === 0 ? (
            <p className="mt-6 text-center text-xs text-text-muted">No recent events recorded.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.recentActivity.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-white/80 bg-white/65 px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#2977C7]">
                      <Activity className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0A2D57]">{item.title}</p>
                      <p className="truncate text-[10px] text-[#48627E]">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#6E859C]">
                    {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Row 4: Top Courses + System / Platform Overview Rings */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Top Courses */}
        <div className="template-card p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0A2D57]">
              <Trophy className="h-4 w-4 text-[#C68A1E]" />
              Top Courses
            </h2>
            <Link
              href="/admin/courses"
              className="text-xs font-semibold text-[#2977C7] hover:underline"
            >
              View All →
            </Link>
          </div>

          {data.courseCompletionRates.length === 0 ? (
            <p className="mt-6 text-center text-xs text-text-muted">No course enrollment records yet.</p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {data.courseCompletionRates.slice(0, 4).map((course, idx) => (
                <div key={course.slug} className="flex items-center gap-3">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      idx === 0
                        ? 'bg-[#FCE9B8] text-[#8E5B08]'
                        : idx === 1
                          ? 'bg-[#E1ECF7] text-[#2977C7]'
                          : 'bg-[#E7F3E7] text-[#2D7A4D]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#0A2D57]">{course.title}</span>
                      <span className="shrink-0 font-mono font-bold text-[#0A2D57]">
                        {course.avgProgressPercent}%
                      </span>
                    </div>
                    <p className="text-[10px] text-[#6E859C]">
                      {course.enrolledStudents} enrolled • {course.completedStudents} completed
                    </p>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E1ECF7]">
                      <div
                        className="template-progress-fill h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(4, course.avgProgressPercent)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Platform & System Overview Rings matching 4 circular gauges */}
        <div className="template-card p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0A2D57]">
              <Monitor className="h-4 w-4 text-[#2977C7]" />
              Platform Overview
            </h2>
            <Link
              href="/admin/system-health"
              className="text-xs font-semibold text-[#2977C7] hover:underline"
            >
              System Health →
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <CompletionRing
              percent={k.avgCourseCompletionRate}
              label="Avg Completion"
              strokeColor="#2E81D3"
            />
            <CompletionRing
              percent={k.exercisePassRate}
              label="Exercise Pass Rate"
              strokeColor="#4FA85A"
            />
            <CompletionRing
              percent={k.avgAssessmentScore}
              label="Diagnostic Avg"
              strokeColor="#7E6CD4"
            />
            <CompletionRing
              percent={activeRatio}
              label="7d Active Share"
              valueText={`${activeRatio}%`}
              strokeColor="#22A89C"
            />
          </div>
        </div>
      </section>

      {/* Row 5: Branch Breakdown + Awards Highlight */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="template-card p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#0A2D57]">
            Student Distribution by Branch
          </h2>
          <p className="mt-0.5 text-xs text-[#6E859C]">Live breakdown from registered profiles</p>
          <div className="mt-4">
            <BarDistributionChart
              items={data.branchBreakdown.map((b) => ({
                label: b.branch,
                value: b.count,
              }))}
            />
          </div>
        </div>

        <div className="template-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0A2D57]">
              <Bot className="h-4 w-4 text-[#2977C7]" />
              Governance &amp; Credentials
            </h2>
            <p className="mt-1 text-xs text-[#48627E]">
              Manage AI PDF course generation, student analytics, and certificate audits directly.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/85 bg-white/75 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2D57]">
                <Award className="h-4 w-4 text-[#C68A1E]" />
                {k.certificatesIssued} Certs
              </div>
              <p className="mt-1 text-[11px] text-[#6E859C]">Issued credentials</p>
            </div>
            <div className="rounded-2xl border border-white/85 bg-white/75 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2D57]">
                <GraduationCap className="h-4 w-4 text-[#2977C7]" />
                {k.assessmentsCompleted} Tests
              </div>
              <p className="mt-1 text-[11px] text-[#6E859C]">Diagnostics scored</p>
            </div>
          </div>
          <Link
            href="/admin/ai-control"
            className="template-btn-blue mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
          >
            Open AI PDF-to-Course Studio →
          </Link>
        </div>
      </section>
    </div>
  );
}
