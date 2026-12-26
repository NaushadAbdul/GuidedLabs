'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Loader2, ShieldCheck } from 'lucide-react';
import { PdfCourseGeneratorPanel } from '@/app/admin/ai-control/PdfCourseGeneratorPanel';

interface AiControlPayload {
  providerConfigured: boolean;
  activeProvider: string;
  activeModel: string;
}

export default function AdminAiControlPage() {
  const [data, setData] = useState<AiControlPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ai-control', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
            <Bot className="h-4 w-4" /> AI Course Generation
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            AI Control Centre
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Convert educational PDFs into Basic-to-Advanced courses.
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

      <PdfCourseGeneratorPanel providerConfigured={data.providerConfigured} />
    </div>
  );
}
