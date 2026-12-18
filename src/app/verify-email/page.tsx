'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { sendEmailVerification } from 'firebase/auth';
import { CheckCircle2, Loader2, Mail, RefreshCw } from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { getFirebaseAuth } from '@/lib/firebase/client';

function VerifyEmailInner() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get('email') || '';
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    setSending(true);
    setStatus(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      setStatus('Firebase is not configured.');
      setSending(false);
      return;
    }

    if (!auth.currentUser) {
      setStatus('Please log in first on the Login page so we can resend your verification link.');
      setSending(false);
      return;
    }

    try {
      await sendEmailVerification(auth.currentUser, {
        url: `${window.location.origin}/login?verified=1`,
      });
      setStatus('Verification link sent! Check your inbox and spam folder, and click the full URL.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to resend verification email.');
    }
    setSending(false);
  };

  const handleCheckVerified = async () => {
    setChecking(true);
    setStatus(null);
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) {
      router.push('/login');
      return;
    }

    try {
      await auth.currentUser.reload();
      if (!auth.currentUser.emailVerified) {
        setStatus('Not verified yet. Open the verification email link first, then click again.');
        setChecking(false);
        return;
      }

      const idToken = await auth.currentUser.getIdToken(true);
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      if (res.ok) {
        router.push('/assessment');
        router.refresh();
      } else {
        router.push('/login?verified=1');
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not verify session.');
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary academy-grid-bg">
      <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <AcademyLogo size={34} />
        <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
          <Mail className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold">Verify Your Email</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          {email ? (
            <>
              We sent a Firebase verification link to <strong>{email}</strong>. Click it before
              signing in to access your courses and assessments.
            </>
          ) : (
            'Before accessing courses, diagnostic assessments, and XP tracking, please verify your personal email address.'
          )}
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleCheckVerified}
            disabled={checking}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
          >
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {checking ? 'Checking verification...' : "I've Verified — Continue"}
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-indigo-500/15 px-4 py-2.5 text-sm font-semibold text-indigo-300 hover:bg-indigo-500/25 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${sending ? 'animate-spin' : ''}`} />
            {sending ? 'Sending...' : 'Resend Verification Email'}
          </button>
        </div>

        {status && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-border-subtle bg-bg-elevated p-3 text-xs text-text-secondary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{status}</span>
          </div>
        )}

        <div className="mt-6 border-t border-border-subtle pt-4 text-center text-xs text-text-muted">
          Already clicked the link?{' '}
          <Link href="/login" className="font-semibold text-indigo-400 hover:underline">
            Return to Log In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
