'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { AuthSplitShell } from '@/components/shared/auth/AuthSplitShell';
import { GoogleAuthButton } from '@/components/shared/auth/GoogleAuthButton';
import { ALLOWED_EMAIL_DOMAIN, isCollegeEmail } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';

function LoginParamWatcher({
  onParams,
}: {
  onParams: (info: { nextPath: string; justVerified: boolean; justReset: boolean }) => void;
}) {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get('next') || '/paths';
  const verified = searchParams.get('verified') === '1';
  const reset = searchParams.get('reset') === '1';

  useEffect(() => {
    onParams({ nextPath: nextParam, justVerified: verified, justReset: reset });
  }, [nextParam, verified, reset, onParams]);

  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const [{ nextPath, justVerified, justReset }, setQueryState] = useState({
    nextPath: '/paths',
    justVerified: false,
    justReset: false,
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);

    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase is not configured in .env.local.');
      setLoading(false);
      return;
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      await cred.user.reload();

      const idToken = await cred.user.getIdToken(true);

      if (!cred.user.emailVerified && isCollegeEmail(cred.user.email || normalizedEmail)) {
        router.push(`/verify-email?email=${encodeURIComponent(cred.user.email || normalizedEmail)}`);
        return;
      }

      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const sessionData = await sessionRes.json();
      if (!sessionRes.ok) {
        if (sessionData.invalidDomain) {
          await signOut(auth).catch(() => {});
        } else if (sessionData.requiresVerification) {
          router.push(`/verify-email?email=${encodeURIComponent(cred.user.email || normalizedEmail)}`);
          return;
        }
        setError(sessionData.error || 'Could not establish server session.');
        setLoading(false);
        return;
      }

      const safeNext =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
          ? nextPath
          : sessionData.isAdmin
            ? '/admin'
            : '/paths';
      if (sessionData.hasProfile === false && !sessionData.isAdmin) {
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
      } else if (code === 'auth/user-disabled') {
        setError(
          `This account has been blocked. Only active @${ALLOWED_EMAIL_DOMAIN} college accounts are allowed.`
        );
      } else {
        setError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell variant="login">
      <Suspense fallback={null}>
        <LoginParamWatcher onParams={setQueryState} />
      </Suspense>

      <div className="mx-auto w-full max-w-md">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0A3566] sm:text-[28px]">
          Login to Your Account
        </h1>
        <p className="mt-1 text-xs text-[#2D4C6E] sm:text-sm">
          Access your courses, projects and more with your{' '}
          <span className="font-semibold text-[#0A3566]">@{ALLOWED_EMAIL_DOMAIN}</span> email
        </p>

        {justVerified && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Email verified! Sign in below to enter the academy.</span>
          </div>
        )}

        {justReset && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Password reset successful! Sign in below with your new password.</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div className="relative flex items-center rounded-full border border-white/90 bg-white/85 px-2.5 py-1.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_6px_18px_-8px_rgba(18,75,140,0.2)] focus-within:border-[#3A84CE] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#3A84CE]/20">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#1D70C6] ring-1 ring-[#CFE3F8]">
              <Mail className="h-4 w-4" />
            </span>
            <label htmlFor="loginEmail" className="sr-only">
              Email address
            </label>
            <input
              id="loginEmail"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`student@${ALLOWED_EMAIL_DOMAIN}`}
              className="w-full bg-transparent px-3 py-1 text-sm text-[#0F2F57] placeholder:text-[#55718E] focus:outline-none"
            />
          </div>

          <div className="relative flex items-center rounded-full border border-white/90 bg-white/85 px-2.5 py-1.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_6px_18px_-8px_rgba(18,75,140,0.2)] focus-within:border-[#3A84CE] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#3A84CE]/20">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E5F0FC] text-[#1D70C6] ring-1 ring-[#CFE3F8]">
              <Lock className="h-4 w-4" />
            </span>
            <label htmlFor="loginPassword" className="sr-only">
              Password
            </label>
            <input
              id="loginPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-transparent px-3 py-1 pr-9 text-sm text-[#0F2F57] placeholder:text-[#55718E] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="mr-2 text-[#456382] transition hover:text-[#0A3566]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between px-1 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#1E3F66]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#9CBBD9] accent-[#1D70C6]"
              />
              Remember Me
            </label>
            <Link
              href={
                email.trim()
                  ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                  : '/forgot-password'
              }
              className="font-semibold text-[#155CA8] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="relative flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#4C9FE3] via-[#2878C5] to-[#135499] px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_24px_-10px_rgba(25,95,168,0.6)] transition hover:brightness-105 disabled:opacity-60"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <span>{loading ? 'Signing in...' : 'Login'}</span>
            {!loading && (
              <span className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-[#3D5B7A]">
          <span className="h-px flex-1 bg-[#CFDFF0]" />
          <span>or continue with</span>
          <span className="h-px flex-1 bg-[#CFDFF0]" />
        </div>

        <GoogleAuthButton
          nextPath={nextPath}
          label="Continue with Google"
          variant="light-pill"
          onError={setError}
        />

        <p className="mt-6 text-center text-xs text-[#2E4A68]">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-[#155CA8] hover:underline">
            Sign up here
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
