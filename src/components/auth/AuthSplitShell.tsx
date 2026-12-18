'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

/**
 * Clean two-column academic authentication layout using Amrita Sai's deep green (#0D2E21 / #123B2A)
 * and white card system with the Amrita Sai emblem featured on the green panel.
 */
export function AuthSplitShell({
  headline = 'Code Smarter. Build Faster. Learn Anywhere.',
  subheadline = 'Structured C, Python, SQL, and Web Development learning with real browser code execution.',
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
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg">
              <Image
                src="/images/asist-crest.png"
                alt="Amrita Sai emblem"
                width={34}
                height={34}
                className="shrink-0 object-contain"
              />
              <div className="flex flex-col leading-tight">
                <span className="font-display text-sm font-bold tracking-tight text-white">
                  Amrita Sai
                </span>
                <span className="text-[10px] font-medium text-[#EAF2EC]/75">
                  Coding &amp; Technology Learning
                </span>
              </div>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#EAF2EC]/85 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>

          {/* Centered Amrita Sai Logo in place of body text */}
          <div className="my-10 flex flex-col items-center justify-center text-center">
            <div className="relative h-52 w-52 sm:h-60 sm:w-60">
              <Image
                src="/images/asist-crest.png"
                alt="Amrita Sai Institute of Science and Technology logo"
                fill
                sizes="(max-width: 640px) 208px, 240px"
                priority
                className="object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.35)]"
              />
            </div>
            <span className="sr-only">{headline}</span>
            <span className="sr-only">{subheadline}</span>
          </div>

          <p className="border-t border-white/15 pt-4 text-center text-[11px] text-[#EAF2EC]/75">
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
