import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { getPlatformAiSettings, updatePlatformAiSettings } from '@/lib/admin/settings';
import { getAdminDb } from '@/lib/firebase/admin';
import { isAiConfigured } from '@/lib/firebase/config';

const aiSettingsPatchSchema = z.object({
  ai_enabled: z.boolean().optional(),
  rate_limit_per_10min: z.coerce.number().int().min(1).max(120).optional(),
  allowed_actions: z
    .array(z.enum(['explain', 'hint', 'debug', 'practice', 'alternative', 'translate']))
    .min(1)
    .optional(),
  system_prompt_addendum: z.string().max(1000).optional(),
  max_output_tokens: z.coerce.number().int().min(200).max(2000).optional(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const db = getAdminDb()!;
  const [settings, logsSnap, profilesSnap] = await Promise.all([
    getPlatformAiSettings(),
    db.collection('ai_usage_logs').orderBy('created_at', 'desc').limit(150).get().catch(() => null),
    db.collection('profiles').get(),
  ]);

  const profileMap = new Map<string, Record<string, unknown>>(
    profilesSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
  );

  const logs = (logsSnap?.docs ?? []).map((d) => {
    const data = d.data();
    const prof = profileMap.get(String(data.user_id ?? ''));
    return {
      id: d.id,
      user_id: String(data.user_id ?? ''),
      user_name: String(prof?.full_name ?? 'Student'),
      provider: String(data.provider ?? ''),
      model: String(data.model ?? ''),
      action_type: String(data.action_type ?? 'explain'),
      prompt_chars: Number(data.prompt_chars ?? 0),
      response_chars: Number(data.response_chars ?? 0),
      created_at: String(data.created_at ?? ''),
    };
  });

  const actionCounts = new Map<string, number>();
  const modelCounts = new Map<string, number>();
  const userCounts = new Map<string, { name: string; count: number }>();

  for (const log of logs) {
    actionCounts.set(log.action_type, (actionCounts.get(log.action_type) ?? 0) + 1);
    modelCounts.set(log.model, (modelCounts.get(log.model) ?? 0) + 1);
    const existing = userCounts.get(log.user_id);
    userCounts.set(log.user_id, {
      name: log.user_name,
      count: (existing?.count ?? 0) + 1,
    });
  }

  return NextResponse.json({
    providerConfigured: isAiConfigured(),
    activeProvider: process.env.AI_PROVIDER || 'gemini',
    activeModel: process.env.GEMINI_MODEL || process.env.AI_MODEL || 'gemini-3.5-flash-lite',
    settings,
    totalCalls: logs.length,
    byAction: Array.from(actionCounts.entries()).map(([action, count]) => ({ action, count })),
    byModel: Array.from(modelCounts.entries()).map(([model, count]) => ({ model, count })),
    topUsers: Array.from(userCounts.entries())
      .map(([uid, v]) => ({ uid, ...v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    recentLogs: logs.slice(0, 40),
  });
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const body = await request.json().catch(() => null);
  const parsed = aiSettingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid AI control settings.' },
      { status: 400 }
    );
  }

  const next = await updatePlatformAiSettings(parsed.data, admin.displayName);
  await recordAdminAuditLog({
    actor: admin,
    action: 'ai.settings_update',
    resourceType: 'platform_settings',
    resourceId: 'ai',
    summary: `Updated AI Control Center settings (enabled=${next.ai_enabled}, rateLimit=${next.rate_limit_per_10min}/10m)`,
    metadata: parsed.data,
  });

  return NextResponse.json({ ok: true, settings: next });
}
