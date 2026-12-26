'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { applyActionCode } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import { getFirebaseAuth } from '@/lib/firebase/client';

function AuthActionInner() {
  const params = useSearchParams();
  const router = useRouter();
  const mode = params.get('mode');
  const oobCode = params.get('oobCode');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing verification link...');

  useEffect(() => {
    if (mode === 'resetPassword' && oobCode) {
      router.replace(`/reset-password?oobCode=${encodeURIComponent(oobCode)}`);
      return;
    }

    if (mode !== 'verifyEmail' || !oobCode) {
      setStatus('error');
      setMessage(
        'Invalid or incomplete verification link. Ensure you opened the full link from your email.'
      );
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setStatus('error');
      setMessage('Firebase client is not configured.');
      return;
    }

    applyActionCode(auth, oobCode)
      .then(() => {
        setStatus('success');
        setMessage('Your email address has been verified! You can now log in.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(
          err instanceof Error
            ? err.message
            : 'Verification link expired or already used. Request a new verification email.'
        );
      });
  }, [mode, oobCode, router]);

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary">
      <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <AcademyLogo size={34} />
        <div className="mt-6">
          {status === 'loading' && (
            <div className="flex items-center gap-3 text-sm text-text-secondary">
              <Loader2 className="h-5 w-5 animate-spin text-[#123B2A]" />
              <span>{message}</span>
            </div>
          )}
          {status === 'success' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-[#287D46]/30 bg-[#EAF2EC] p-4 text-sm text-[#123B2A] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{message}</span>
              </div>
              <Link
                href="/login?verified=1"
                className="inline-flex w-full items-center justify-center rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2E21]"
              >
                Continue to Sign In
              </Link>
            </div>
          )}
          {status === 'error' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-[#B42318]/30 bg-[#FEECEC] p-4 text-sm text-[#B42318] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{message}</span>
              </div>
              <Link
                href={mode === 'resetPassword' ? '/forgot-password' : '/login'}
                className="inline-flex w-full items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated px-4 py-2.5 text-sm font-semibold text-text-primary"
              >
                {mode === 'resetPassword' ? 'Request New Reset Link' : 'Go to Sign In'}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuthActionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <AuthActionInner />
    </Suspense>
  );
}
