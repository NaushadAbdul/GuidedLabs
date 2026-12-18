import { NextResponse } from 'next/server';
import { getTodaysDailyChallenge } from '@/data/achievements';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import {
  awardXpIdempotent,
  syncStudentAchievementsAndCertificates,
  updateLearningStreak,
} from '@/lib/gamification/service';

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  const db = getAdminDb();

  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user || !user.emailVerified) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    stdout?: string;
    stderr?: string;
  };

  const challenge = getTodaysDailyChallenge();
  const normalized = (body.stdout ?? '').replace(/\r\n/g, '\n').trim();
  const hasError = Boolean((body.stderr ?? '').trim());
  const passed = !hasError && normalized === challenge.expectedStdout;

  if (!passed) {
    return NextResponse.json({
      ok: true,
      passed: false,
      expected: challenge.expectedStdout,
      actual: normalized || '(empty output)',
    });
  }

  const { awarded } = await awardXpIdempotent({
    userId: user.uid,
    amount: challenge.xpReward,
    sourceType: 'daily_challenge',
    sourceRef: `${challenge.id}:${challenge.dateKey}`,
    idempotencyKey: `daily:${user.uid}:${challenge.dateKey}`,
  });

  await updateLearningStreak(user.uid);
  const profileSnap = await db.collection('profiles').doc(user.uid).get();
  const sync = await syncStudentAchievementsAndCertificates({
    userId: user.uid,
    studentName: profileSnap.data()?.full_name || 'Amrita Sai Student',
  });

  return NextResponse.json({
    ok: true,
    passed: true,
    xpAwarded: awarded ? challenge.xpReward : 0,
    alreadyCompletedToday: !awarded,
    unlockedAchievements: sync.unlockedSlugs,
  });
}
