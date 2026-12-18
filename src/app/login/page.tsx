'use client';

import React, { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Loader2, LogIn } from 'lucide-react';
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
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
    <div className="flex min-h-screen flex-col justify-center bg-bg-primary px-4 py-10 text-text-primary academy-grid-bg">
      <div className="mx-auto w-full max-w-4xl">
        {/* Top Brand Bar */}
        <div className="mb-6 flex items-center justify-between">
          <Link href="/">
            <AcademyLogo size={34} />
          </Link>
          <Link href="/register" className="text-sm font-medium text-indigo-400 hover:underline">
            New student? Register
          </Link>
        </div>

        {/* Split-Panel Card inspired by ASIST Crest Layout */}
        <div className="grid overflow-hidden rounded-3xl border border-border-subtle bg-bg-secondary shadow-card md:grid-cols-12">
          {/* Left Panel: ASIST Paritala College Emblem (No Gemini watermark) */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0e0424] via-[#140a35] to-[#080d1e] p-6 sm:p-8 md:col-span-6">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 20% 25%, rgba(139, 92, 246, 0.25), transparent 55%), radial-gradient(circle at 80% 80%, rgba(99, 102, 241, 0.2), transparent 50%)',
              }}
            />

            <div className="relative flex items-center justify-between">
              <span className="font-mono text-xs font-semibold tracking-[0.22em] text-indigo-200/90">
                ASIST
              </span>
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
                Paritala
              </span>
            </div>

            <div className="relative my-6 flex flex-col items-center justify-center">
              <div className="relative h-56 w-56 sm:h-64 sm:w-64">
                <Image
                  src="/images/asist-crest.png"
                  alt="Amrita Sai Institute of Science and Technology Paritala emblem"
                  fill
                  sizes="(max-width: 768px) 224px, 256px"
                  priority
                  className="object-contain drop-shadow-[0_14px_30px_rgba(79,70,229,0.35)]"
                />
              </div>
            </div>

            <div className="relative text-center">
              <p className="font-display text-sm font-semibold text-white">
                Amrita Sai Institute of Science &amp; Technology
              </p>
              <p className="mt-1 text-xs text-indigo-200/80">
                Interactive Coding, Diagnostic Assessment &amp; AI Engineering Academy
              </p>
            </div>
          </div>

          {/* Right Panel: Sign-In Form */}
          <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-6">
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

            <GoogleAuthButton
              nextPath={nextPath}
              label="Continue with Google"
              onError={setError}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <LoginForm />
    </Suspense>
  );
}
