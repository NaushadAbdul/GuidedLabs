'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Loader2, LogIn } from 'lucide-react';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { getFirebaseAuth } from '@/lib/firebase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const justVerified = searchParams.get('verified') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase is not configured in .env.local.');
      setLoading(false);
      return;
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await cred.user.reload();

      if (!cred.user.emailVerified) {
        router.push(`/verify-email?email=${encodeURIComponent(cred.user.email || email)}`);
        return;
      }

      const idToken = await cred.user.getIdToken(true);
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const sessionData = await sessionRes.json();
      if (!sessionRes.ok) {
        setError(sessionData.error || 'Could not establish server session.');
        setLoading(false);
        return;
      }

      const safeNext =
        nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard';
      if (sessionData.hasProfile === false) {
        router.push(`/complete-profile?next=${encodeURIComponent(safeNext)}`);
      } else {
        router.push(safeNext);
      }
      router.refresh();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password.');
      } else {
        setError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      maxWidthClass="max-w-4xl"
      topRightAction={
        <Link href="/register" className="text-sm font-medium text-indigo-400 hover:underline">
          New student? Register
        </Link>
      }
    >
      <h1 className="font-display text-2xl font-bold">Sign In</h1>
      <p className="mt-1 text-sm text-text-secondary">
        Continue with Google or sign in with your verified personal email.
      </p>

      {justVerified && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Email verified! Sign in below to enter the academy.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="loginEmail"
            className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
          >
            Email Address
          </label>
          <input
            id="loginEmail"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@gmail.com"
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="loginPassword"
              className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
            >
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-indigo-400 hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="loginPassword"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-3 text-sm font-semibold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          {loading ? 'Signing in...' : 'Log In'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-text-muted">
        <span className="h-px flex-1 bg-border-subtle" />
        <span>or continue with</span>
        <span className="h-px flex-1 bg-border-subtle" />
      </div>

      <GoogleAuthButton nextPath={nextPath} label="Continue with Google" onError={setError} />
    </AuthSplitShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <LoginForm />
    </Suspense>
  );
}
