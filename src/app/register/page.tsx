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
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
  User,
} from 'lucide-react';
import { AuthSplitShell } from '@/components/shared/auth/AuthSplitShell';
import { GoogleAuthButton } from '@/components/shared/auth/GoogleAuthButton';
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
    <AuthSplitShell variant="register">
      <div className="mx-auto w-full max-w-lg">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0A3566] sm:text-[28px]">
          Create Account
        </h1>
        <p className="mt-1 text-xs font-medium text-[#2A609C] sm:text-sm">
          Sign up with your Amrita Sai college Google account or roll number.
        </p>

        <div className="mt-3.5 flex gap-2.5 rounded-2xl border border-white/80 bg-white/55 p-3 text-[11px] leading-relaxed text-[#2C4E73] backdrop-blur-md shadow-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2872C0]" />
          <span>
            <strong className="text-[#0A3566]">College Email Only:</strong> Use your official{' '}
            <span className="font-semibold text-[#0A3566]">@{ALLOWED_EMAIL_DOMAIN}</span> email
            address. Personal email IDs are not permitted.
          </span>
        </div>

        <div className="mt-3.5">
          <GoogleAuthButton
            nextPath="/paths"
            label="Continue with Google"
            variant="light-pill"
            onError={setError}
          />
        </div>

        <div className="my-3.5 flex items-center gap-3 text-[11px] font-medium text-[#4D739B]">
          <span className="h-px flex-1 bg-[#CFDFF0]" />
          <span>Or register with email</span>
          <span className="h-px flex-1 bg-[#CFDFF0]" />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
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
                    className="rounded-full bg-[#1D70C6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16599F]"
                  >
                    Verification Guide
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-full border border-[#C9DDF1] bg-white px-4 py-2 text-xs font-semibold text-[#0A3566] hover:bg-[#F2F7FD]"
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
              <label htmlFor="fullName" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                Full Student Name *
              </label>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                  <User className="h-4 w-4" />
                </span>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Sai Charan Reddy"
                  className="w-full rounded-full border border-white/85 bg-white/72 backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] px-4 py-2 text-sm text-[#0F2F57] placeholder:text-[#7E96AF] focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rollNumber" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                  Roll Number *
                </label>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                    <GraduationCap className="h-4 w-4" />
                  </span>
                  <input
                    id="rollNumber"
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                    placeholder="e.g., 23AS1A0501"
                    className="w-full rounded-full border border-white/85 bg-white/72 backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] px-4 py-2 font-mono text-sm uppercase text-[#0F2F57] placeholder:text-[#7E96AF] focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="yearOfStudy" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                  Year of Study *
                </label>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                    <Calendar className="h-4 w-4" />
                  </span>
                  <select
                    id="yearOfStudy"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(Number(e.target.value))}
                    className="w-full rounded-full border border-white/85 bg-white/72 backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] px-4 py-2 text-sm text-[#0F2F57] focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                  >
                    {STUDY_YEARS.map((y) => (
                      <option key={y.value} value={y.value}>
                        {y.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="branch" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                Branch / Department *
              </label>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                  <BookOpen className="h-4 w-4" />
                </span>
                <select
                  id="branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full rounded-full border border-white/85 bg-white/72 backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] px-4 py-2 text-sm text-[#0F2F57] focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                >
                  {COLLEGE_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="email" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                College Email *
              </label>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`student@${ALLOWED_EMAIL_DOMAIN}`}
                  className="w-full rounded-full border border-white/85 bg-white/72 backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] px-4 py-2 text-sm text-[#0F2F57] placeholder:text-[#7E96AF] focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                  Password *
                </label>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div className="relative w-full">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="8+ mixed chars"
                      className="w-full rounded-full border border-white/85 bg-white/72 backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] px-4 py-2 pr-9 text-sm text-[#0F2F57] placeholder:text-[#7E96AF] focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 text-[#6B87A3] hover:text-[#0A3566]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-1 ml-11 block text-[11px] font-semibold text-[#173D66]">
                  Confirm Password *
                </label>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F0FC] text-[#1D70C6] ring-4 ring-white/80 shadow-sm">
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    id="confirmPassword"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-full border border-white/85 bg-white/72 px-4 py-2 text-sm text-[#0F2F57] placeholder:text-[#7E96AF] shadow-[inset_0_1px_2px_rgba(255,255,255,0.8)] backdrop-blur-md focus:border-[#3A84CE] focus:outline-none focus:ring-2 focus:ring-[#3A84CE]/20"
                  />
                </div>
              </div>
            </div>

            {password.length > 0 && (
              <div className="rounded-xl border border-[#D4E3F2] bg-white/80 p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#4D6D8C]">Password strength</span>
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
                        c.met ? 'text-emerald-600' : 'text-[#7E96AF]'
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
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#4C9FE3] via-[#2878C5] to-[#135499] px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_24px_-10px_rgba(25,95,168,0.6)] transition hover:brightness-105 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{loading ? 'Creating Student Account...' : 'Create Account'}</span>
              {!loading && <ChevronRight className="h-4 w-4" />}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-xs text-[#456382]">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[#1D70C6] hover:underline">
            Log in here
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
