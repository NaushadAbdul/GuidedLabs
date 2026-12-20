'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Award,
  BookOpen,
  Bot,
  ClipboardCheck,
  GraduationCap,
  Megaphone,
  Plus,
  RefreshCw,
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
    if (!liveSync) return;
    const id = setInterval(refresh, 15_000);
    return () => clearInterval(id);
  }, [liveSync, refresh]);

  const k = data.kpis;

  const statCards = [
    {
      label: 'Registered Students',
      value: k.totalStudents,
      sub: `${k.activeStudents7d} active (7d) • ${k.facultyMembers} faculty`,
      icon: Users,
      tint: 'bg-[#E8F2FC] text-[#3583C6]',
    },
    {
      label: 'Published Courses',
      value: k.publishedCourses,
      sub: `${k.totalCourses} total • ${k.totalLessons} lessons`,
      icon: BookOpen,
      tint: 'bg-[#EAF4DF] text-[#4C7A2B]',
    },
    {
      label: 'Total Submissions',
      value: k.totalSubmissions,
      sub: `${k.exercisePassRate}% exercise pass rate`,
      icon: ClipboardCheck,
      tint: 'bg-[#E8F2FC] text-[#2B6BA3]',
    },
    {
      label: 'AI Mentor Calls',
      value: k.aiMentorCalls,
      sub: `${k.codingLabExecutions} coding lab runs`,
      icon: Bot,
      tint: 'bg-[#FEF7E6] text-[#9A6700]',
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

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="template-hero-banner p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6C8] bg-[#EEF5DE] px-3 py-0.5 text-[11px] font-semibold text-[#2C3A1D]">
                <span className={`h-2 w-2 rounded-full ${liveSync ? 'animate-pulse bg-[#4C7A2B]' : 'bg-slate-400'}`} />
                {liveSync ? 'Live Database Sync (15s)' : 'Manual Sync'}
              </span>
              <span className="font-mono text-xs text-text-muted">
                {k.totalRegisteredUsers} accounts • {k.certificatesIssued} certificates
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-text-heading sm:text-[32px]">
              CodeQuest Admin Overview
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Real-time academic telemetry, curriculum publishing, AI governance, and student progress.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLiveSync((v) => !v)}
              className="rounded-full border border-[#C6DAEB] bg-white/85 px-3.5 py-2 text-xs font-semibold text-text-heading transition hover:bg-white dark:border-border-subtle dark:bg-bg-secondary"
            >
              {liveSync ? 'Pause Auto-Sync' : 'Enable Auto-Sync'}
            </button>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DAEB] bg-white/85 px-3.5 py-2 text-xs font-semibold text-text-heading transition hover:bg-white dark:border-border-subtle dark:bg-bg-secondary"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              href="/admin/courses"
              className="template-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" /> New Course
            </Link>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { href: '/admin/users', label: 'Manage Users', icon: Users },
            { href: '/admin/lessons', label: 'Add Lesson', icon: BookOpen },
            { href: '/admin/assignments', label: 'Inspect Submissions', icon: ClipboardCheck },
            { href: '/admin/announcements', label: 'Publish Announcement', icon: Megaphone },
            { href: '/admin/ai-control', label: 'AI Controls', icon: Bot },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.href}
                href={qa.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-text-heading shadow-sm transition hover:bg-white dark:border-border-subtle dark:bg-bg-secondary/90"
              >
                <Icon className="h-3.5 w-3.5 text-[#3583C6]" />
                {qa.label}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="template-card flex items-center gap-4 p-5">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.tint}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-text-muted">{card.label}</p>
                <p className="font-display text-2xl font-bold text-text-heading">{card.value}</p>
                <p className="truncate text-[11px] text-text-secondary">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Secondary KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-4">
        <div className="template-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-text-muted">Avg Course Completion</p>
            <p className="font-display text-xl font-bold text-text-heading">{k.avgCourseCompletionRate}%</p>
          </div>
          <CompletionRing percent={k.avgCourseCompletionRate} label="Avg" size={64} />
        </div>
        <div className="template-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-text-muted">Diagnostic Avg Score</p>
            <p className="font-display text-xl font-bold text-text-heading">{k.avgAssessmentScore}%</p>
            <p className="text-[11px] text-text-muted">{k.assessmentsCompleted} attempts</p>
          </div>
          <GraduationCap className="h-7 w-7 text-[#3583C6]" />
        </div>
        <div className="template-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-text-muted">Total Platform XP</p>
            <p className="font-display text-xl font-bold text-text-heading">{k.totalXpAwarded.toLocaleString()}</p>
            <p className="text-[11px] text-text-muted">Verified XP ledger</p>
          </div>
          <Zap className="h-7 w-7 text-[#4C7A2B]" />
        </div>
        <div className="template-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-text-muted">Certificates Issued</p>
            <p className="font-display text-xl font-bold text-text-heading">{k.certificatesIssued}</p>
            <p className="text-[11px] text-text-muted">PDF verified credentials</p>
          </div>
          <Award className="h-7 w-7 text-[#9A6700]" />
        </div>
      </section>

      {/* Interactive Activity Chart + Course Completion */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="template-card p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-text-heading">
                14-Day Platform Activity
              </h2>
              <p className="text-xs text-text-muted">
                Real-time daily telemetry from Firestore collections
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['activeUsers', 'Active Users'],
                  ['submissions', 'Submissions'],
                  ['aiCalls', 'AI Calls'],
                  ['xpAwarded', 'XP'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMetric(key)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    chartMetric === key
                      ? 'template-nav-active'
                      : 'border border-border-subtle bg-bg-subtle text-text-secondary hover:bg-bg-elevated'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <AreaLineChart
              seriesLabel={chartSeriesLabel}
              data={data.dailyActivity.map((d) => ({
                label: d.label,
                value: d[chartMetric],
              }))}
            />
          </div>
        </div>

        <div className="template-card p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-text-heading">
              Course Completion Rates
            </h2>
            <Link href="/admin/courses" className="text-xs font-semibold text-[#3583C6] hover:underline">
              Manage →
            </Link>
          </div>
          <p className="mt-0.5 text-xs text-text-muted">
            Average progress &amp; full completions across published courses
          </p>
          <div className="mt-5">
            <BarDistributionChart
              items={data.courseCompletionRates.map((c) => ({
                label: c.title,
                value: c.avgProgressPercent,
                sub: `${c.enrolledStudents} enrolled, ${c.completedStudents} finished`,
              }))}
              valueSuffix="%"
            />
          </div>
        </div>
      </section>

      {/* Branch Distribution + Recent Live Activity */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="template-card p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-text-heading">
            Student Distribution by Branch
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">Live breakdown from registered profiles</p>
          <div className="mt-4">
            <BarDistributionChart
              items={data.branchBreakdown.map((b) => ({
                label: b.branch,
                value: b.count,
              }))}
            />
          </div>
        </div>

        <div className="template-card p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-text-heading">
              <Activity className="h-4 w-4 text-[#3583C6]" /> Recent Platform Activity
            </h2>
          </div>

          {data.recentActivity.length === 0 ? (
            <p className="mt-4 text-sm text-text-muted">No recorded platform events yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-border-subtle">
              {data.recentActivity.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-text-primary">{item.title}</p>
                    <p className="truncate text-[11px] text-text-muted">{item.subtitle}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-[10px] font-semibold uppercase text-text-heading">
                      {item.type}
                    </span>
                    <p className="mt-0.5 text-[10px] text-text-muted">
                      {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
