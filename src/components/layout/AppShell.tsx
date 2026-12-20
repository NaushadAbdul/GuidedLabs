'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  ClipboardCheck,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Pin,
  Route,
  Search,
  ShieldCheck,
  Sun,
  Terminal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MAIN_NAV_ITEMS } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import type { AdminAnnouncement } from '@/types/database';
import { signOut } from 'firebase/auth';

const ICON_MAP = {
  LayoutDashboard,
  Route,
  BookOpen,
  ClipboardCheck,
  FolderGit2,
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
  canAccessAdmin = false,
  announcements = [],
  maintenanceBanner = '',
}: {
  children: React.ReactNode;
  userSummary: AppShellUserSummary | null;
  backendConfigured?: boolean;
  canAccessAdmin?: boolean;
  announcements?: AdminAnnouncement[];
  maintenanceBanner?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const pinnedAnnouncement = announcements.find((a) => a.pinned) ?? null;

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

      {maintenanceBanner && (
        <div
          role="status"
          className="border-b border-[#3583C6]/25 bg-[#E8F1FA] px-4 py-2 text-center text-xs font-medium text-[#10253A] dark:bg-[#1c2c3c] dark:text-[#eef3f7]"
        >
          {maintenanceBanner}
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

          <div className="flex items-center gap-2">
            {canAccessAdmin && (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 rounded-full border border-[#3583C6]/35 bg-[#E8F1FA] px-3.5 py-1.5 text-xs font-semibold text-[#1B3B57] transition hover:bg-[#d8e8f7] dark:bg-[#1c2c3c] dark:text-[#eef3f7] sm:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#3583C6]" />
                Admin Console
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-bg-subtle text-text-secondary transition hover:bg-bg-elevated hover:text-text-heading"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {userSummary && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Platform announcements"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-bg-subtle text-text-secondary transition hover:bg-bg-elevated hover:text-text-heading"
                >
                  <Bell className="h-4 w-4" />
                  {announcements.length > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#3583C6]" />
                  )}
                </button>
                {notifOpen && (
                  <div className="template-card absolute right-0 mt-2 w-80 p-3 shadow-lg">
                    <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-text-heading">
                        <Megaphone className="h-3.5 w-3.5 text-[#3583C6]" /> Announcements
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-text-muted hover:text-text-primary"
                      >
                        Close
                      </button>
                    </div>
                    {announcements.length === 0 ? (
                      <p className="py-4 text-center text-xs text-text-muted">
                        No announcements yet.
                      </p>
                    ) : (
                      <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                        {announcements.map((a) => (
                          <div
                            key={a.id}
                            className="rounded-xl border border-border-subtle bg-bg-primary p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-text-heading">{a.title}</span>
                              {a.pinned && <Pin className="h-3 w-3 shrink-0 text-[#3583C6]" />}
                            </div>
                            <p className="mt-1 text-text-secondary">{a.message}</p>
                            <p className="mt-1 text-[10px] text-text-muted">
                              {new Date(a.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {!userSummary && (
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
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Academic Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-bg-secondary px-4 py-6 lg:block">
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

            {canAccessAdmin && (
              <Link
                href="/admin"
                className="mt-3 flex items-center gap-3 rounded-xl border border-[#3583C6]/25 bg-[#E8F1FA]/70 px-3.5 py-2.5 text-[14px] font-semibold text-[#1B3B57] transition hover:bg-[#d8e8f7] dark:bg-[#1c2c3c] dark:text-[#eef3f7]"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#3583C6]" />
                <span>Admin Console</span>
              </Link>
            )}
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
                {canAccessAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="mt-2 flex items-center gap-3 rounded-lg border border-[#3583C6]/25 bg-[#E8F1FA] px-3 py-2.5 text-sm font-semibold text-[#1B3B57]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#3583C6]" />
                    <span>Admin Console</span>
                  </Link>
                )}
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
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {pinnedAnnouncement && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#DCE6C8] bg-[#F5F9EB] px-4 py-3 text-xs text-[#2C3A1D] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#4C7A2B]" />
              <div className="min-w-0 flex-1">
                <span className="font-semibold">{pinnedAnnouncement.title}: </span>
                <span>{pinnedAnnouncement.message}</span>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
