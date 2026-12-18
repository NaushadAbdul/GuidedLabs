'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AcademyLogo } from '@/components/brand/AcademyLogo';

/**
 * Shared split-screen authentication card showcasing the watermark-free
 * Amrita Sai Institute of Science & Technology (Paritala) crest on the left
 * and the interactive auth form on the right.
 */
export function AuthSplitShell({
  topRightAction,
  maxWidthClass = 'max-w-4xl',
  leftFooterSubtitle = 'Interactive Coding, Diagnostic Assessment & AI Engineering Academy',
  children,
}: {
  topRightAction: React.ReactNode;
  maxWidthClass?: string;
  leftFooterSubtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-bg-primary px-4 py-10 text-text-primary academy-grid-bg">
      <div className={`mx-auto w-full ${maxWidthClass}`}>
        <div className="mb-6 flex items-center justify-between">
          <Link href="/">
            <AcademyLogo size={34} />
          </Link>
          {topRightAction}
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-border-subtle bg-bg-secondary shadow-card md:grid-cols-12">
          {/* Left Panel: ASIST Paritala College Emblem */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0e0424] via-[#140a35] to-[#080d1e] p-6 sm:p-8 md:col-span-5">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 20% 25%, rgba(139, 92, 246, 0.25), transparent 55%), radial-gradient(circle at 80% 80%, rgba(99, 102, 241, 0.2), transparent 50%)',
              }}
            />

            <div className="relative flex items-center justify-between">
              <span className="font-mono text-xs font-semibold tracking-[0.22em] text-indigo-200/90">
                ASIST
              </span>
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
                Paritala
              </span>
            </div>

            <div className="relative my-6 flex flex-col items-center justify-center">
              <div className="relative h-52 w-52 sm:h-60 sm:w-60">
                <Image
                  src="/images/asist-crest.png"
                  alt="Amrita Sai Institute of Science and Technology Paritala emblem"
                  fill
                  sizes="(max-width: 768px) 208px, 240px"
                  priority
                  className="object-contain drop-shadow-[0_14px_30px_rgba(79,70,229,0.35)]"
                />
              </div>
            </div>

            <div className="relative text-center">
              <p className="font-display text-sm font-semibold text-white">
                Amrita Sai Institute of Science &amp; Technology
              </p>
              <p className="mt-1 text-xs text-indigo-200/80">{leftFooterSubtitle}</p>
            </div>
          </div>

          {/* Right Panel: Form Content */}
          <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
