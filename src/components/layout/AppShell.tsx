'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Flame,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Play,
  Rocket,
  Route,
  Search,
  Sun,
  Terminal,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MAIN_NAV_ITEMS } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { signOut } from 'firebase/auth';

const ICON_MAP = {
  LayoutDashboard,
  Route,
  BookOpen,
  Terminal,
  GitBranch,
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
    <div className="min-h-screen bg-bg-primary text-text-primary">
      {!backendConfigured && (
        <div
          role="status"
          className="border-b border-[#9A6700]/30 bg-[#FEF7E6] px-4 py-2 text-center text-xs font-medium text-[#9A6700]"
        >
          Setup Notice: Firebase Admin SDK credentials are not configured in <code>.env.local</code>.
          Catalog browsing and local code sandboxes work; server-verified auth and cloud progress require Firebase Admin keys.
        </div>
      )}

      {/* Official Academic Top Header */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-bg-secondary/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-primary text-text-primary hover:bg-bg-elevated lg:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href={userSummary ? '/paths' : '/'} className="shrink-0 rounded-lg">
              <AcademyLogo size={34} />
            </Link>
            <Link
              href="/courses"
              className="ml-2 hidden w-full max-w-xs items-center gap-2 rounded-full border border-border-subtle bg-bg-subtle px-4 py-1.5 text-sm text-text-muted transition hover:border-border-strong md:inline-flex"
            >
              <Search className="h-4 w-4 shrink-0 text-[#5BA8E2]" />
              <span className="truncate">Search for courses, projects...</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {userSummary ? (
              <>
                <div
                  className="hidden items-center gap-3 rounded-full border border-border-subtle bg-bg-subtle px-3.5 py-1.5 md:flex"
                  title={`Level ${userSummary.level}: ${userSummary.levelTitle}`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-text-heading">
                    <Zap className="h-3.5 w-3.5 text-[#6A7830]" />
                    <span>{userSummary.totalXp} XP</span>
                  </div>
                  <div className="h-3.5 w-px bg-border-strong" />
                  <div className="flex items-center gap-1 text-xs font-semibold text-[#9A6700] dark:text-amber-300">
                    <Flame className="h-3.5 w-3.5" />
                    <span>{userSummary.currentStreak}d</span>
                  </div>
                  <div className="h-3.5 w-px bg-border-strong" />
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-text-muted">
                      Lv.{userSummary.level}
                    </span>
                    <div className="h-1.5 w-14 overflow-hidden rounded-full bg-border-subtle">
                      <div
                        className="template-progress-fill h-full rounded-full transition-all duration-300"
                        style={{ width: `${userSummary.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <Link
                  href={userSummary.continueHref}
                  className="template-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-xs font-semibold sm:text-sm"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span className="hidden sm:inline">{userSummary.continueLabel}</span>
                  <span className="sm:hidden">Continue</span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/courses"
                  className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-text-nav hover:bg-bg-elevated sm:inline-flex"
                >
                  Courses
                </Link>
                <Link
                  href="/playground"
                  className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-text-nav hover:bg-bg-elevated sm:inline-flex"
                >
                  Playground
                </Link>
                <Link
                  href="/login"
                  className="rounded-full border border-border-subtle bg-bg-secondary px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-elevated"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="template-btn-blue rounded-full px-4 py-2 text-sm font-semibold"
                >
                  Create Account
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-bg-subtle text-text-secondary transition hover:border-border-strong hover:text-text-primary"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Academic Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-bg-secondary px-4 py-6 lg:flex lg:min-h-[calc(100vh-4rem)] lg:flex-col lg:justify-between">
          <div>
            <nav aria-label="Main navigation" className="space-y-1.5">
              {MAIN_NAV_ITEMS.map((item) => {
                const Icon = ICON_MAP[item.icon];
                const active =
                  pathname === item.href ||
                  (item.href !== '/paths' && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium transition ${
                      active
                        ? 'template-nav-active font-semibold'
                        : 'text-text-secondary hover:bg-bg-elevated hover:text-text-heading'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {userSummary && (
              <div className="mt-5 border-t border-border-subtle pt-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-[#FEECEC] hover:text-[#B42318]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="template-sidebar-promo mt-8 p-4 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-white/80 text-[#3583C6] shadow-sm">
              <Rocket className="h-5 w-5" />
            </div>
            <p className="mt-2.5 font-display text-sm font-bold text-text-heading">
              Your Learning Journey Awaits!
            </p>
            <Link
              href={userSummary ? userSummary.continueHref : '/courses'}
              className="template-btn-blue mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
            >
              Start Learning →
            </Link>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#215382]/40 backdrop-blur-[1px]"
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
                  const active =
                    pathname === item.href ||
                    (item.href !== '/paths' && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-[#2D6BA3] text-white'
                          : 'text-text-primary hover:bg-bg-elevated'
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
                  className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#B42318] hover:bg-[#FEECEC]"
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
  );
}
