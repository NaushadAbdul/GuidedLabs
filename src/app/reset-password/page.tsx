'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { confirmPasswordReset, updatePassword } from 'firebase/auth';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { passwordSchema } from '@/lib/validation/schemas';

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const oobCode = params.get('oobCode');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Choose a stronger password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase is not configured.');
      setLoading(false);
      return;
    }

    try {
      if (oobCode) {
        await confirmPasswordReset(auth, oobCode, password);
      } else if (auth.currentUser) {
        await updatePassword(auth.currentUser, password);
      } else {
        setError('Reset link code missing. Request a new password reset email.');
        setLoading(false);
        return;
      }

      setDone(true);
      setTimeout(() => router.push('/login'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary">
      <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <AcademyLogo size={34} />
        <h1 className="mt-6 font-display text-2xl font-bold text-[#123B2A] dark:text-text-primary">Choose New Password</h1>

        {error && (
          <div className="mt-4 rounded-lg border border-[#B42318]/30 bg-[#FEECEC] p-3 text-sm text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        {done ? (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-[#287D46]/30 bg-[#EAF2EC] p-4 text-sm text-[#123B2A] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            <span>Password updated! Redirecting to sign in...</span>
          </div>
        ) : (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New strong password"
              className="w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21]"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>
        )}

        <div className="mt-4 text-center text-xs text-text-muted">
          <Link href="/login" className="font-medium text-[#123B2A] hover:underline dark:text-[#4ADE80]">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
