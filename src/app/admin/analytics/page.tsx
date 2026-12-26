'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Loader2 } from 'lucide-react';
import { AreaLineChart } from '@/app/admin/analytics/AdminCharts';
import { IndividualStudentBoard } from '@/app/admin/analytics/IndividualStudentBoard';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import type {
  BlockedDomainAccount,
  IndividualStudentAnalysis,
} from '@/lib/admin/student-analytics';

interface AnalyticsPayload {
  dailyActivity: {
    date: string;
    label: string;
    activeUsers: number;
    submissions: number;
    aiCalls: number;
    xpAwarded: number;
  }[];
  monthlyActivity: {
    month: string;
    registrations: number;
    activeUsers: number;
    submissions: number;
    aiCalls: number;
  }[];
  students: IndividualStudentAnalysis[];
  blockedAccounts: BlockedDomainAccount[];
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/analytics', { cache: 'no-store' });
      const json = await r.json();
      if (r.ok) {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading || !data) {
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
            <BarChart3 className="h-4 w-4" /> Academic Intelligence
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            Analytics &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Daily &amp; monthly cohort engagement, individual @amritasai.org.in student course performance, XP trends, and verification.
          </p>
        </div>

        <SpecularButton
          href="/api/admin/analytics?format=csv"
          variant="blue"
          size="custom"
          className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          <Download className="h-4 w-4" /> Export CSV Report
        </SpecularButton>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="template-card p-6">
          <h2 className="font-display text-base font-bold text-text-heading">
            Daily Submissions (Last 14 Days)
          </h2>
          <div className="mt-4">
            <AreaLineChart
              seriesLabel="Submissions"
              data={data.dailyActivity.map((d) => ({ label: d.label, value: d.submissions }))}
            />
          </div>
        </div>

        <div className="template-card p-6">
          <h2 className="font-display text-base font-bold text-text-heading">
            Monthly Active Learners (Last 6 Months)
          </h2>
          <div className="mt-4">
            <AreaLineChart
              seriesLabel="Active Learners"
              color="#4C7A2B"
              data={data.monthlyActivity.map((m) => ({ label: m.month, value: m.activeUsers }))}
            />
          </div>
        </div>
      </div>

      <IndividualStudentBoard
        students={data.students ?? []}
        blockedAccounts={data.blockedAccounts ?? []}
        onRefresh={loadAnalytics}
      />
    </div>
  );
}
