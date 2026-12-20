'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileCode2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AcademyLogo, StudentPixelAvatar } from '@/components/brand/AcademyLogo';
import { useTheme } from '@/components/theme/ThemeProvider';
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
      { href: '/admin', label: 'Overview', icon: LayoutDashboard },
      { href: '/admin/users', label: 'User Management', icon: Users },
    ],
  },
  {
    group: 'Curriculum',
    items: [
      { href: '/admin/courses', label: 'Course Management', icon: BookOpen },
      { href: '/admin/lessons', label: 'Lessons & Learning Content', icon: FileCode2 },
      { href: '/admin/assignments', label: 'Assignments', icon: ClipboardCheck },
      { href: '/admin/announcements', label: 'Announcements & Notifications', icon: Megaphone },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/admin/ai-control', label: 'AI Control Centre', icon: Bot },
      { href: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
      { href: '/admin/gamification', label: 'Gamification Management', icon: Award },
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
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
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

  const renderNav = (mobile = false) => (
    <div className="space-y-4">
      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.group}>
          {(!collapsed || mobile) && (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-text-muted">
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
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition ${
                    active
                      ? 'template-nav-active font-semibold'
                      : 'text-text-secondary hover:bg-bg-elevated hover:text-text-heading'
                  } ${collapsed && !mobile ? 'justify-center px-2' : ''}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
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
    <div className="min-h-screen bg-bg-primary text-text-primary">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-bg-secondary/95 backdrop-blur-sm">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-primary text-text-primary hover:bg-bg-elevated lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/admin" className="flex items-center gap-2.5 shrink-0">
              <AcademyLogo size={32} />
              <span className="hidden rounded-full border border-[#DCE6C8] bg-[#EEF5DE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2C3A1D] sm:inline-flex">
                Admin Console
              </span>
            </Link>

            {/* Global Search */}
            <div className="relative ml-2 hidden max-w-md flex-1 md:block">
              <div className="flex items-center gap-2 rounded-full border border-border-subtle bg-bg-subtle px-3.5 py-1.5 text-sm focus-within:border-[#3583C6] focus-within:bg-bg-secondary">
                <Search className="h-4 w-4 shrink-0 text-[#5BA8E2]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search students, courses, assignments..."
                  className="w-full bg-transparent text-xs text-text-primary placeholder:text-text-muted focus:outline-none"
                />
                {searching && <span className="text-[10px] text-text-muted">...</span>}
              </div>

              {searchQuery.trim() && searchResults && (
                <div className="template-card absolute left-0 right-0 mt-2 max-h-80 overflow-y-auto p-2 shadow-lg">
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
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-bg-elevated"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-text-heading">{hit.label}</p>
                            <p className="truncate text-[11px] text-text-muted">{hit.sub}</p>
                          </div>
                          <span className="shrink-0 rounded-md bg-bg-subtle px-2 py-0.5 text-[10px] font-semibold text-[#3583C6]">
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

          <div className="flex items-center gap-2">
            <Link
              href="/paths"
              className="hidden items-center gap-1.5 rounded-full border border-border-subtle bg-bg-subtle px-3 py-1.5 text-xs font-semibold text-text-nav transition hover:bg-bg-elevated sm:inline-flex"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#3583C6]" />
              Student Portal
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-bg-subtle text-text-secondary transition hover:bg-bg-elevated hover:text-text-heading"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleNotifs}
                aria-label="Admin notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-bg-subtle text-text-secondary transition hover:bg-bg-elevated hover:text-text-heading"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#3583C6]" />
              </button>

              {notifOpen && (
                <div className="template-card absolute right-0 mt-2 w-80 p-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-text-heading">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#3583C6]" /> Recent Admin Events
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
                          className="rounded-xl border border-border-subtle bg-bg-primary p-2.5 text-xs"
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

            {/* Admin Profile Pill */}
            <div className="hidden items-center gap-2 rounded-full border border-border-subtle bg-bg-primary py-1 pl-1.5 pr-3 sm:flex">
              <StudentPixelAvatar
                seed={adminUser.avatarSeed || 'byte-knight'}
                name={adminUser.displayName}
                size={28}
              />
              <div className="leading-tight">
                <p className="text-xs font-semibold text-text-heading">{adminUser.displayName}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3583C6]">
                  {adminUser.role}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Collapsible Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 flex-col justify-between border-r border-border-subtle bg-bg-secondary py-5 transition-all duration-200 lg:flex ${
            collapsed ? 'w-[74px] px-2.5' : 'w-64 px-3.5'
          }`}
        >
          <div className="space-y-4">
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-end px-1'}`}>
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-bg-primary text-text-muted hover:bg-bg-elevated hover:text-text-heading"
              >
                {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>
            </div>
            <nav aria-label="Admin navigation">{renderNav(false)}</nav>
          </div>

          <div className="mt-6 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title={collapsed ? 'Sign out' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-[#FEECEC] hover:text-[#B42318] ${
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
              className="fixed inset-0 bg-[#10253A]/45 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex w-72 flex-col justify-between overflow-y-auto border-r border-border-subtle bg-bg-secondary p-4">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <AcademyLogo size={30} />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg p-1.5 text-text-muted hover:text-text-primary"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {renderNav(true)}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-6 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#B42318] hover:bg-[#FEECEC]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
