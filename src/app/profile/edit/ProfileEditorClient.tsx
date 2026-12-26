'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Loader2, Save } from 'lucide-react';
import { StudentPixelAvatar } from '@/components/shared/brand/AcademyLogo';
import {
  AVATAR_SEEDS,
  CAREER_GOALS,
  COLLEGE_BRANCHES,
  STUDY_YEARS,
} from '@/lib/constants/academy';
import type { StudentProfile } from '@/types/database';

export function ProfileEditorClient({
  profile,
  email,
}: {
  profile: StudentProfile;
  email: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [branch, setBranch] = useState(profile.branch);
  const [yearOfStudy, setYearOfStudy] = useState<number>(profile.year_of_study);
  const [avatarSeed, setAvatarSeed] = useState(profile.avatar_seed);
  const [bio, setBio] = useState(profile.bio || '');
  const [careerGoal, setCareerGoal] = useState(profile.career_goal || 'software-development');
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(profile.leaderboard_opt_in);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          branch,
          yearOfStudy,
          avatarSeed,
          bio,
          careerGoal,
          leaderboardOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update profile.');
      } else {
        setMessage('Profile updated successfully!');
        router.push('/profile?saved=1');
        router.refresh();
      }
    } catch {
      setError('Network error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-border-subtle bg-bg-secondary p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
        <div className="flex items-center gap-4">
          <StudentPixelAvatar seed={avatarSeed} name={fullName} size={58} />
          <div>
            <h1 className="font-sans text-2xl font-bold text-text-primary sm:text-[32px] sm:leading-tight">
              Edit Student Profile
            </h1>
            <p className="font-mono text-[13px] text-text-muted">
              Roll No: {profile.roll_number} • Role: {profile.role} • {email}
            </p>
          </div>
        </div>

        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2 text-xs font-semibold text-text-secondary transition hover:border-[#2D6BA3] hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Profile
        </Link>
      </div>

      {/* Avatar Picker */}
      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
          Avatar Emblem
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          {AVATAR_SEEDS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAvatarSeed(a.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                avatarSeed === a.id
                  ? 'border-[#2D6BA3] bg-[#DBE3E9] text-[#2D6BA3] dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-border-subtle bg-bg-primary text-text-secondary'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profileName" className="block text-xs font-semibold uppercase text-text-muted">
            Full Name
          </label>
          <input
            id="profileName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          />
        </div>

        <div>
          <label htmlFor="profileYear" className="block text-xs font-semibold uppercase text-text-muted">
            Year of Study
          </label>
          <select
            id="profileYear"
            value={yearOfStudy}
            onChange={(e) => setYearOfStudy(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          >
            {STUDY_YEARS.map((y) => (
              <option key={y.value} value={y.value}>
                {y.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profileBranch" className="block text-xs font-semibold uppercase text-text-muted">
            Branch / Department
          </label>
          <select
            id="profileBranch"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          >
            {COLLEGE_BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="profileGoal" className="block text-xs font-semibold uppercase text-text-muted">
            Primary Career Track
          </label>
          <select
            id="profileGoal"
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary"
          >
            {CAREER_GOALS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="profileBio" className="block text-xs font-semibold uppercase text-text-muted">
          Bio / Learning Focus
        </label>
        <textarea
          id="profileBio"
          rows={3}
          maxLength={300}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell peers what you are building this semester..."
          className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-sm text-text-primary"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border-subtle bg-bg-primary p-4 text-xs">
        <input
          type="checkbox"
          checked={leaderboardOptIn}
          onChange={(e) => setLeaderboardOptIn(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-indigo-500"
        />
        <div>
          <p className="font-semibold text-text-primary">
            Opt in to Cohort Leaderboard (Privacy-Preserving)
          </p>
          <p className="mt-0.5 text-text-muted">
            When enabled, only your first name + last initial, branch, year, and XP appear on the
            leaderboard. Your roll number and email remain private.
          </p>
        </div>
      </label>

      {error && (
        <div className="rounded-lg border border-[#B42318]/30 bg-[#FEECEC] p-3 text-xs text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}
      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-[#2D6BA3]/30 bg-[#DBE3E9] p-3 text-xs text-[#2D6BA3] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>{message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/profile"
          className="inline-flex items-center rounded-lg border border-border-subtle bg-bg-primary px-4 py-2.5 text-sm font-semibold text-text-secondary transition hover:border-[#2D6BA3] hover:text-text-primary"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#215382] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </button>
      </div>
    </form>
  );
}
