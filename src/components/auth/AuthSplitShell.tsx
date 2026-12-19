'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Cpu, Trophy } from 'lucide-react';

/**
 * Sky-blue frosted glassmorphic split authentication shell featuring the
 * Amrita Sai campus building (lower crop — zero baked-in sky banner text)
 * and institute crest.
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#69B5F2] via-[#AED8F9] to-[#DCECF9] px-4 py-8 text-[#0F2F57] sm:px-6 lg:py-10">
      {/* Soft Sunlit Sky Clouds Layer (Upper Backdrop) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 top-6 h-72 w-[46rem] rounded-full bg-white/45 blur-3xl" />
        <div className="absolute right-0 top-0 h-80 w-[40rem] rounded-full bg-white/55 blur-3xl" />
        <div className="absolute left-1/3 top-20 h-64 w-[38rem] rounded-full bg-[#EBF6FF]/60 blur-3xl" />
        <div className="absolute -right-20 top-44 h-64 w-96 rounded-full bg-white/45 blur-3xl" />
      </div>

      {/* Lower-Only Cropped Campus Building Backdrop (hides upper sky text completely) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[56vh] overflow-hidden"
      >
        <div className="relative h-[200%] w-full -translate-y-[48%]">
          <Image
            src="/images/campus-bg.jpg"
            alt=""
            fill
            priority
            quality={95}
            sizes="100vw"
            className="scale-105 select-none object-cover object-bottom blur-[2.5px]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#AED8F9] via-[#D8ECF9]/25 to-[#E5F2FB]/55" />
      </div>

      {/* Crisp Decorative Sky-Blue & Soft-Pear Corner Wave Ribbons */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="glassTopWaveOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2B84DC" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#77C0F7" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="glassTopWaveInner" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="glassBottomPear" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D7EA9B" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#7EC3F2" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="glassBottomBlue" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E6CC2" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#5AA9E8" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <path d="M0,0 L410,0 C245,70 115,155 0,295 Z" fill="url(#glassTopWaveOuter)" />
        <path d="M0,0 L445,0 C275,90 135,190 0,340" fill="none" stroke="url(#glassTopWaveInner)" strokeWidth="3" />
        <path d="M1440,900 L970,900 C1120,820 1265,765 1440,680 Z" fill="url(#glassBottomPear)" />
        <path d="M1440,900 L1085,900 C1215,840 1325,805 1440,730 Z" fill="url(#glassBottomBlue)" />
        <path d="M1440,900 L1215,900 C1310,860 1380,835 1440,795 Z" fill="#1859A5" opacity="0.88" />
      </svg>

      {/* Centered Frosted Glassmorphism Split Card */}
      <div
        className={`relative z-10 grid w-full ${maxWidthClass} overflow-hidden rounded-[26px] border border-white/80 bg-white/35 shadow-[0_30px_80px_-20px_rgba(10,60,120,0.38),inset_0_1px_1px_rgba(255,255,255,0.88)] backdrop-blur-2xl lg:grid-cols-12`}
      >
        {/* Left Translucent Sky-Blue Campus Panel */}
        <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden bg-gradient-to-b from-[#2A82D6] via-[#4CA0E8] to-[#87C3F3] px-7 py-8 text-white sm:px-9 lg:col-span-5 lg:min-h-[550px]">
          {/* Soft Translucent Glass Arc Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-20 h-96 w-96 rounded-full bg-white/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 top-1/3 h-80 w-80 rounded-full bg-[#1C63B0]/30 blur-2xl"
          />

          {/* Clean Lower-Only Cropped Campus Building inside Card (ZERO baked-in text) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] overflow-hidden"
          >
            <div className="relative h-[220%] w-full -translate-y-[47%]">
              <Image
                src="/images/campus-bg.jpg"
                alt="Amrita Sai Institute of Science and Technology campus"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="select-none object-cover object-bottom"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#69B0EC] via-[#69B0EC]/25 to-[#1E64AD]/70" />
          </div>

          {/* Crest + Institute Title */}
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3.5 rounded-xl">
              <div className="relative h-16 w-16 shrink-0 rounded-full bg-white/20 p-1 ring-1 ring-white/50 shadow-sm sm:h-[72px] sm:w-[72px]">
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
                <p className="mt-0.5 text-[11px] font-medium text-white/90">
                  Learn • Innovate • Excel
                </p>
              </div>
            </Link>

            <div className="mt-6 h-px w-32 bg-white/45" />

            {variant === 'login' && (
              <div className="mt-6">
                <h2 className="font-display text-3xl font-bold tracking-tight text-white drop-shadow-sm sm:text-[36px]">
                  Welcome <span className="text-[#D4F0FF]">Back!</span>
                </h2>
                <p className="mt-2.5 max-w-[260px] text-sm leading-relaxed text-white/95 drop-shadow-sm">
                  Log in to continue your learning journey at Amrita Sai.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Frosted Feature Bar (Login) / Footer (Register) */}
          <div className="relative z-10 mt-10">
            {variant === 'login' ? (
              <div className="grid grid-cols-3 divide-x divide-white/25 rounded-2xl border border-white/30 bg-[#1B60A7]/45 py-3 text-center backdrop-blur-md shadow-inner">
                <div className="flex flex-col items-center gap-1 px-2">
                  <BookOpen className="h-4 w-4 text-white" />
                  <span className="text-[11px] font-medium leading-tight text-white">
                    Quality
                    <br />
                    Education
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 px-2">
                  <Cpu className="h-4 w-4 text-white" />
                  <span className="text-[11px] font-medium leading-tight text-white">
                    Innovation
                    <br />
                    Driven
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 px-2">
                  <Trophy className="h-4 w-4 text-white" />
                  <span className="text-[11px] font-medium leading-tight text-white">
                    Bright
                    <br />
                    Future
                  </span>
                </div>
              </div>
            ) : (
              <p className="border-t border-white/35 pt-4 text-center text-[11px] font-medium text-white drop-shadow-sm">
                Amrita Sai • Coding &amp; Technology Learning Platform
              </p>
            )}
          </div>
        </div>

        {/* Right True Frosted-Glass Form Panel */}
        <div className="relative flex flex-col justify-center border-t border-white/60 bg-gradient-to-br from-white/78 via-[#EEF6FD]/68 to-[#DCEBF9]/62 px-6 py-8 text-[#0F2F57] backdrop-blur-xl sm:px-10 sm:py-9 lg:col-span-7 lg:border-l lg:border-t-0">
          {variant === 'login' && (
            <div className="mb-4 hidden justify-end lg:flex">
              <span className="border-b border-[#4A95D8]/60 pb-1 font-serif text-xs italic tracking-wide text-[#1E4A79]">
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
