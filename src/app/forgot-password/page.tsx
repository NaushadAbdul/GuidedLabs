'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { sendPasswordResetEmail } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import {
  ALLOWED_EMAIL_DOMAIN,
  COLLEGE_EMAIL_ERROR,
  isCollegeEmail,
} from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';

function ForgotPasswordInner() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sendResetLink = async (targetEmail: string) => {
    setLoading(true);
    setError(null);

    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase is not configured.');
      setLoading(false);
      return;
    }

    const normalizedEmail = targetEmail.trim().toLowerCase();
    if (!isCollegeEmail(normalizedEmail)) {
      setError(COLLEGE_EMAIL_ERROR);
      setLoading(false);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, normalizedEmail, {
        url: `${window.location.origin}/login?reset=1`,
      });
      setSentTo(normalizedEmail);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found') {
        setError('No account was found with this college email address.');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid college email address.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many reset requests. Please wait a few minutes and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetLink(email);
  };

  return (
    <div className="min-h-screen bg-transparent px-4 py-12 text-text-primary">
      <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <Link href="/">
          <AcademyLogo size={34} />
        </Link>
        <h1 className="mt-6 font-display text-2xl font-bold text-text-heading">Reset Password</h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Enter your registered college email (@{ALLOWED_EMAIL_DOMAIN}) to receive a secure verification link to reset your password and log in again.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-[#B42318]/30 bg-[#FEECEC] p-3 text-sm text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sentTo ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-[#287D46]/30 bg-[#EAF2EC] p-4 text-sm text-[#123B2A] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Verification Link Sent</p>
                  <p className="mt-1 text-xs leading-relaxed">
                    Open the password reset link sent to <strong>{sentTo}</strong> (check spam/junk
                    too), choose your new password, and then sign in again.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => sendResetLink(sentTo)}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-border-subtle bg-bg-primary px-4 py-2.5 text-sm font-semibold text-text-heading hover:bg-bg-elevated disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {loading ? 'Sending...' : 'Resend Reset Link'}
            </button>

            <Link
              href="/login"
              className="flex w-full items-center justify-center rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`student@${ALLOWED_EMAIL_DOMAIN}`}
              className="w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-5 text-center text-xs text-text-muted">
          <Link href="/login" className="font-medium text-[#123B2A] hover:underline dark:text-[#4ADE80]">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <ForgotPasswordInner />
    </Suspense>
  );
}
