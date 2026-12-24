'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Code2,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Megaphone,
  Pin,
  Route,
  Search,
  ShieldCheck,
  Terminal,
  Trophy,
  User,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { SkyGlassBackdrop } from '@/components/layout/SkyGlassBackdrop';
import { SpecularButton } from '@/components/ui/SpecularButton';
import {
  SterlingGateKineticNavigation,
  useKineticSidebar,
  type KineticNavItem,
} from '@/components/ui/sterling-gate-kinetic-navigation';
import { MAIN_NAV_ITEMS } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';
import type { AdminAnnouncement } from '@/types/database';
import { signOut } from 'firebase/auth';

const ICON_MAP = {
  LayoutDashboard,
  Route,
  BookOpen,
  ClipboardCheck,
  Code2,
  FolderGit2,
  Terminal,
  GitBranch,
  ListChecks,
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
  const sidebarRef = useRef<HTMLElement>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(true);

  const pinnedAnnouncement = announcements.find((a) => a.pinned) ?? null;

  const kineticNavItems: KineticNavItem[] = useMemo(() => {
    const base: KineticNavItem[] = MAIN_NAV_ITEMS.map((item, idx) => {
      const Icon = ICON_MAP[item.icon];
      return {
        label: item.label,
        href: item.href,
        icon: <Icon className="h-4 w-4 shrink-0" />,
        shapeIndex: (((idx % 5) + 1) as 1 | 2 | 3 | 4 | 5),
        children: item.children?.map((sub) => {
          const SubIcon = ICON_MAP[sub.icon];
          return {
            label: sub.label,
            href: sub.href,
            icon: <SubIcon className="h-3.5 w-3.5 shrink-0" />,
          };
        }),
      };
    });
    if (canAccessAdmin) {
      base.push({
        label: 'Admin Console',
        href: '/admin',
        icon: <ShieldCheck className="h-4 w-4 shrink-0" />,
        shapeIndex: 2,
        badge: 'Admin',
      });
    }
    return base;
  }, [canAccessAdmin]);

  useKineticSidebar(sidebarRef, pathname);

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

  const renderBrandHeader = (href: string) => (
    <Link href={href} className="flex flex-col items-center border-b border-white/25 pb-4 text-center">
      <div className="relative h-14 w-14 shrink-0 rounded-full bg-white/20 p-1 ring-1 ring-white/55 shadow-md">
        <Image
          src="/images/asist-crest.png"
          alt="Amrita Sai crest"
          fill
          sizes="56px"
          className="object-contain drop-shadow"
        />
      </div>
      <div className="mt-2.5 leading-tight text-white">
        <p className="font-display text-sm font-bold tracking-tight">Amrita Sai</p>
        <p className="text-[11px] font-medium text-white/90">
          Institute of Science &amp; Technology
        </p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/80">
          GUIDED LABS
        </p>
      </div>
    </Link>
  );

  const renderCampusMiniCard = () => (
    <div className="relative overflow-hidden rounded-2xl border border-white/35 bg-[#1C63B0]/50 shadow-inner">
      <div className="relative h-24 w-full overflow-hidden">
        <Image
          src="/images/campus-building.jpg"
          alt="Amrita Sai campus"
          fill
          sizes="220px"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#165196]/90 via-transparent to-transparent" />
      </div>
      <div className="px-3 py-2 text-center text-white">
        <p className="text-xs font-bold leading-tight">Amrita Sai Guided Labs</p>
        <p className="text-[10px] leading-tight text-white/85">
          Learn • Code • Practice
        </p>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-[100dvh] text-[#0A3566]">
      <SkyGlassBackdrop />

      {/* Desktop Azure-Blue Frosted Sidebar */}
      <aside
        ref={sidebarRef}
        className="template-sidebar-azure relative z-30 hidden w-64 shrink-0 flex-col px-4 py-5 lg:flex"
      >
        <div>
          {renderBrandHeader(userSummary ? '/paths' : '/')}

          <nav aria-label="Main navigation" className="mt-5 space-y-1.5">
            {MAIN_NAV_ITEMS.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isPracticeGroup = Boolean(item.children?.length);
              const isInPractice = pathname === '/practice' || pathname.startsWith('/practice/');
              const active = !isPracticeGroup
                ? pathname === item.href ||
                  (item.href !== '/paths' && pathname.startsWith(`${item.href}/`))
                : false;

              if (isPracticeGroup && item.children) {
                return (
                  <div key={item.label} className="space-y-1">
                    <div
                      className={`sidebar-nav-item flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
                        isInPractice
                          ? 'bg-white/15 font-semibold text-white'
                          : 'text-white/90 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      <Link href={item.href} className="flex min-w-0 flex-1 items-center gap-3">
                        <Icon className="sidebar-nav-icon h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPracticeOpen((v) => !v)}
                        aria-expanded={practiceOpen}
                        aria-label="Toggle Practice Session sub-navigation"
                        className="rounded-md p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            practiceOpen ? 'rotate-0' : '-rotate-90'
                          }`}
                        />
                      </button>
                    </div>

                    {practiceOpen && (
                      <div className="ml-4 space-y-1 border-l border-white/25 pl-3">
                        {item.children.map((sub) => {
                          const SubIcon = ICON_MAP[sub.icon];
                          const subActive =
                            sub.href === '/practice/dsa'
                              ? pathname === '/practice' ||
                                pathname === '/practice/dsa' ||
                                (pathname.startsWith('/practice/') &&
                                  !pathname.startsWith('/practice/exercises'))
                              : pathname === sub.href || pathname.startsWith(`${sub.href}/`);
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              className={`sidebar-nav-item flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                                subActive
                                  ? 'sidebar-nav-active template-sidebar-active-glass font-semibold'
                                  : 'text-white/85 hover:bg-white/15 hover:text-white'
                              }`}
                            >
                              <SubIcon className="sidebar-nav-icon h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{sub.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`sidebar-nav-item flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
                    active
                      ? 'sidebar-nav-active template-sidebar-active-glass font-semibold'
                      : 'text-white/90 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <Icon className="sidebar-nav-icon h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {canAccessAdmin && (
              <Link
                href="/admin"
                className="sidebar-nav-item mt-3 flex items-center gap-3 rounded-xl border border-white/40 bg-white/15 px-3.5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/25"
              >
                <ShieldCheck className="sidebar-nav-icon h-4 w-4 shrink-0" />
                <span>Admin Console</span>
              </Link>
            )}
          </nav>

          <div className="mt-6 space-y-3">
            {renderCampusMiniCard()}

            {userSummary && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <LogOut className="h-4 w-4" />
                <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Main Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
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
            className="border-b border-[#3583C6]/25 bg-white/75 px-4 py-2 text-center text-xs font-medium text-[#0A3566] backdrop-blur-md"
          >
            {maintenanceBanner}
          </div>
        )}

        {/* Frosted Top Navigation Bar (No Moon Theme Toggle) */}
        <header className="sticky top-0 z-30 border-b border-white/55 bg-white/45 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <SterlingGateKineticNavigation
                items={kineticNavItems}
                buttonClassName="lg:hidden"
                headerSlot={
                  <div className="flex flex-col items-center text-center">
                    <div className="relative h-14 w-14 shrink-0 rounded-full bg-white/20 p-1 ring-1 ring-white/55 shadow-md">
                      <Image
                        src="/images/asist-crest.png"
                        alt="Amrita Sai crest"
                        fill
                        sizes="56px"
                        className="object-contain drop-shadow"
                      />
                    </div>
                    <div className="mt-2.5 leading-tight text-white">
                      <p className="font-display text-sm font-bold tracking-tight">Amrita Sai</p>
                      <p className="text-[11px] font-medium text-white/90">
                        Institute of Science &amp; Technology
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/80">
                        GUIDED LABS
                      </p>
                    </div>
                  </div>
                }
                footerSlot={
                  <div className="space-y-3">
                    {renderCampusMiniCard()}
                    {userSummary && (
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
                      </button>
                    )}
                  </div>
                }
              />
              <Link href={userSummary ? '/paths' : '/'} className="shrink-0 rounded-lg lg:hidden">
                <AcademyLogo size={32} />
              </Link>
              <Link
                href="/courses"
                aria-label="Search courses"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/85 bg-white/80 text-[#3583C6] shadow-sm transition hover:bg-white md:hidden"
              >
                <Search className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="hidden w-full max-w-sm items-center gap-2 rounded-full border border-white/85 bg-white/80 px-4 py-2 text-sm text-[#6E859C] shadow-sm backdrop-blur-md transition hover:bg-white md:inline-flex"
              >
                <Search className="h-4 w-4 shrink-0 text-[#3583C6]" />
                <span className="truncate">Search for courses, topics...</span>
              </Link>
            </div>

            <div className="flex items-center gap-2.5">
              {canAccessAdmin && (
                <Link
                  href="/admin"
                  className="hidden items-center gap-1.5 rounded-full border border-white/85 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#0A3566] shadow-sm transition hover:bg-white sm:inline-flex"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2977C7]" />
                  Admin Console
                </Link>
              )}

              {userSummary && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label="Platform announcements"
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/85 bg-white/80 text-[#0A3566] shadow-sm transition hover:bg-white"
                  >
                    <Bell className="h-4 w-4" />
                    {announcements.length > 0 && (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#2977C7]" />
                    )}
                  </button>
                  {notifOpen && (
                    <div className="template-card absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] p-3 shadow-xl">
                      <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-text-heading">
                          <Megaphone className="h-3.5 w-3.5 text-[#2977C7]" /> Announcements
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
                              className="rounded-xl border border-white/80 bg-white/75 p-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-semibold text-text-heading">{a.title}</span>
                                {a.pinned && <Pin className="h-3 w-3 shrink-0 text-[#2977C7]" />}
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
                    className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-[#0A3566] hover:bg-white/60 sm:inline-flex"
                  >
                    Courses
                  </Link>
                  <Link
                    href="/playground"
                    className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-[#0A3566] hover:bg-white/60 sm:inline-flex"
                  >
                    Playground
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-full border border-white/90 bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#0A3566] shadow-sm hover:bg-white sm:px-4 sm:py-2 sm:text-sm"
                  >
                    Sign In
                  </Link>
                  <SpecularButton
                    variant="blue"
                    size="custom"
                    href="/register"
                    className="px-3 py-1.5 text-xs font-semibold sm:px-4 sm:py-2 sm:text-sm"
                  >
                    Create Account
                  </SpecularButton>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="safe-px safe-pb min-w-0 flex-1 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {pinnedAnnouncement && (
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#DCE6C8] bg-[#F5F9EB]/90 px-4 py-3 text-xs text-[#2C3A1D] backdrop-blur-md">
                <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#4C7A2B]" />
                <div className="min-w-0 flex-1">
                  <span className="font-semibold">{pinnedAnnouncement.title}: </span>
                  <span>{pinnedAnnouncement.message}</span>
                </div>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
