'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Cpu, Trophy } from 'lucide-react';

/**
 * Glassmorphic sky-blue split authentication layout using the cropped
 * Amrita Sai campus building (`campus-building.jpg`) with zero sky text bleed.
 */
export function AuthSplitShell({
  variant = 'login',
  maxWidthClass,
  children,
}: {
  variant?: 'login' | 'register';
  headline?: string;
  subheadline?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  const widthCls = maxWidthClass ?? (variant === 'login' ? 'max-w-[980px]' : 'max-w-[1040px]');

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 text-[#0A3566] sm:px-6 lg:py-10"
      style={{
        background:
          'linear-gradient(180deg, #54A9ED 0%, #86CAF7 34%, #BFE3FC 58%, #E4F2FD 100%)',
      }}
    >
      {/* Natural Sunlit Cloud Canopy Behind Card (desktop only to keep mobile GPU fast) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 hidden overflow-hidden md:block">
        <div
          className="absolute -left-16 -top-12 h-80 w-[44rem] rounded-full opacity-75 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)' }}
        />
        <div
          className="absolute right-[-6%] top-[-4%] h-96 w-[46rem] rounded-full opacity-85 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 72%)' }}
        />
        <div
          className="absolute left-[22%] top-[12%] h-72 w-[42rem] rounded-full opacity-70 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%)' }}
        />
        <div
          className="absolute -left-10 top-[34%] h-64 w-[30rem] rounded-full opacity-65 blur-2xl"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 72%)' }}
        />
      </div>

      {/* Blurred Campus Building Along Lower Viewport (desktop backdrop only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 hidden h-[56vh] overflow-hidden md:block"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.8) 26%, black 55%, black 100%)',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.8) 26%, black 55%, black 100%)',
        }}
      >
        <Image
          src="/images/campus-building.webp"
          alt=""
          fill
          sizes="100vw"
          loading="lazy"
          className="scale-[1.03] select-none object-cover object-center blur-[2.5px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(183,222,250,0.35) 0%, rgba(218,239,254,0.18) 65%, rgba(235,246,255,0.72) 100%)',
          }}
        />
      </div>

      {/* Sweeping Glossy Blue Top-Left & Pear/Blue Bottom-Right Corner Ribbons */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="cornerTopBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D75CE" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#4CA1EA" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#8FD0FA" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="cornerBottomLime" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D7EB9C" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#7DC4F4" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="cornerBottomDeep" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E6EC4" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#60B0EC" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <path d="M0,0 L430,0 C255,68 122,162 0,315 Z" fill="url(#cornerTopBlue)" />
        <path d="M0,0 L465,0 C285,82 140,188 0,350" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" />
        <path d="M1440,900 L965,900 C1120,818 1272,762 1440,678 Z" fill="url(#cornerBottomLime)" />
        <path d="M1440,900 L1085,900 C1218,838 1330,802 1440,728 Z" fill="url(#cornerBottomDeep)" />
        <path d="M1440,900 L1215,900 C1312,860 1384,835 1440,795 Z" fill="#1759A3" opacity="0.92" />
      </svg>

      {/* Main Frosted Glassmorphism Split Container */}
      <div
        className={`relative z-10 grid w-full ${widthCls} overflow-hidden rounded-[26px] border-[1.5px] border-white/85 shadow-[0_32px_85px_-22px_rgba(11,64,126,0.42),inset_0_1px_1px_rgba(255,255,255,0.95)] backdrop-blur-2xl lg:grid-cols-12`}
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.28)' }}
      >
        {/* RIGHT PANEL: True Luminous Frosted Glass Form (first on mobile so login sits above the fold) */}
        <div
          className="order-first relative flex min-w-0 flex-col justify-center border-b border-white/75 px-5 py-6 text-[#0A3566] backdrop-blur-xl sm:px-10 sm:py-8 lg:order-last lg:col-span-7 lg:border-b-0 lg:border-l"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(239,246,253,0.8) 55%, rgba(220,236,250,0.74) 100%)',
            boxShadow: 'inset 1px 1px 0 rgba(255,255,255,0.9)',
          }}
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DCF1] bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#184B80] shadow-sm transition hover:bg-white"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to Website
            </Link>
            {variant === 'login' && (
              <span className="hidden border-b border-[#4A95D8]/55 pb-1 font-serif text-xs italic tracking-wide text-[#194A7A] sm:inline">
                Dream • Learn • Achieve
              </span>
            )}
          </div>
          {children}
        </div>

        {/* LEFT PANEL: Translucent Sky-Blue + Curved Glass Arcs + Campus Building */}
        <div
          className="order-last relative flex min-h-[260px] min-w-0 flex-col justify-between overflow-hidden px-5 py-6 text-white sm:px-8 sm:py-7 lg:order-first lg:col-span-5 lg:min-h-[540px]"
          style={{
            background:
              'linear-gradient(175deg, rgba(35,123,210,0.94) 0%, rgba(67,154,230,0.88) 54%, rgba(124,193,244,0.82) 100%)',
          }}
        >
          {/* Decorative Diagonal Translucent Glass Waves Inside Left Panel */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 620"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d="M170,0 C240,140 190,260 0,340 L0,0 Z"
              fill="rgba(255,255,255,0.08)"
            />
            <path
              d="M285,0 C395,175 290,390 15,520 L0,620 L420,620 L420,0 Z"
              fill="rgba(255,255,255,0.11)"
            />
          </svg>

          {/* Clean Campus Building Anchored Bottom with Smooth Sky Mask */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${
              variant === 'login' ? 'h-[47%]' : 'h-[52%]'
            }`}
            style={{
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.75) 26%, black 52%, black 100%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.75) 26%, black 52%, black 100%)',
            }}
          >
            <Image
              src="/images/campus-building.webp"
              alt="Amrita Sai Institute of Science and Technology campus"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="scale-[1.08] select-none object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  variant === 'login'
                    ? 'linear-gradient(180deg, rgba(66,154,230,0.18) 0%, rgba(28,101,179,0.22) 60%, rgba(19,82,150,0.88) 100%)'
                    : 'linear-gradient(180deg, rgba(66,154,230,0.12) 0%, rgba(28,101,179,0.15) 65%, rgba(23,90,162,0.78) 100%)',
              }}
            />
          </div>

          {/* Top Crest & Institute Header */}
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3.5 rounded-xl">
              <div className="relative h-16 w-16 shrink-0 rounded-full bg-white/15 p-1 ring-1 ring-white/55 shadow-md sm:h-[72px] sm:w-[72px]">
                <Image
                  src="/images/asist-crest.webp"
                  alt="Amrita Sai logo"
                  fill
                  sizes="72px"
                  priority
                  className="object-contain drop-shadow"
                />
              </div>
              <div className="leading-tight">
                <p className="font-display text-lg font-bold tracking-tight text-white sm:text-[21px]">
                  Amrita Sai
                </p>
                <p className="text-[12.5px] font-semibold text-white sm:text-[13.5px]">
                  Institute of Science &amp; Technology
                </p>
                <p className="mt-0.5 text-[11px] font-medium tracking-wide text-white/90">
                  Learn • Innovate • Excel
                </p>
              </div>
            </Link>

            <div className="mt-5 h-px w-36 bg-white/45" />

            {variant === 'login' && (
              <div className="mt-6">
                <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-[36px]">
                  Welcome<span className="text-[#BCE7FF]">!</span>
                </h2>
                <p className="mt-2.5 max-w-[260px] text-sm leading-relaxed text-white/95">
                  Log in to continue your learning journey at Amrita Sai.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Frosted Feature Bar (Login) / Footer (Register) */}
          <div className="relative z-10 mt-10">
            {variant === 'login' ? (
              <div className="-mx-5 -mb-6 border-t border-white/25 bg-[#1B60AA]/55 px-4 py-3.5 backdrop-blur-md sm:-mx-8 sm:-mb-7">
                <div className="grid grid-cols-3 divide-x divide-white/25 text-center">
                  <div className="flex flex-col items-center gap-1 px-2">
                    <BookOpen className="h-4 w-4 text-white" />
                    <span className="text-[11px] font-medium leading-tight text-white/95">
                      Quality
                      <br />
                      Education
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1 px-2">
                    <Cpu className="h-4 w-4 text-white" />
                    <span className="text-[11px] font-medium leading-tight text-white/95">
                      Innovation
                      <br />
                      Driven
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1 px-2">
                    <Trophy className="h-4 w-4 text-white" />
                    <span className="text-[11px] font-medium leading-tight text-white/95">
                      Bright
                      <br />
                      Future
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border-t border-white/35 pt-3.5 text-center">
                <p className="text-[11px] font-medium text-white/95">
                  Amrita Sai • Coding &amp; Technology Learning Platform
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
