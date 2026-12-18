'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { applyActionCode } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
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
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary academy-grid-bg">
      <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <AcademyLogo size={34} />
        <div className="mt-6">
          {status === 'loading' && (
            <div className="flex items-center gap-3 text-sm text-text-secondary">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
              <span>{message}</span>
            </div>
          )}
          {status === 'success' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{message}</span>
              </div>
              <Link
                href="/login?verified=1"
                className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-2.5 text-sm font-semibold text-white"
              >
                Continue to Log In
              </Link>
            </div>
          )}
          {status === 'error' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{message}</span>
              </div>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2.5 text-sm font-semibold text-text-primary"
              >
                Go to Login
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
