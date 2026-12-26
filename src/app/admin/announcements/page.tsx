'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import { COLLEGE_BRANCHES } from '@/lib/constants/academy';
import type { AdminAnnouncement } from '@/types/database';

export default function AdminAnnouncementsPage() {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [form, setForm] = useState({
    title: '',
    message: '',
    priority: 'info' as 'info' | 'important' | 'urgent',
    audience: 'all' as 'all' | 'branch' | 'year',
    target_branch: COLLEGE_BRANCHES[0] as string,
    target_year: 1,
    pinned: true,
    published: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/announcements', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setItems(data.announcements ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          target_branch: form.audience === 'branch' ? form.target_branch : '',
          target_year: form.audience === 'year' ? form.target_year : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Failed to publish.' });
      } else {
        setFeedback({
          ok: true,
          msg: 'Announcement published! Students can now see it in the notification bell and banner.',
        });
        setForm((p) => ({ ...p, title: '', message: '' }));
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleField = async (a: AdminAnnouncement, field: 'published' | 'pinned') => {
    await fetch('/api/admin/announcements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: a.id, [field]: !a[field] }),
    });
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this announcement?')) return;
    await fetch(`/api/admin/announcements?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="template-hero-banner p-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
          <Megaphone className="h-4 w-4" /> Campus Broadcasts
        </span>
        <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
          Announcements &amp; Notifications
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Publish pinned banners and notifications directly to the student portal.
        </p>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handlePublish} className="template-card space-y-4 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-text-heading">
            <Plus className="h-4 w-4 text-[#3583C6]" /> New Announcement
          </h2>

          <div>
            <label className="text-xs font-semibold text-text-muted">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Python Mid-Term Coding Lab"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-text-muted">Message *</label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Enter details for students..."
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary p-3 text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-text-muted">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as typeof form.priority })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              >
                <option value="info">Info</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted">Audience</label>
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value as typeof form.audience })}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              >
                <option value="all">All Students</option>
                <option value="branch">Specific Branch</option>
                <option value="year">Specific Year</option>
              </select>
            </div>
          </div>

          {form.audience === 'branch' && (
            <select
              value={form.target_branch}
              onChange={(e) => setForm({ ...form, target_branch: e.target.value })}
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            >
              {COLLEGE_BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}

          {form.audience === 'year' && (
            <select
              value={form.target_year}
              onChange={(e) => setForm({ ...form, target_year: Number(e.target.value) })}
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            >
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                className="accent-[#3583C6]"
              />
              Pin as banner
            </label>
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="accent-[#3583C6]"
              />
              Publish immediately
            </label>
          </div>

          <SpecularButton
            type="submit"
            variant="blue"
            size="custom"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Broadcast Announcement
          </SpecularButton>
        </form>

        <div className="template-card space-y-3 p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-text-heading">
            All Announcements ({items.length})
          </h2>

          {loading ? (
            <div className="py-10 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#3583C6]" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-text-muted">No announcements created yet.</p>
          ) : (
            <div className="space-y-3">
              {items.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border border-border-subtle bg-bg-primary p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-text-heading">
                        {a.title}
                      </span>
                      {a.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F2FC] px-2 py-0.5 text-[10px] font-semibold text-[#3583C6]">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      )}
                      <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-[10px] font-semibold uppercase text-text-muted">
                        {a.audience}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        a.published ? 'bg-[#EAF4DF] text-[#4C7A2B]' : 'bg-[#FEF7E6] text-[#9A6700]'
                      }`}
                    >
                      {a.published ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <p className="mt-2 text-text-secondary">{a.message}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
                    <span className="text-[11px] text-text-muted">
                      {a.author_name} • {new Date(a.created_at).toLocaleString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleField(a, 'pinned')}
                        className="rounded-full border border-border-subtle px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {a.pinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleField(a, 'published')}
                        className="rounded-full border border-border-subtle px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {a.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(a.id)}
                        className="rounded-lg p-1 text-[#B42318] hover:bg-[#FEECEC]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
