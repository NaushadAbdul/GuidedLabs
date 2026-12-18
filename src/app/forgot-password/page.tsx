'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sendPasswordResetEmail } from 'firebase/auth';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { getFirebaseAuth } from '@/lib/firebase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase is not configured.');
      setLoading(false);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary academy-grid-bg">
      <div className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
        <Link href="/">
          <AcademyLogo size={34} />
        </Link>
        <h1 className="mt-6 font-display text-2xl font-bold">Reset Password</h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Enter your registered personal email to receive a secure Firebase password reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@gmail.com"
            className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-2.5 text-sm font-semibold text-white"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Link
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-text-muted">
          <Link href="/login" className="text-indigo-400 hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
