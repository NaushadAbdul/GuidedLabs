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
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { COLLEGE_BRANCHES, STUDY_YEARS } from '@/lib/constants/academy';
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
      // 1. Pre-check roll number availability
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

      // 2. Create Firebase Authentication user
      const cred = await createUserWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password
      );
      await updateProfile(cred.user, { displayName: parsed.data.fullName });

      const idToken = await cred.user.getIdToken();

      // 3. Persist student profile & lock roll number atomically in Firestore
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

      // 4. Send Firebase email verification (localhost & local IP now in authorizedDomains)
      await sendEmailVerification(cred.user, {
        url: `${window.location.origin}/login?verified=1`,
      });
      await signOut(auth);

      setSuccessMsg(
        finalizeData.message ||
          'Account created! Please check your personal email inbox and click the Firebase verification link before logging in.'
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
    <div className="min-h-screen bg-bg-primary px-4 py-10 text-text-primary academy-grid-bg">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/">
            <AcademyLogo size={34} />
          </Link>
          <Link href="/login" className="text-sm font-medium text-indigo-400 hover:underline">
            Already registered? Log in
          </Link>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6 shadow-card sm:p-8">
          <h1 className="font-display text-2xl font-bold">Student Registration</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Create your free Amrita Sai CodeQuest account using Firebase Authentication with your
            personal email (Gmail, Outlook, etc.) and college roll number.
          </p>

          <div className="mt-4 flex gap-2.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs text-indigo-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
            <span>
              <strong>Verification Scope:</strong> Personal-email verification confirms email
              ownership only and does not independently verify Amrita Sai College enrollment.
            </span>
          </div>

          <div className="mt-5">
            <GoogleAuthButton
              nextPath="/dashboard"
              label="Sign up fast with Google"
              onError={setError}
            />
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-text-muted">
            <span className="h-px flex-1 bg-border-subtle" />
            <span>or register with email &amp; password</span>
            <span className="h-px flex-1 bg-border-subtle" />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <h2 className="font-display text-base font-semibold text-emerald-300">
                    Verify Your Email Address
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">{successMsg}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href={`/verify-email?email=${encodeURIComponent(email)}`}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Verification Instructions
                    </Link>
                    <Link
                      href="/login"
                      className="rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-primary"
                    >
                      Go to Login
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                  1. Full Student Name *
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Sai Charan Reddy"
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-indigo focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rollNumber" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                    2. College Roll Number *
                  </label>
                  <input
                    id="rollNumber"
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                    placeholder="e.g., 23AS1A0501"
                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 font-mono text-sm uppercase text-text-primary placeholder:text-text-muted focus:border-brand-indigo focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="yearOfStudy" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                    4. Year of Study *
                  </label>
                  <select
                    id="yearOfStudy"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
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
                <label htmlFor="branch" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                  3. Branch / Department *
                </label>
                <select
                  id="branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-brand-indigo focus:outline-none"
                >
                  {COLLEGE_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                  5. Personal Email Address *
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@gmail.com or name@outlook.com"
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-indigo focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                  6. Password *
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 chars with A-Z, a-z, 0-9, symbol"
                    className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 pr-10 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-indigo focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-text-muted hover:text-text-primary"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="mt-2 rounded-xl border border-border-subtle bg-bg-primary/60 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-muted">Password strength</span>
                      <span
                        className={`font-semibold ${
                          strength.score >= 4
                            ? 'text-emerald-400'
                            : strength.score === 3
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}
                      >
                        {strength.label}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                      {strength.checks.map((c) => (
                        <div
                          key={c.label}
                          className={`flex items-center gap-1 ${
                            c.met ? 'text-emerald-400' : 'text-text-muted'
                          }`}
                        >
                          <ShieldAlert className="h-3 w-3 shrink-0" />
                          <span>{c.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
                  7. Confirm Password *
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-indigo focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-3 text-sm font-semibold text-white shadow-glow transition hover:opacity-95 disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Creating Student Account...' : 'Create Free Student Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
