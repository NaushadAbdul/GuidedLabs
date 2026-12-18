'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CheckCircle2, Code2, ShieldCheck } from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';

/**
 * Clean two-column academic authentication layout using Amrita Sai's deep green (#0D2E21 / #123B2A)
 * and white card system without unverified university seals.
 */
export function AuthSplitShell({
  headline = 'Structured Programming & Technical Learning',
  subheadline = 'Practise fundamentals, trace execution flows, complete assessments, and track verified progress in one unified workspace.',
  maxWidthClass = 'max-w-5xl',
  children,
}: {
  headline?: string;
  subheadline?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7F5] px-4 py-8 text-[#24332C] sm:px-6 lg:py-12">
      <div
        className={`grid w-full ${maxWidthClass} overflow-hidden rounded-xl border border-[#DCE4DE] bg-white shadow-card lg:grid-cols-12`}
      >
        {/* Left Deep Green Academic Info Panel */}
        <div className="flex flex-col justify-between bg-[#0D2E21] px-6 py-7 text-white sm:px-8 sm:py-8 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="rounded-lg">
              <AcademyLogo size={34} inverted />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#EAF2EC]/85 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>

          <div className="my-8 space-y-5">
            <span className="inline-block rounded-md border border-[#B68A45]/45 bg-[#123B2A] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#EAF2EC]">
              Student Learning Portal
            </span>
            <h2 className="font-display text-2xl font-bold leading-snug tracking-tight text-white sm:text-[26px]">
              {headline}
            </h2>
            <p className="text-sm leading-relaxed text-[#EAF2EC]/80">{subheadline}</p>

            <ul className="space-y-2.5 pt-2 text-xs text-[#EAF2EC]/90">
              <li className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 shrink-0 text-[#B68A45]" />
                <span>Structured C, Python, SQL &amp; Web Development curricula</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Code2 className="h-4 w-4 shrink-0 text-[#B68A45]" />
                <span>Interactive browser code sandboxes with test evaluation</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B68A45]" />
                <span>Personal email registration with persistent progress tracking</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#B68A45]" />
                <span>Core student courses available free of charge</span>
              </li>
            </ul>
          </div>

          <p className="border-t border-white/15 pt-4 text-[11px] text-[#EAF2EC]/70">
            Amrita Sai • Coding &amp; Technology Learning Platform
          </p>
        </div>

        {/* Right Clean White Form Panel */}
        <div className="flex flex-col justify-center bg-white px-6 py-8 text-[#24332C] sm:px-10 sm:py-10 lg:col-span-7">
          {children}
        </div>
      </div>
    </div>
  );
}
