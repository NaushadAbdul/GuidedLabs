'use client';

import Link from 'next/link';
import { CheckCircle2, Pencil } from 'lucide-react';
import { StudentPixelAvatar } from '@/components/shared/brand/AcademyLogo';
import type { StudentProfile } from '@/types/database';

export function ProfileOverviewClient({
  profile,
  email,
  saved = false,
}: {
  profile: StudentProfile;
  email: string;
  saved?: boolean;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-border-subtle bg-bg-secondary p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
        <div className="flex items-center gap-4">
          <StudentPixelAvatar seed={profile.avatar_seed} name={profile.full_name} size={58} />
          <div>
            <h1 className="font-sans text-2xl font-bold text-text-primary sm:text-[32px] sm:leading-tight">
              My Student Profile
            </h1>
            <p className="font-mono text-[13px] text-text-muted">
              Roll No: {profile.roll_number} • Role: {profile.role} • {email}
            </p>
          </div>
        </div>

        <Link
          href="/profile/edit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#215382]"
        >
          <Pencil className="h-4 w-4" />
          Edit Profile
        </Link>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-[#2D6BA3]/30 bg-[#DBE3E9] p-3 text-xs font-medium text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Profile updated successfully!</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
            Full Name
          </span>
          <div className="mt-1.5 rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm font-medium text-text-primary">
            {profile.full_name}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
            Roll No
          </span>
          <div className="mt-1.5 rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 font-mono text-sm font-medium text-text-primary">
            {profile.roll_number}
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
            Branch
          </span>
          <div className="mt-1.5 rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm font-medium text-text-primary">
            {profile.branch}
          </div>
        </div>
      </div>
    </div>
  );
}
