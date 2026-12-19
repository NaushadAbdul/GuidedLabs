'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, Loader2, ShieldAlert } from 'lucide-react';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { ALLOWED_EMAIL_DOMAIN, COLLEGE_BRANCHES, STUDY_YEARS } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { evaluatePasswordStrength, registerSchema } from '@/lib/validation/schemas';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [branch, setBranch] = useState<string>(COLLEGE_BRANCHES[0]);
  const [yearOfStudy, setYearOfStudy] = useState<number>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsed = registerSchema.safeParse({
      fullName,
      rollNumber,
      branch,
      yearOfStudy,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your registration details.');
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase Web SDK is not configured in .env.local.');
      return;
    }

    setLoading(true);
    try {
      const checkRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'check_roll',
          rollNumber: parsed.data.rollNumber,
        }),
      });
      const checkText = await checkRes.text();
      const checkData = checkText ? JSON.parse(checkText) : {};
      if (!checkRes.ok) {
        setError(checkData.error || `Roll number check failed (${checkRes.status}).`);
        setLoading(false);
        return;
      }

      const cred = await createUserWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password
      );
      await updateProfile(cred.user, { displayName: parsed.data.fullName });

      const idToken = await cred.user.getIdToken();

      const finalizeRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'finalize',
          idToken,
          fullName: parsed.data.fullName,
          rollNumber: parsed.data.rollNumber,
          branch: parsed.data.branch,
          yearOfStudy: parsed.data.yearOfStudy,
        }),
      });
      const finalizeText = await finalizeRes.text();
      const finalizeData = finalizeText ? JSON.parse(finalizeText) : {};

      if (!finalizeRes.ok) {
        await deleteUser(cred.user).catch(() => {});
        setError(finalizeData.error || 'Failed to save student profile.');
        setLoading(false);
        return;
      }

      await sendEmailVerification(cred.user, {
        url: `${window.location.origin}/login?verified=1`,
      });
      await signOut(auth);

      setSuccessMsg(
        finalizeData.message ||
          'Account created! Please check your college email inbox and click the Firebase verification link before logging in.'
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') {
        setError('This email address is already registered. Please log in instead.');
      } else if (code === 'auth/weak-password') {
        setError('Password is too weak. Choose at least 8 characters with mixed types.');
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      maxWidthClass="max-w-5xl"
      headline="Join the Academy. Write Real Code. Level Up."
      subheadline={`Register free with your @${ALLOWED_EMAIL_DOMAIN} college email or Google and start interactive Python, Web, SQL, and AI lessons.`}
    >
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Create Account
        </h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Sign up with your Amrita Sai college Google account or roll number.
        </p>

        <div className="mt-3.5 flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>
            <strong className="text-slate-800">College Email Only:</strong> Use your official{' '}
            <span className="font-semibold text-slate-800">@{ALLOWED_EMAIL_DOMAIN}</span> email
            address. Personal email IDs are not permitted.
          </span>
        </div>

        <div className="mt-4">
          <GoogleAuthButton
            nextPath="/paths"
            label="Continue with Google"
            variant="light-pill"
            onError={setError}
          />
        </div>

        <div className="my-4 flex items-center gap-3 text-[11px] text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          <span>Or register with email</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {successMsg ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <h2 className="font-display text-base font-semibold text-emerald-900">
                  Verify Your Email Address
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800">{successMsg}</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Link
                    href={`/verify-email?email=${encodeURIComponent(email)}`}
                    className="rounded-full bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f2937]"
                  >
                    Verification Guide
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Go to Login
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="fullName" className="block text-xs font-medium text-slate-700">
                Full Student Name *
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Sai Charan Reddy"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rollNumber" className="block text-xs font-medium text-slate-700">
                  Roll Number *
                </label>
                <input
                  id="rollNumber"
                  type="text"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                  placeholder="e.g., 23AS1A0501"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm uppercase text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label htmlFor="yearOfStudy" className="block text-xs font-medium text-slate-700">
                  Year of Study *
                </label>
                <select
                  id="yearOfStudy"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  {STUDY_YEARS.map((y) => (
                    <option key={y.value} value={y.value}>
                      {y.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="branch" className="block text-xs font-medium text-slate-700">
                Branch / Department *
              </label>
              <select
                id="branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                {COLLEGE_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-700">
                College Email *
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`student@${ALLOWED_EMAIL_DOMAIN}`}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="block text-xs font-medium text-slate-700">
                  Password *
                </label>
                <div className="relative mt-1">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="8+ mixed chars"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-700">
                  Confirm Password *
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            {password.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Password strength</span>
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
                        c.met ? 'text-emerald-600' : 'text-slate-400'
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
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D2E21] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Creating Student Account...' : 'Create Account'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-slate-900 hover:underline">
            Log in here
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
