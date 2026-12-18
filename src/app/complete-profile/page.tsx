'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { onAuthStateChanged, signOut, updateProfile } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Info, Loader2, LogOut, UserCheck } from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { COLLEGE_BRANCHES, STUDY_YEARS } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { rollNumberSchema } from '@/lib/validation/schemas';

function CompleteProfileForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const safeNext =
    nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard';

  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [branch, setBranch] = useState<string>(COLLEGE_BRANCHES[0]);
  const [yearOfStudy, setYearOfStudy] = useState<number>(1);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setCheckingAuth(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/login');
        return;
      }
      setVerifiedEmail(user.email);
      setFullName((prev) => prev || user.displayName || '');
      setCheckingAuth(false);
    });

    return () => unsub();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError('Full student name must be between 2 and 100 characters.');
      return;
    }

    const parsedRoll = rollNumberSchema.safeParse(rollNumber);
    if (!parsedRoll.success) {
      setError(parsedRoll.error.issues[0]?.message || 'Invalid college roll number.');
      return;
    }

    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!user) {
      setError('Your Google session expired. Please sign in again.');
      router.push('/login');
      return;
    }

    setSaving(true);
    try {
      const checkRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'check_roll',
          rollNumber: parsedRoll.data,
        }),
      });
      const checkData = await checkRes.json();
      if (!checkRes.ok) {
        setError(checkData.error || 'Roll number is already registered.');
        setSaving(false);
        return;
      }

      if (user.displayName !== trimmedName) {
        await updateProfile(user, { displayName: trimmedName }).catch(() => {});
      }

      const idToken = await user.getIdToken(true);
      const finalizeRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'finalize',
          idToken,
          fullName: trimmedName,
          rollNumber: parsedRoll.data,
          branch,
          yearOfStudy,
        }),
      });

      const finalizeData = await finalizeRes.json();
      if (!finalizeRes.ok) {
        setError(finalizeData.error || 'Failed to save student profile.');
        setSaving(false);
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete profile setup.');
      setSaving(false);
    }
  };

  const handleSwitchAccount = async () => {
    const auth = getFirebaseAuth();
    if (auth) await signOut(auth).catch(() => {});
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-10 text-text-primary academy-grid-bg">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/">
            <AcademyLogo size={34} />
          </Link>
          <button
            type="button"
            onClick={handleSwitchAccount}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary"
          >
            <LogOut className="h-3.5 w-3.5" /> Switch account
          </button>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
          <h1 className="font-display text-2xl font-bold">Complete Your Student Profile</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Your Google account is verified. Enter your Amrita Sai College details once to unlock your dashboard and courses.
          </p>

          {verifiedEmail && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Signed in as <strong>{verifiedEmail}</strong> (Google Verified)
              </span>
            </div>
          )}

          <div className="mt-3 flex gap-2.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs text-indigo-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
            <span>
              <strong>Verification Scope:</strong> Personal Google sign-in verifies your email ownership only and does not independently prove college enrollment.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {checkingAuth ? (
            <div className="mt-8 flex items-center justify-center gap-2 py-8 text-sm text-text-muted">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading Google session...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="googleFullName"
                  className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
                >
                  Full Student Name
                </label>
                <input
                  id="googleFullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="googleRollNumber"
                  className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
                >
                  College Roll Number
                </label>
                <input
                  id="googleRollNumber"
                  type="text"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. 24AJ1A4263"
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 font-mono text-sm uppercase text-text-primary focus:border-brand-indigo focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="googleBranch"
                    className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
                  >
                    Branch / Department
                  </label>
                  <select
                    id="googleBranch"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
                  >
                    {COLLEGE_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="googleYear"
                    className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
                  >
                    Year of Study
                  </label>
                  <select
                    id="googleYear"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
                  >
                    {STUDY_YEARS.map((y) => (
                      <option key={y.value} value={y.value}>
                        {y.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-3 text-sm font-semibold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                {saving ? 'Saving student profile...' : 'Save & Enter Academy'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <CompleteProfileForm />
    </Suspense>
  );
}
