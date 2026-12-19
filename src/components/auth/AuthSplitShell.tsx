'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Cpu, Trophy } from 'lucide-react';

/**
 * Sky-blue frosted glassmorphic split authentication shell featuring the
 * Amrita Sai campus backdrop and institute crest.
 */
export function AuthSplitShell({
  variant = 'login',
  maxWidthClass = 'max-w-[1040px]',
  children,
}: {
  variant?: 'login' | 'register';
  headline?: string;
  subheadline?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#DCECF9] px-4 py-8 text-[#0F2F57] sm:px-6 lg:py-10">
      {/* Blurred Sky Campus Background */}
      <Image
        src="/images/campus-bg.jpg"
        alt=""
        fill
        priority
        quality={90}
        sizes="100vw"
        aria-hidden="true"
        className="pointer-events-none scale-105 select-none object-cover object-center blur-[3px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#69B1EB]/45 via-[#CBE5F9]/25 to-[#E8F4FD]/60"
      />

      {/* Decorative Sky-Blue Wave Ribbons */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 h-full w-full"
      >
        <path
          d="M0,0 L420,0 C260,80 120,160 0,300 Z"
          fill="url(#authTopWave)"
          opacity="0.55"
        />
        <path
          d="M1440,900 L980,900 C1120,820 1260,770 1440,680 Z"
          fill="url(#authBottomWave)"
          opacity="0.7"
        />
        <path
          d="M1440,900 L1100,900 C1230,850 1330,810 1440,740 Z"
          fill="#2673C2"
          opacity="0.75"
        />
        <defs>
          <linearGradient id="authTopWave" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B8FE0" />
            <stop offset="100%" stopColor="#84C5F7" />
          </linearGradient>
          <linearGradient id="authBottomWave" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D7E9A6" />
            <stop offset="100%" stopColor="#5AA9E6" />
          </linearGradient>
        </defs>
      </svg>

      {/* Frosted Split Glass Card */}
      <div
        className={`relative z-10 grid w-full ${maxWidthClass} overflow-hidden rounded-[26px] border border-white/80 bg-white/75 shadow-[0_28px_70px_-24px_rgba(11,56,109,0.35)] backdrop-blur-md lg:grid-cols-12`}
      >
        {/* Left Sky-Blue Campus Panel */}
        <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden px-7 py-8 text-white sm:px-9 lg:col-span-5 lg:min-h-[540px]">
          <Image
            src="/images/campus-bg.jpg"
            alt="Amrita Sai Institute of Science and Technology campus"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="pointer-events-none select-none object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2A7BCB]/95 via-[#4A9CE3]/72 to-[#1D63AB]/75"
          />

          {/* Crest + Institute Title */}
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3.5 rounded-xl">
              <div className="relative h-16 w-16 shrink-0 rounded-full bg-white/15 p-1 ring-1 ring-white/40 sm:h-[72px] sm:w-[72px]">
                <Image
                  src="/images/asist-crest.png"
                  alt="Amrita Sai logo"
                  fill
                  sizes="72px"
                  priority
                  className="object-contain drop-shadow"
                />
              </div>
              <div className="leading-tight">
                <p className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                  Amrita Sai
                </p>
                <p className="text-xs font-semibold text-white/95 sm:text-[13px]">
                  Institute of Science &amp; Technology
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-white/85">
                  Learn • Innovate • Excel
                </p>
              </div>
            </Link>

            <div className="mt-6 h-px w-32 bg-white/45" />

            {variant === 'login' && (
              <div className="mt-6">
                <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-[36px]">
                  Welcome <span className="text-[#C7ECFF]">Back!</span>
                </h2>
                <p className="mt-2.5 max-w-[260px] text-sm leading-relaxed text-white/90">
                  Log in to continue your learning journey at Amrita Sai.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Campus Feature Row (Login) / Footer (Register) */}
          <div className="relative z-10 mt-10">
            {variant === 'login' ? (
              <div className="grid grid-cols-3 divide-x divide-white/25 rounded-2xl border border-white/20 bg-[#1B60A7]/50 py-3 text-center backdrop-blur-sm">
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
            ) : (
              <p className="border-t border-white/30 pt-4 text-center text-[11px] font-medium text-white/90">
                Amrita Sai • Coding &amp; Technology Learning Platform
              </p>
            )}
          </div>
        </div>

        {/* Right Frosted-White Form Panel */}
        <div className="relative flex flex-col justify-center bg-gradient-to-br from-white/95 via-[#F2F7FD]/92 to-[#E5F0FA]/88 px-6 py-8 text-[#0F2F57] sm:px-10 sm:py-9 lg:col-span-7">
          {variant === 'login' && (
            <div className="mb-4 hidden justify-end lg:flex">
              <span className="border-b border-[#5BA8E2]/50 pb-1 font-serif text-xs italic tracking-wide text-[#2A5583]">
                Dream • Learn • Achieve
              </span>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
