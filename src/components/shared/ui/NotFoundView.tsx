'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  FolderGit2,
  Home,
  Route,
  Terminal,
} from 'lucide-react';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';

const QUICK_DESTINATIONS = [
  { href: '/paths', label: 'My Learning', icon: Route },
  { href: '/courses', label: 'Course Catalog', icon: BookOpen },
  { href: '/playground', label: 'Coding Playground', icon: Terminal },
  { href: '/projects', label: 'Projects', icon: FolderGit2 },
] as const;

export function NotFoundView() {
  const router = useRouter();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg-primary px-4 py-10">
      {/* Subtle Amrita Sai ambient color orbs using exact theme palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#5BA8E2]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#E8EFC2]/50 blur-3xl dark:bg-[#4C7A2B]/15"
      />

      <div className="template-card relative w-full max-w-2xl overflow-hidden p-7 sm:p-10">
        {/* Top brand bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AcademyLogo size={34} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CFE3F5] bg-[#E8F1FA] px-3.5 py-1 text-xs font-semibold text-[#3583C6] dark:border-[#29425a] dark:bg-[#1c2c3c] dark:text-[#6aa6da]">
            <Compass className="h-3.5 w-3.5" /> 404 · Page Not Found
          </span>
        </div>

        {/* Hero 404 Illustration Banner */}
        <div className="template-hero-banner mt-6 flex flex-col items-center px-6 py-8 text-center">
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <span className="font-mono text-4xl font-bold text-[#5BA8E2]/70 sm:text-5xl">
              {'{'}
            </span>
            <div className="relative flex items-center gap-2">
              <span className="font-display text-6xl font-extrabold tracking-tight text-[#10253A] dark:text-[#f5f9fc] sm:text-7xl">
                4
              </span>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#CFE3F5] bg-white shadow-sm dark:border-[#29425a] dark:bg-[#15212e] sm:h-16 sm:w-16">
                <svg
                  viewBox="0 0 48 48"
                  className="h-9 w-9"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="24"
                    cy="24"
                    r="16"
                    stroke="#3583C6"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                  <circle cx="17" cy="20" r="2.5" fill="#4C7A2B" />
                  <circle cx="31" cy="28" r="2.5" fill="#3583C6" />
                  <path
                    d="M19 21.5L29 26.5"
                    stroke="#5BA8E2"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="font-display text-6xl font-extrabold tracking-tight text-[#10253A] dark:text-[#f5f9fc] sm:text-7xl">
                4
              </span>
            </div>
            <span className="font-mono text-4xl font-bold text-[#4C7A2B]/70 sm:text-5xl">
              {'}'}
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            Lost in the Code Path
          </h1>
          <p className="mt-2 max-w-md text-sm text-text-secondary">
            The page or lab route you tried to open does not exist, was moved, or is unavailable from your current workspace.
          </p>
        </div>

        {/* Miniature Diagnostic Trace Card */}
        <div className="template-sidebar-promo mt-5 px-4 py-3.5 font-mono text-xs">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#4C7A2B] dark:text-[#a6d17b]">
            <Terminal className="h-3.5 w-3.5" /> Amrita Sai Route Trace
          </div>
          <div className="mt-2 space-y-1 text-[11px] leading-relaxed text-[#2C3A1D] dark:text-[#dce6c8]">
            <p>
              <span className="font-semibold text-[#3583C6]">$</span> resolve --route
            </p>
            <p>
              <span className="font-semibold text-[#3583C6]">status:</span>{' '}
              <span className="rounded bg-[#E8F1FA] px-1.5 py-0.5 font-semibold text-[#1B3B57] dark:bg-[#1c2c3c] dark:text-[#eef3f7]">
                404 NOT FOUND
              </span>{' '}
              — No matching module or route at this address.
            </p>
            <p>
              <span className="font-semibold text-[#4C7A2B] dark:text-[#a6d17b]">next:</span>{' '}
              Continue back to your Student Portal or pick a destination below.
            </p>
          </div>
        </div>

        {/* Primary Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
          <SpecularButton
            variant="blue"
            size="custom"
            href="/paths"
            className="px-5 py-2.5 text-sm font-semibold"
          >
            <Home className="h-4 w-4" /> Return to Student Portal
          </SpecularButton>

          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-bg-secondary px-5 py-2.5 text-sm font-semibold text-text-heading transition hover:bg-bg-elevated"
          >
            <ArrowLeft className="h-4 w-4 text-[#3583C6]" /> Go Back
          </button>
        </div>

        {/* Quick Navigation Links */}
        <div className="mt-6 border-t border-border-subtle pt-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Quick Links
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {QUICK_DESTINATIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-subtle px-3 py-2 text-xs font-semibold text-text-nav transition hover:border-[#5BA8E2] hover:bg-bg-elevated"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#3583C6]" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
