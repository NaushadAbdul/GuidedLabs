'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  confirmPasswordReset,
  signOut,
  updatePassword,
  verifyPasswordResetCode,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import { COLLEGE_EMAIL_ERROR, isCollegeEmail } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { evaluatePasswordStrength, passwordSchema } from '@/lib/validation/schemas';

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const oobCode = params.get('oobCode');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(Boolean(oobCode));
  const [codeInvalid, setCodeInvalid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const strength = evaluatePasswordStrength(password);

  useEffect(() => {
    if (!oobCode) return;

    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase is not configured.');
      setCodeInvalid(true);
      setVerifyingCode(false);
      return;
    }

    let active = true;
    verifyPasswordResetCode(auth, oobCode)
      .then((email) => {
        if (!active) return;
        if (!isCollegeEmail(email)) {
          setError(COLLEGE_EMAIL_ERROR);
          setCodeInvalid(true);
        } else {
          setVerifiedEmail(email);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const code = (err as { code?: string })?.code;
        if (code === 'auth/expired-action-code') {
          setError('This password reset link has expired. Please request a new one.');
        } else if (code === 'auth/invalid-action-code') {
          setError('This password reset link is invalid or has already been used.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to verify reset link.');
        }
        setCodeInvalid(true);
      })
      .finally(() => {
        if (active) setVerifyingCode(false);
      });

    return () => {
      active = false;
    };
  }, [oobCode]);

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
        if (!isCollegeEmail(auth.currentUser.email || '')) {
          setError(COLLEGE_EMAIL_ERROR);
          setLoading(false);
          return;
        }
        await updatePassword(auth.currentUser, password);
      } else {
        setError('Reset link code missing. Request a new password reset email.');
        setCodeInvalid(true);
        setLoading(false);
        return;
      }

      await signOut(auth).catch(() => {});
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});

      setDone(true);
      setTimeout(() => router.push('/login?reset=1'), 1500);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') {
        setError('This reset link expired or was already used. Request a new one below.');
        setCodeInvalid(true);
      } else if (code === 'auth/requires-recent-login') {
        setError('Please request a password reset link from Forgot Password to continue.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to update password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary">
      <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <AcademyLogo size={34} />
        <h1 className="mt-6 font-display text-2xl font-bold text-[#123B2A] dark:text-text-primary">
          Choose New Password
        </h1>

        {verifiedEmail && !done && (
          <p className="mt-1.5 text-sm text-text-secondary">
            Resetting password for <strong>{verifiedEmail}</strong>
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-[#B42318]/30 bg-[#FEECEC] p-3 text-sm text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {verifyingCode ? (
          <div className="mt-6 flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-[#123B2A]" />
            <span>Verifying reset link...</span>
          </div>
        ) : done ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-2 rounded-lg border border-[#287D46]/30 bg-[#EAF2EC] p-4 text-sm text-[#123B2A] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Password updated! Redirecting to sign in...</span>
            </div>
            <Link
              href="/login?reset=1"
              className="flex w-full items-center justify-center rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21]"
            >
              Sign In Now
            </Link>
          </div>
        ) : codeInvalid ? (
          <div className="mt-5">
            <Link
              href="/forgot-password"
              className="flex w-full items-center justify-center rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21]"
            >
              Request New Reset Link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New strong password"
                className="w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 pr-10 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-text-muted hover:text-text-primary"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-lg border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
            {password.length > 0 && (
              <div className="rounded-lg border border-border-subtle bg-bg-primary p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-text-muted">Password strength</span>
                  <span
                    className={`font-semibold ${
                      strength.score >= 4
                        ? 'text-emerald-600'
                        : strength.score === 3
                          ? 'text-amber-600'
                          : 'text-rose-600'
                    }`}
                  >
                    {strength.label}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px]">
                  {strength.checks.map((c) => (
                    <div
                      key={c.label}
                      className={`flex items-center gap-1 ${
                        c.met ? 'text-emerald-600' : 'text-text-muted'
                      }`}
                    >
                      <ShieldAlert className="h-3 w-3 shrink-0" />
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21] disabled:opacity-60"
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
