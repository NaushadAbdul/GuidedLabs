import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ACHIEVEMENTS_CATALOG } from '@/data/achievements';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { syncLeaderboardSnapshot } from '@/lib/gamification/service';

const awardXpSchema = z.object({
  action: z.literal('award_xp'),
  userId: z.string().min(1),
  amount: z.coerce.number().int().min(5).max(1000),
  reason: z.string().trim().min(3).max(160),
});

const revokeCertSchema = z.object({
  action: z.literal('revoke_certificate'),
  certificateCode: z.string().min(3),
});

const postSchema = z.discriminatedUnion('action', [awardXpSchema, revokeCertSchema]);

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const db = getAdminDb()!;
  const [xpSnap, streaksSnap, certsSnap, lbSnap, badgesGroupSnap, profilesSnap] = await Promise.all([
    db.collection('xp_transactions').orderBy('created_at', 'desc').limit(100).get().catch(() => null),
    db.collection('learning_streaks').get().catch(() => null),
    db.collection('certificates').orderBy('issued_at', 'desc').limit(50).get().catch(() => null),
    db.collection('leaderboard_public').orderBy('total_xp', 'desc').limit(25).get().catch(() => null),
    db.collectionGroup('badges').get().catch(() => null),
    db.collection('profiles').get(),
  ]);

  const profileMap = new Map<string, Record<string, unknown>>(
    profilesSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
  );

  const badgeUnlockCounts = new Map<string, number>();
  for (const d of badgesGroupSnap?.docs ?? []) {
    const slug = String(d.data().achievement_slug ?? d.id);
    badgeUnlockCounts.set(slug, (badgeUnlockCounts.get(slug) ?? 0) + 1);
  }

  const badges = ACHIEVEMENTS_CATALOG.map((b) => ({
    ...b,
    unlockedCount: badgeUnlockCounts.get(b.slug) ?? 0,
  }));

  const recentXp = (xpSnap?.docs ?? []).map((d) => {
    const data = d.data();
    const prof = profileMap.get(String(data.user_id ?? ''));
    return {
      id: d.id,
      user_id: String(data.user_id ?? ''),
      user_name: String(prof?.full_name ?? 'Student'),
      amount: Number(data.amount ?? 0),
      source_type: String(data.source_type ?? ''),
      source_ref: String(data.source_ref ?? ''),
      created_at: String(data.created_at ?? ''),
    };
  });

  const certificates = (certsSnap?.docs ?? []).map((d) => ({
    id: d.id,
    ...d.data(),
  }));

  const leaderboard = (lbSnap?.docs ?? []).map((d, idx) => ({
    rank: idx + 1,
    uid: d.id,
    ...d.data(),
  }));

  const topStreaks = (streaksSnap?.docs ?? [])
    .map((d) => {
      const data = d.data();
      const prof = profileMap.get(d.id);
      return {
        uid: d.id,
        full_name: String(prof?.full_name ?? 'Student'),
        current_streak: Number(data.current_streak ?? 0),
        longest_streak: Number(data.longest_streak ?? 0),
        last_activity_date: data.last_activity_date ?? null,
      };
    })
    .sort((a, b) => b.current_streak - a.current_streak)
    .slice(0, 15);

  const studentsList = profilesSnap.docs.map((d) => ({
    uid: d.id,
    full_name: String(d.data().full_name ?? 'Student'),
    roll_number: String(d.data().roll_number ?? ''),
  }));

  return NextResponse.json({
    badges,
    recentXp,
    certificates,
    leaderboard,
    topStreaks,
    studentsList,
  });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid gamification request.' },
      { status: 400 }
    );
  }

  if (parsed.data.action === 'award_xp') {
    const { userId, amount, reason } = parsed.data;
    const now = new Date().toISOString();
    const key = `admin-grant:${userId}:${Date.now()}`;
    await db.collection('xp_transactions').doc(key.replace(/[^a-zA-Z0-9_-]/g, '_')).set({
      user_id: userId,
      amount,
      source_type: 'achievement',
      source_ref: `Admin Grant: ${reason}`,
      idempotency_key: key,
      created_at: now,
    });
    await syncLeaderboardSnapshot(userId);

    await recordAdminAuditLog({
      actor: admin,
      action: 'gamification.award_xp',
      resourceType: 'xp_transaction',
      resourceId: userId,
      summary: `Awarded +${amount} XP to ${userId} (${reason})`,
    });

    return NextResponse.json({ ok: true });
  }

  const { certificateCode } = parsed.data;
  await db.collection('certificates').doc(certificateCode).delete();
  await recordAdminAuditLog({
    actor: admin,
    action: 'certificate.revoke',
    resourceType: 'certificate',
    resourceId: certificateCode,
    summary: `Revoked certificate ${certificateCode}`,
  });

  return NextResponse.json({ ok: true });
}
