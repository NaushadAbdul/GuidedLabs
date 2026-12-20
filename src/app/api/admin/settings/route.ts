import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { getPlatformGeneralSettings, updatePlatformGeneralSettings } from '@/lib/admin/settings';

const settingsPatchSchema = z.object({
  platform_name: z.string().trim().min(2).max(120).optional(),
  college_name: z.string().trim().min(2).max(120).optional(),
  registration_open: z.boolean().optional(),
  maintenance_banner: z.string().trim().max(400).optional(),
  auto_issue_certificates: z.boolean().optional(),
  default_leaderboard_opt_in: z.boolean().optional(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const settings = await getPlatformGeneralSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const body = await request.json().catch(() => null);
  const parsed = settingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid settings payload.' },
      { status: 400 }
    );
  }

  const next = await updatePlatformGeneralSettings(parsed.data, admin.displayName);
  await recordAdminAuditLog({
    actor: admin,
    action: 'settings.update',
    resourceType: 'platform_settings',
    resourceId: 'general',
    summary: 'Updated general platform settings',
    metadata: parsed.data,
  });

  return NextResponse.json({ ok: true, settings: next });
}
