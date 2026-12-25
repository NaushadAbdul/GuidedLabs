import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  COLLEGE_BRANCHES,
  COLLEGE_CODE,
  COLLEGE_EMAIL_ERROR,
  isCollegeEmail,
} from '@/lib/constants/academy';
import { getPlatformGeneralSettings } from '@/lib/admin/settings';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { checkRateLimitAsync, rateLimitHeaders } from '@/lib/security/rate-limit';
import { getClientIp, verifySameOrigin } from '@/lib/security/request-guard';
import { rollNumberSchema } from '@/lib/validation/schemas';

const precheckSchema = z.object({
  mode: z.literal('check_roll'),
  rollNumber: rollNumberSchema,
});

const finalizeSchema = z.object({
  mode: z.literal('finalize').optional(),
  idToken: z.string().min(10),
  fullName: z.string().trim().min(2).max(100),
  rollNumber: rollNumberSchema,
  branch: z.enum(COLLEGE_BRANCHES),
  yearOfStudy: z.coerce.number().int().min(1).max(4),
});

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const rate = await checkRateLimitAsync({
    key: `auth-register:${getClientIp(request)}`,
    limit: 20,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many registration requests. Retry in ${rate.retryAfterSec}s.` },
      { status: 429, headers: rateLimitHeaders(rate, 20) }
    );
  }

  const adminAuth = getAdminAuth();
  const db = getAdminDb();

  if (!adminAuth || !db) {
    return NextResponse.json(
      {
        error:
          'Firebase Admin SDK is not configured. Set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS) in .env.local.',
      },
      { status: 503 }
    );
  }

  const generalSettings = await getPlatformGeneralSettings();
  if (!generalSettings.registration_open) {
    return NextResponse.json(
      { error: 'New student registration is currently paused by the administrator.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  // Step 1: Pre-signup roll number uniqueness check
  const checkParsed = precheckSchema.safeParse(body);
  if (checkParsed.success) {
    const rollKey = `${COLLEGE_CODE}_${checkParsed.data.rollNumber}`;
    const snap = await db.collection('roll_numbers').doc(rollKey).get();
    if (snap.exists) {
      return NextResponse.json(
        {
          available: false,
          error: `Roll number ${checkParsed.data.rollNumber} is already registered.`,
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ available: true });
  }

  // Step 2: Finalize profile atomically after Firebase Auth account creation
  const parsed = finalizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid registration details.' },
      { status: 400 }
    );
  }

  const { idToken, fullName, rollNumber, branch, yearOfStudy } = parsed.data;

  let uid: string;
  let emailVerified = false;
  let email = '';
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email ?? '';
    emailVerified = Boolean(decoded.email_verified);
  } catch {
    return NextResponse.json({ error: 'Invalid authentication token.' }, { status: 401 });
  }

  if (!isCollegeEmail(email)) {
    return NextResponse.json(
      { error: COLLEGE_EMAIL_ERROR, invalidDomain: true },
      { status: 403 }
    );
  }

  const rollKey = `${COLLEGE_CODE}_${rollNumber}`;
  const rollRef = db.collection('roll_numbers').doc(rollKey);
  const profileRef = db.collection('profiles').doc(uid);
  const streakRef = db.collection('learning_streaks').doc(uid);
  const now = new Date().toISOString();

  try {
    await db.runTransaction(async (tx) => {
      const existingRoll = await tx.get(rollRef);
      if (existingRoll.exists && existingRoll.data()?.uid !== uid) {
        throw new Error(`DUPLICATE_ROLL:${rollNumber}`);
      }

      tx.set(rollRef, {
        uid,
        college_code: COLLEGE_CODE,
        roll_number: rollNumber,
        created_at: now,
      });

      tx.set(profileRef, {
        uid,
        college_code: COLLEGE_CODE,
        full_name: fullName,
        roll_number: rollNumber,
        branch,
        year_of_study: yearOfStudy,
        role: 'student',
        avatar_seed: 'pixel-cadet',
        bio: '',
        experience_level: 'beginner',
        career_goal: 'software-development',
        learning_goals: [],
        leaderboard_opt_in: Boolean(generalSettings.default_leaderboard_opt_in),
        onboarding_completed: false,
        email_verified: emailVerified,
        created_at: now,
        updated_at: now,
      });

      tx.set(
        streakRef,
        {
          user_id: uid,
          current_streak: 0,
          longest_streak: 0,
          last_activity_date: null,
          updated_at: now,
        },
        { merge: true }
      );
    });

    return NextResponse.json({
      ok: true,
      message:
        'Account created! Please check your college email inbox and click the Firebase verification link before logging in.',
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('DUPLICATE_ROLL:')) {
      return NextResponse.json(
        { error: `Roll number ${rollNumber} is already registered.` },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Failed to create student profile.' }, { status: 500 });
  }
}
