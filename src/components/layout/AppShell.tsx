'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Flame,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Play,
  Route,
  Sparkles,
  Sun,
  Terminal,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { AcademyLogo, StudentPixelAvatar } from '@/components/brand/AcademyLogo';
import { AIBrainParticleBackground } from '@/components/hero/AIBrainParticleBackground';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MAIN_NAV_ITEMS } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { signOut } from 'firebase/auth';

const ICON_MAP = {
  LayoutDashboard,
  Route,
  BookOpen,
  Terminal,
  Sparkles,
  FolderGit2,
  Trophy,
  User,
} as const;

export interface AppShellUserSummary {
  id: string;
  fullName: string;
  rollNumber: string;
  branch: string;
  yearOfStudy: number;
  avatarSeed: string;
  totalXp: number;
  level: number;
  levelTitle: string;
  progressPercent: number;
  currentStreak: number;
  continueHref: string;
  continueLabel: string;
}

export function AppShell({
  children,
  userSummary,
  backendConfigured = true,
}: {
  children: React.ReactNode;
  userSummary: AppShellUserSummary | null;
  backendConfigured?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    const auth = getFirebaseAuth();
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  };

  return (
    <div
      className={`relative min-h-screen text-text-primary ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-[#05091E] via-[#061518] to-[#061A12]'
          : 'bg-slate-50'
      }`}
    >
      {theme === 'dark' && <AIBrainParticleBackground fixed subtle />}

      <div className="relative z-10 min-h-screen">
      {!backendConfigured && (
        <div
          role="status"
          className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-300"
        >
          Setup Notice: Firebase Admin SDK credentials are not configured in <code>.env.local</code>.
          Catalog browsing and local code sandboxes work; server-verified auth and cloud progress require Firebase Admin keys.
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05091E]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary lg:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href={userSummary ? '/dashboard' : '/'} className="rounded-lg">
              <AcademyLogo size={34} />
            </Link>
          </div>

          {/* Persistent Learning Progress & Continue Learning */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {userSummary ? (
              <>
                <div
                  className="hidden items-center gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-3 py-1.5 md:flex"
                  title={`Level ${userSummary.level}: ${userSummary.levelTitle}`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                    <Zap className="h-3.5 w-3.5" />
                    <span>{userSummary.totalXp} XP</span>
                  </div>
                  <div className="h-3.5 w-px bg-border-subtle" />
                  <div className="flex items-center gap-1 text-xs font-semibold text-amber-400">
                    <Flame className="h-3.5 w-3.5" />
                    <span>{userSummary.currentStreak}d</span>
                  </div>
                  <div className="h-3.5 w-px bg-border-subtle" />
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-text-muted">
                      Lv.{userSummary.level}
                    </span>
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-bg-subtle">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-indigo to-brand-violet transition-all duration-500"
                        style={{ width: `${userSummary.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <Link
                  href={userSummary.continueHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6C5CE7] px-3.5 py-2 font-sans text-[15px] font-semibold text-white shadow-glow transition hover:bg-[#5B4BD5]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span className="hidden sm:inline">{userSummary.continueLabel}</span>
                  <span className="sm:hidden">Continue</span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/courses"
                  className="hidden rounded-xl px-3 py-2 font-sans text-[15px] font-medium text-text-nav hover:text-white sm:inline-flex"
                >
                  Explore Courses
                </Link>
                <Link
                  href="/playground"
                  className="hidden rounded-xl px-3 py-2 font-sans text-[15px] font-medium text-text-nav hover:text-white sm:inline-flex"
                >
                  Playground
                </Link>
                <Link
                  href="/login"
                  className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 font-sans text-[15px] font-semibold text-white hover:border-white/35"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-[#6C5CE7] px-3.5 py-2 font-sans text-[15px] font-semibold text-white shadow-glow hover:bg-[#5B4BD5]"
                >
                  Join Free
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Sidebar (when logged in or browsing app) */}
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#05091E]/75 px-3 py-6 backdrop-blur-md lg:block">
          {userSummary && (
            <div className="mb-5 rounded-2xl border border-border-subtle bg-bg-elevated p-3.5">
              <div className="flex items-center gap-3">
                <StudentPixelAvatar
                  seed={userSummary.avatarSeed}
                  name={userSummary.fullName}
                  size={40}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text-primary">
                    {userSummary.fullName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-text-muted">
                    {userSummary.rollNumber} • Yr {userSummary.yearOfStudy}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-text-muted">
                <span>{userSummary.levelTitle}</span>
                <span className="font-mono text-indigo-400">Lv.{userSummary.level}</span>
              </div>
            </div>
          )}

          <nav aria-label="Main navigation" className="space-y-1">
            {MAIN_NAV_ITEMS.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const active =
                pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-sans text-[15px] font-medium transition ${
                    active
                      ? 'bg-[#6C5CE7] text-white shadow-glow'
                      : 'text-text-nav hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {userSummary && (
            <div className="mt-6 border-t border-border-subtle pt-4">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-muted transition hover:bg-rose-500/10 hover:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
                <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex w-72 flex-col border-r border-border-subtle bg-bg-secondary p-4">
              <div className="mb-4 flex items-center justify-between">
                <AcademyLogo size={30} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-text-muted hover:text-text-primary"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1">
                {MAIN_NAV_ITEMS.map((item) => {
                  const Icon = ICON_MAP[item.icon];
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-sans text-[15px] font-medium ${
                        active
                          ? 'bg-indigo-500/15 text-indigo-400'
                          : 'text-text-nav hover:bg-bg-elevated'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              {userSummary && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      </div>
    </div>
  );
}
