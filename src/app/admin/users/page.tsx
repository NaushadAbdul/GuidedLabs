'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import { COLLEGE_BRANCHES, STUDY_YEARS } from '@/lib/constants/academy';

interface AdminUserRow {
  uid: string;
  email: string;
  domainAllowed?: boolean;
  emailVerified: boolean;
  disabled: boolean;
  lastSignInTime: string | null;
  creationTime: string;
  full_name: string;
  roll_number: string;
  branch: string;
  year_of_study: number;
  role: string;
  hasProfile: boolean;
  total_xp: number;
  completed_lessons: number;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    roll_number: '',
    branch: COLLEGE_BRANCHES[0] as string,
    year_of_study: 1,
    role: 'student',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        search,
        role: roleFilter,
        branch: branchFilter,
        page: String(page),
        pageSize: '15',
      });
      const res = await fetch(`/api/admin/users?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      } else {
        setFeedback({ ok: false, msg: data.error || 'Failed to load users.' });
      }
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, branchFilter, page]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleUpdateUser = async (uid: string, updates: Record<string, unknown>) => {
    setBusyUid(uid);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, ...updates }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Update failed.' });
      } else {
        setFeedback({ ok: true, msg: 'User updated successfully.' });
        await loadUsers();
      }
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeleteUser = async (user: AdminUserRow) => {
    if (!window.confirm(`Delete user "${user.full_name}" (${user.email}) permanently?`)) return;
    setBusyUid(user.uid);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users?uid=${encodeURIComponent(user.uid)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Delete failed.' });
      } else {
        setFeedback({ ok: true, msg: `Deleted ${user.full_name}.` });
        await loadUsers();
      }
    } finally {
      setBusyUid(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyUid('create');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Failed to create user.' });
      } else {
        setFeedback({ ok: true, msg: `Created account for ${form.full_name}.` });
        setCreateOpen(false);
        setForm({
          full_name: '',
          email: '',
          password: '',
          roll_number: '',
          branch: COLLEGE_BRANCHES[0],
          year_of_study: 1,
          role: 'student',
        });
        await loadUsers();
      }
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="template-hero-banner flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
            <Users className="h-4 w-4" /> User Directory &amp; Access Control
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
            User Management
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage students, faculty, and admins across Firebase Auth and Firestore ({total} total).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadUsers}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DAEB] bg-white/85 px-4 py-2 text-xs font-semibold text-text-heading hover:bg-white dark:border-border-subtle dark:bg-bg-secondary"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <SpecularButton
            type="button"
            variant="blue"
            size="custom"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" /> Add User
          </SpecularButton>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-xs font-medium ${
            feedback.ok
              ? 'border-[#DCE6C8] bg-[#F5F9EB] text-[#2C3A1D]'
              : 'border-[#B42318]/30 bg-[#FEECEC] text-[#B42318]'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Filters */}
      <div className="template-card grid gap-3 p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, roll number..."
            className="w-full rounded-full border border-border-subtle bg-bg-primary py-2 pl-9 pr-4 text-xs text-text-primary focus:border-[#3583C6] focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
          className="rounded-full border border-border-subtle bg-bg-primary px-3.5 py-2 text-xs text-text-primary sm:col-span-3"
        >
          <option value="all">All Roles</option>
          <option value="student">Students</option>
          <option value="faculty">Faculty</option>
          <option value="admin">Admins</option>
        </select>

        <select
          value={branchFilter}
          onChange={(e) => {
            setPage(1);
            setBranchFilter(e.target.value);
          }}
          className="rounded-full border border-border-subtle bg-bg-primary px-3.5 py-2 text-xs text-text-primary sm:col-span-4"
        >
          <option value="all">All Branches</option>
          {COLLEGE_BRANCHES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Responsive Table */}
      <div className="template-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-bg-subtle text-[11px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Roll / Branch</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-text-muted">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#3583C6]" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-text-muted">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.uid} className="hover:bg-bg-subtle/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-text-heading">{u.full_name}</p>
                      <p className="text-[11px] text-text-muted">{u.email || u.uid}</p>
                      {u.domainAllowed === false && (
                        <span className="mt-1 inline-flex rounded-full bg-[#FEECEC] px-2 py-0.5 text-[10px] font-semibold text-[#B42318]">
                          Non-College Email
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-text-primary">{u.roll_number}</p>
                      <p className="max-w-[200px] truncate text-[11px] text-text-muted">
                        {u.branch} • Yr {u.year_of_study}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={busyUid === u.uid}
                        onChange={(e) => handleUpdateUser(u.uid, { role: e.target.value })}
                        className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1 text-xs font-semibold text-text-heading"
                      >
                        <option value="student">student</option>
                        <option value="faculty">faculty</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-[#3583C6]">{u.total_xp} XP</p>
                      <p className="text-[11px] text-text-muted">{u.completed_lessons} lessons</p>
                    </td>
                    <td className="px-4 py-3">
                      {u.disabled ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEECEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#B42318]">
                          Disabled
                        </span>
                      ) : u.emailVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4C7A2B]">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF7E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6700]">
                          Unverified
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() => handleUpdateUser(u.uid, { disabled: !u.disabled })}
                          title={u.disabled ? 'Enable account' : 'Disable account'}
                          className="rounded-lg border border-border-subtle bg-bg-primary p-1.5 text-text-secondary hover:bg-bg-elevated"
                        >
                          {u.disabled ? <Shield className="h-3.5 w-3.5 text-[#4C7A2B]" /> : <Ban className="h-3.5 w-3.5 text-[#9A6700]" />}
                        </button>
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() => handleDeleteUser(u)}
                          title="Delete user"
                          className="rounded-lg border border-border-subtle bg-bg-primary p-1.5 text-[#B42318] hover:bg-[#FEECEC]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3 text-xs text-text-muted">
          <span>
            Page {page} of {totalPages} ({total} users)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-border-subtle bg-bg-primary px-3 py-1 font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-full border border-border-subtle bg-bg-primary px-3 py-1 font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Create User Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253A]/45 p-4 backdrop-blur-[1px]">
          <form onSubmit={handleCreateUser} className="template-card w-full max-w-lg space-y-4 p-6">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="font-display text-lg font-bold text-text-heading">Create Platform Account</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-text-muted">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Full Name</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Roll / Employee ID</label>
                <input
                  required
                  value={form.roll_number}
                  onChange={(e) => setForm({ ...form, roll_number: e.target.value.toUpperCase() })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-text-muted">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@amritasai.org.in"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted">Initial Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-text-muted">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-text-muted">Year</label>
                <select
                  value={form.year_of_study}
                  onChange={(e) => setForm({ ...form, year_of_study: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  {STUDY_YEARS.map((y) => (
                    <option key={y.value} value={y.value}>
                      {y.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-text-muted">Branch</label>
                <select
                  value={form.branch}
                  onChange={(e) => setForm({ ...form, branch: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                >
                  {COLLEGE_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full border border-border-subtle px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <SpecularButton
                type="submit"
                variant="blue"
                size="custom"
                disabled={busyUid === 'create'}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
              >
                {busyUid === 'create' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Create Account
              </SpecularButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
