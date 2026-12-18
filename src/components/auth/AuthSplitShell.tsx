'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

/**
 * Architectural steel-blue & floating white split authentication shell.
 * Displays the watermark-free Amrita Sai (ASIST Paritala) crest on the dark glass left panel
 * alongside a floating crisp white form panel on the right.
 */
export function AuthSplitShell({
  headline = 'Code Smarter. Build Faster. Learn Anywhere.',
  subheadline = 'From fundamentals to interactive AI projects, ASIST Guided labs helps you practice real code across devices.',
  maxWidthClass = 'max-w-5xl',
  children,
}: {
  headline?: string;
  subheadline?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent px-4 py-8 text-slate-900 sm:px-6 lg:py-12">
      <div
        className={`relative grid w-full ${maxWidthClass} overflow-hidden rounded-[24px] bg-[#091526] p-3 shadow-[0_28px_80px_-18px_rgba(15,23,42,0.32)] sm:p-4 lg:grid-cols-12 lg:gap-4`}
      >
        {/* Architectural Faceted Dark Steel-Blue Glass Backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 760"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glass-sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#07111f" />
              <stop offset="50%" stopColor="#0f2542" />
              <stop offset="100%" stopColor="#091628" />
            </linearGradient>
            <linearGradient id="facet-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e4976" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#0a192f" stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id="facet-b" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b7bb8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0c1f3a" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <rect width="1200" height="760" fill="url(#glass-sky)" />
          <polygon points="0,0 440,0 260,340 0,210" fill="url(#facet-a)" />
          <polygon points="440,0 740,0 520,390 260,340" fill="url(#facet-b)" />
          <polygon points="0,210 260,340 160,640 0,520" fill="#0d223d" opacity="0.7" />
          <polygon points="260,340 520,390 420,760 160,640" fill="url(#facet-a)" />
          <polygon points="520,390 880,260 720,760 420,760" fill="#081629" opacity="0.85" />
          <g stroke="rgba(147, 197, 253, 0.22)" strokeWidth="1.2">
            <line x1="440" y1="0" x2="260" y2="340" />
            <line x1="260" y1="340" x2="520" y2="390" />
            <line x1="520" y1="390" x2="740" y2="0" />
            <line x1="260" y1="340" x2="160" y2="640" />
            <line x1="520" y1="390" x2="420" y2="760" />
            <line x1="0" y1="210" x2="260" y2="340" />
            <line x1="160" y1="640" x2="0" y2="760" />
          </g>
        </svg>

        {/* Left Dark Architectural Hero Panel + Amrita Sai Crest */}
        <div className="relative z-10 flex flex-col justify-between px-4 py-4 text-white sm:px-6 sm:py-5 lg:col-span-6">
          {/* Top Brand + Back to Website */}
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src="/images/asist-crest.png"
                alt="ASIST college emblem"
                width={32}
                height={32}
                className="shrink-0 object-contain"
              />
              <div className="flex flex-col leading-none">
                <span className="font-display text-sm font-bold tracking-tight text-white">
                  ASIST
                </span>
                <span className="text-[9px] font-medium uppercase tracking-widest text-slate-300">
                  Guided labs
                </span>
              </div>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200/85 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Website
            </Link>
          </div>

          {/* Centered Amrita Sai Crest Emblem */}
          <div className="my-6 flex flex-col items-center justify-center sm:my-8">
            <div className="relative h-44 w-44 sm:h-52 sm:w-52">
              <Image
                src="/images/asist-crest.png"
                alt="Amrita Sai Institute of Science and Technology Paritala emblem"
                fill
                sizes="(max-width: 640px) 176px, 208px"
                priority
                className="object-contain drop-shadow-[0_18px_36px_rgba(30,64,175,0.42)]"
              />
            </div>
            <span className="mt-2 rounded-full border border-sky-200/20 bg-slate-950/45 px-3 py-0.5 text-[11px] font-medium tracking-wide text-sky-100/90 backdrop-blur-sm">
              Amrita Sai Institute of Science &amp; Technology • Paritala
            </span>
          </div>

          {/* Bottom Editorial Headline & Minimal Slider Indicator */}
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-[28px]">
              {headline}
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300/85 sm:text-sm">
              {subheadline}
            </p>
            <div className="mt-5 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-1 w-5 rounded-full bg-white" />
              <span className="h-1 w-1.5 rounded-full bg-white/35" />
              <span className="h-1 w-1.5 rounded-full bg-white/35" />
            </div>
          </div>
        </div>

        {/* Right Floating Pure White Card */}
        <div className="relative z-10 flex flex-col justify-center rounded-[18px] bg-white px-6 py-7 text-slate-900 shadow-[0_12px_36px_rgba(2,6,23,0.28)] sm:px-10 sm:py-9 lg:col-span-6">
          {children}
        </div>
      </div>
    </div>
  );
}
