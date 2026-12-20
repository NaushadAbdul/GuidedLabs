import { ALLOWED_EMAIL_DOMAIN, COLLEGE_NAME, PLATFORM_NAME } from '@/lib/constants/academy';
import { getAdminDb } from '@/lib/firebase/admin';
import type { PlatformAiSettings, PlatformGeneralSettings } from '@/types/database';

export const DEFAULT_GENERAL_SETTINGS: PlatformGeneralSettings = {
  platform_name: PLATFORM_NAME,
  college_name: COLLEGE_NAME,
  allowed_email_domain: ALLOWED_EMAIL_DOMAIN,
  registration_open: true,
  maintenance_banner: '',
  auto_issue_certificates: true,
  default_leaderboard_opt_in: false,
  updated_at: new Date(0).toISOString(),
};

export const DEFAULT_AI_SETTINGS: PlatformAiSettings = {
  ai_enabled: true,
  rate_limit_per_10min: 15,
  allowed_actions: ['explain', 'hint', 'debug', 'practice', 'alternative', 'translate'],
  system_prompt_addendum: '',
  max_output_tokens: 900,
  updated_at: new Date(0).toISOString(),
};

export async function getPlatformGeneralSettings(): Promise<PlatformGeneralSettings> {
  const db = getAdminDb();
  if (!db) return DEFAULT_GENERAL_SETTINGS;

  try {
    const snap = await db.collection('platform_settings').doc('general').get();
    if (!snap.exists) return DEFAULT_GENERAL_SETTINGS;
    return {
      ...DEFAULT_GENERAL_SETTINGS,
      ...(snap.data() as Partial<PlatformGeneralSettings>),
    };
  } catch {
    return DEFAULT_GENERAL_SETTINGS;
  }
}

export async function updatePlatformGeneralSettings(
  updates: Partial<PlatformGeneralSettings>,
  updatedBy: string
): Promise<PlatformGeneralSettings> {
  const db = getAdminDb();
  const next: PlatformGeneralSettings = {
    ...(await getPlatformGeneralSettings()),
    ...updates,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy,
  };
  if (db) {
    await db.collection('platform_settings').doc('general').set(next, { merge: true });
  }
  return next;
}

export async function getPlatformAiSettings(): Promise<PlatformAiSettings> {
  const db = getAdminDb();
  if (!db) return DEFAULT_AI_SETTINGS;

  try {
    const snap = await db.collection('platform_settings').doc('ai').get();
    if (!snap.exists) return DEFAULT_AI_SETTINGS;
    return {
      ...DEFAULT_AI_SETTINGS,
      ...(snap.data() as Partial<PlatformAiSettings>),
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export async function updatePlatformAiSettings(
  updates: Partial<PlatformAiSettings>,
  updatedBy: string
): Promise<PlatformAiSettings> {
  const db = getAdminDb();
  const next: PlatformAiSettings = {
    ...(await getPlatformAiSettings()),
    ...updates,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy,
  };
  if (db) {
    await db.collection('platform_settings').doc('ai').set(next, { merge: true });
  }
  return next;
}
