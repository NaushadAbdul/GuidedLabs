'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { StudentPixelAvatar } from '@/components/shared/brand/AcademyLogo';
import { PageTransition } from '@/components/shared/layout/PageTransition';
import { SkyGlassBackdrop } from '@/components/shared/layout/SkyGlassBackdrop';
import { useKineticSidebar } from '@/components/shared/ui/sterling-gate-kinetic-navigation';
import { getFirebaseAuth } from '@/lib/firebase/client';

export interface AdminNavGroup {
  group: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    group: 'Core',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/users', label: 'Students', icon: Users },
    ],
  },
  {
    group: 'Curriculum',
    items: [
      { href: '/admin/courses', label: 'Courses', icon: BookOpen },
      { href: '/admin/assignments', label: 'Assignments', icon: ClipboardCheck },
      { href: '/admin/announcements', label: 'Notifications', icon: Megaphone },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/admin/ai-control', label: 'AI Control', icon: Bot },
      { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    group: 'Platform',
    items: [
      { href: '/admin/system-health', label: 'System Health', icon: Activity },
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface SearchResultItem {
  id: string;
  label: string;
  sub: string;
  href: string;
}

export function AdminShell({
  children,
  adminUser,
}: {
  children: React.ReactNode;
  adminUser: {
    uid: string;
    displayName: string;
    email: string;
    role: string;
    avatarSeed?: string;
  };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const sidebarRef = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useKineticSidebar(sidebarRef, pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    users: SearchResultItem[];
    courses: SearchResultItem[];
    assignments: SearchResultItem[];
    announcements: SearchResultItem[];
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState<
    { id: string; summary: string; actor_name: string; created_at: string }[]
  >([]);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/admin/overview?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        if (res.ok && data.results) {
          setSearchResults(data.results);
        }
      } catch {
        setSearchResults(null);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const toggleNotifs = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      try {
        const res = await fetch('/api/admin/audit-logs');
        const data = await res.json();
        if (res.ok && Array.isArray(data.logs)) {
          setRecentNotifs(data.logs.slice(0, 6));
        }
      } catch {
        setRecentNotifs([]);
      }
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    const auth = getFirebaseAuth();
    if (auth) await signOut(auth).catch(() => {});
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  };

  const renderBrandBlock = (compact = false) => (
    <Link href="/admin" className={`flex flex-col items-center text-center ${compact ? 'py-1' : 'pb-4'}`}>
      <div
        className={`relative shrink-0 rounded-full bg-white/20 p-1 ring-1 ring-white/55 shadow-md ${
          compact ? 'h-10 w-10' : 'h-16 w-16'
        }`}
      >
        <Image
          src="/images/asist-crest.webp"
          alt="Amrita Sai crest"
          fill
          sizes="64px"
          className="object-contain drop-shadow"
        />
      </div>
      {!compact && (
        <div className="mt-2.5 leading-tight text-white">
          <p className="font-display text-sm font-bold tracking-tight">Amrita Sai</p>
          <p className="text-[11px] font-medium text-white/90">
            Institute of Science &amp; Technology
          </p>
          <p className="mt-0.5 text-[10px] tracking-wide text-white/80">
            Learn • Innovate • Excel
          </p>
        </div>
      )}
    </Link>
  );

  const renderCampusFooterCard = (compact = false) =>
    !compact ? (
      <div className="relative overflow-hidden rounded-2xl border border-white/35 bg-[#1C63B0]/50 shadow-inner">
        <div className="relative h-24 w-full overflow-hidden">
          <Image
            src="/images/campus-building.webp"
            alt="Amrita Sai campus"
            fill
            sizes="220px"
            loading="lazy"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#165196]/90 via-transparent to-transparent" />
        </div>
        <div className="px-3 py-2 text-center text-white">
          <p className="text-xs font-bold leading-tight">Amrita Sai</p>
          <p className="text-[10px] leading-tight text-white/85">
            Coding &amp; Technology Learning Platform
          </p>
        </div>
      </div>
    ) : null;

  const renderNav = (mobile = false) => (
    <div className="space-y-3.5">
      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.group}>
          {(!collapsed || mobile) && (
            <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-white/65">
              {group.group}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => mobile && setMobileOpen(false)}
                  title={collapsed && !mobile ? item.label : undefined}
                  className={`sidebar-nav-item flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition-colors ${
                    active
                      ? 'sidebar-nav-active template-sidebar-active-glass font-semibold'
                      : 'text-white/90 hover:bg-white/15 hover:text-white'
                  } ${collapsed && !mobile ? 'justify-center px-2' : ''}`}
                >
                  <Icon className="sidebar-nav-icon h-4 w-4 shrink-0" />
                  {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const flatSearchHits = searchResults
    ? [
        ...searchResults.users.map((r) => ({ ...r, kind: 'User' })),
        ...searchResults.courses.map((r) => ({ ...r, kind: 'Course' })),
        ...searchResults.assignments.map((r) => ({ ...r, kind: 'Assignment' })),
        ...searchResults.announcements.map((r) => ({ ...r, kind: 'Announcement' })),
      ]
    : [];

    return (
      <div className="relative flex min-h-[100dvh] text-[#0A3566]">
      <SkyGlassBackdrop />

      {/* Desktop Azure-Blue Glass Sidebar */}
      <aside
        ref={sidebarRef}
        className={`template-sidebar-azure relative z-30 hidden shrink-0 flex-col justify-between py-5 transition-all duration-200 lg:flex ${
          collapsed ? 'w-[78px] px-2.5' : 'w-64 px-4'
        }`}
      >
        <div>
          <div className="relative border-b border-white/25 pb-3">
            {renderBrandBlock(collapsed)}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="absolute right-0 top-0 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/35 bg-white/15 text-white transition hover:bg-white/25"
            >
              {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            </button>
          </div>

          <nav aria-label="Admin navigation" className="mt-4">
            {renderNav(false)}
          </nav>
        </div>

        <div className="mt-6 space-y-3">
          {renderCampusFooterCard(collapsed)}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? 'Sign out' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0A3566]/45 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="template-sidebar-azure relative z-10 flex w-72 flex-col justify-between overflow-y-auto p-4 text-white">
            <div>
              <div className="mb-3 flex items-center justify-between border-b border-white/25 pb-3">
                <span className="font-display text-sm font-bold">Amrita Sai Admin</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-white/85 hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNav(true)}
            </div>
            <div className="mt-6 space-y-3">
              {renderCampusFooterCard(false)}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Right Main Workspace Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Frosted Top Search & Profile Bar */}
        <header className="sticky top-0 z-30 border-b border-white/55 bg-white/45 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-[#0A3566] shadow-sm hover:bg-white lg:hidden"
                aria-label="Open admin menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Global Search Input matching template */}
              <div className="relative max-w-md flex-1">
                <div className="flex items-center gap-2 rounded-full border border-white/85 bg-white/80 px-4 py-2 text-sm shadow-sm backdrop-blur-md focus-within:border-[#3583C6] focus-within:bg-white">
                  <Search className="h-4 w-4 shrink-0 text-[#3583C6]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search anything..."
                    className="w-full bg-transparent text-xs text-[#0A3566] placeholder:text-[#6E859C] focus:outline-none sm:text-sm"
                  />
                  {searching && <span className="text-[10px] text-[#6E859C]">...</span>}
                </div>

                {searchQuery.trim() && searchResults && (
                  <div className="template-card absolute left-0 right-0 mt-2 max-h-80 overflow-y-auto p-2 shadow-xl">
                    {flatSearchHits.length === 0 ? (
                      <p className="p-3 text-center text-xs text-text-muted">
                        No matches for &ldquo;{searchQuery}&rdquo;
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {flatSearchHits.map((hit) => (
                          <Link
                            key={`${hit.kind}-${hit.id}`}
                            href={hit.href}
                            onClick={() => setSearchQuery('')}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-white"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-text-heading">{hit.label}</p>
                              <p className="truncate text-[11px] text-text-muted">{hit.sub}</p>
                            </div>
                            <span className="shrink-0 rounded-md bg-[#E8F2FC] px-2 py-0.5 text-[10px] font-semibold text-[#2977C7]">
                              {hit.kind}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/paths"
                className="hidden items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0A3566] shadow-sm transition hover:bg-white sm:inline-flex"
              >
                <GraduationCap className="h-3.5 w-3.5 text-[#2977C7]" />
                Student Portal
              </Link>

              {/* Notification Center */}
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleNotifs}
                  aria-label="Admin notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/85 bg-white/80 text-[#0A3566] shadow-sm transition hover:bg-white"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#2977C7]" />
                </button>

                {notifOpen && (
                  <div className="template-card absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] p-3 shadow-xl">
                    <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-text-heading">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#2977C7]" /> Recent Admin Events
                      </span>
                    </div>
                    {recentNotifs.length === 0 ? (
                      <p className="py-4 text-center text-xs text-text-muted">
                        No recent administrative actions.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {recentNotifs.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-xl border border-white/80 bg-white/75 p-2.5 text-xs"
                          >
                            <p className="font-medium text-text-heading">{n.summary}</p>
                            <p className="mt-0.5 text-[10px] text-text-muted">
                              {n.actor_name} • {new Date(n.created_at).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Admin User Badge matching template (`AS | Admin`) */}
              <div className="hidden items-center gap-2 rounded-full border border-white/85 bg-white/85 py-1 pl-1.5 pr-3.5 shadow-sm sm:flex">
                <StudentPixelAvatar
                  seed={adminUser.avatarSeed || 'byte-knight'}
                  name={adminUser.displayName}
                  size={28}
                />
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-[#0A3566]">{adminUser.displayName}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2977C7]">
                    {adminUser.role}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="safe-px safe-pb min-w-0 flex-1 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <PageTransition>{children}</PageTransition>
          </div>
        </main>
      </div>
    </div>
  );
}
