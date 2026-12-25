import { NextResponse } from 'next/server';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { syncLeaderboardSnapshot } from '@/lib/gamification/service';
import { verifySameOrigin } from '@/lib/security/request-guard';
import { profileUpdateSchema } from '@/lib/validation/schemas';

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const snap = await db.collection('profiles').doc(user.uid).get();
  return NextResponse.json({
    profile: snap.exists ? { id: user.uid, ...snap.data() } : null,
    email: user.email,
    emailVerified: user.emailVerified,
  });
}

export async function PATCH(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile update.' },
      { status: 400 }
    );
  }

  const { fullName, branch, yearOfStudy, avatarSeed, bio, careerGoal, leaderboardOptIn } =
    parsed.data;

  const ref = db.collection('profiles').doc(user.uid);
  await ref.set(
    {
      full_name: fullName,
      branch,
      year_of_study: yearOfStudy,
      avatar_seed: avatarSeed,
      bio: bio ?? '',
      career_goal: careerGoal,
      leaderboard_opt_in: leaderboardOptIn,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );

  await syncLeaderboardSnapshot(user.uid);
  const updated = await ref.get();
  return NextResponse.json({ ok: true, profile: { id: user.uid, ...updated.data() } });
}
