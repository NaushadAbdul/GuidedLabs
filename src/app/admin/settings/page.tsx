'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Save, Settings } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import { useTheme } from '@/components/shared/theme/ThemeProvider';
import type { PlatformGeneralSettings } from '@/types/database';

export default function AdminSettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [settings, setSettings] = useState<PlatformGeneralSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.settings) setSettings(json.settings);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (res.ok) {
        setSettings(data.settings);
        setMsg('Platform settings saved and applied live!');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="template-card p-10 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#3583C6]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="template-hero-banner p-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3583C6]">
          <Settings className="h-4 w-4" /> Platform Configuration
        </span>
        <h1 className="mt-1 font-display text-2xl font-bold text-text-heading sm:text-[28px]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Configure registration gates, maintenance banners, certificate automation, and theme preferences.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#DCE6C8] bg-[#F5F9EB] p-3.5 text-xs font-medium text-[#2C3A1D]">
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="template-card max-w-3xl space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-text-muted">Platform Name</label>
            <input
              value={settings.platform_name}
              onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted">Institution Name</label>
            <input
              value={settings.college_name}
              onChange={(e) => setSettings({ ...settings, college_name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-text-muted">
            Global Maintenance / Campus Banner (leave empty to hide)
          </label>
          <input
            value={settings.maintenance_banner}
            onChange={(e) => setSettings({ ...settings, maintenance_banner: e.target.value })}
            placeholder="e.g. Scheduled lab evaluation at 4:00 PM IST today."
            className="mt-1 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
          />
        </div>

        <div className="space-y-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3.5 text-xs">
            <div>
              <p className="font-semibold text-text-heading">Allow New Student Registrations</p>
              <p className="text-[11px] text-text-muted">Enforced server-side in /api/auth/register</p>
            </div>
            <input
              type="checkbox"
              checked={settings.registration_open}
              onChange={(e) => setSettings({ ...settings, registration_open: e.target.checked })}
              className="h-4 w-4 accent-[#3583C6]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3.5 text-xs">
            <div>
              <p className="font-semibold text-text-heading">Auto-Issue Course Certificates</p>
              <p className="text-[11px] text-text-muted">
                Automatically issue PDF certificates when students finish 100% of a published course
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.auto_issue_certificates}
              onChange={(e) =>
                setSettings({ ...settings, auto_issue_certificates: e.target.checked })
              }
              className="h-4 w-4 accent-[#3583C6]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3.5 text-xs">
            <div>
              <p className="font-semibold text-text-heading">Default Leaderboard Opt-In</p>
              <p className="text-[11px] text-text-muted">Default visibility preference for new students</p>
            </div>
            <input
              type="checkbox"
              checked={settings.default_leaderboard_opt_in}
              onChange={(e) =>
                setSettings({ ...settings, default_leaderboard_opt_in: e.target.checked })
              }
              className="h-4 w-4 accent-[#3583C6]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full border border-border-subtle bg-bg-subtle px-4 py-2 text-xs font-semibold text-text-heading"
          >
            Interface Theme: {theme === 'dark' ? 'Dark' : 'Light'} (Switch)
          </button>

          <SpecularButton
            type="submit"
            variant="blue"
            size="custom"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Platform Settings
          </SpecularButton>
        </div>
      </form>
    </div>
  );
}
