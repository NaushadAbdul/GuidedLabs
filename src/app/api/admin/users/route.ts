import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { isConfiguredAdminEmail, requireAdminApi } from '@/lib/admin/auth';
import {
  COLLEGE_BRANCHES,
  COLLEGE_CODE,
  COLLEGE_EMAIL_ERROR,
  isCollegeEmail,
} from '@/lib/constants/academy';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';

const createUserSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .refine(isCollegeEmail, { message: COLLEGE_EMAIL_ERROR }),
  password: z.string().min(8).max(72),
  roll_number: z.string().trim().min(3).max(24).transform((s) => s.toUpperCase()),
  branch: z.enum(COLLEGE_BRANCHES),
  year_of_study: z.coerce.number().int().min(1).max(4),
  role: z.enum(['student', 'faculty', 'admin']).default('student'),
  email_verified: z.boolean().optional().default(true),
});

const patchUserSchema = z.object({
  uid: z.string().min(1),
  role: z.enum(['student', 'faculty', 'admin']).optional(),
  disabled: z.boolean().optional(),
  branch: z.enum(COLLEGE_BRANCHES).optional(),
  year_of_study: z.coerce.number().int().min(1).max(4).optional(),
  full_name: z.string().trim().min(2).max(100).optional(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!db || !adminAuth) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim().toLowerCase();
  const roleFilter = (searchParams.get('role') || 'all').trim();
  const branchFilter = (searchParams.get('branch') || 'all').trim();
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const pageSize = Math.min(50, Math.max(5, Number(searchParams.get('pageSize') || 15)));

  const [authList, profilesSnap, xpSnap, lessonProgressSnap] = await Promise.all([
    adminAuth.listUsers(1000),
    db.collection('profiles').get(),
    db.collection('xp_transactions').get(),
    db.collectionGroup('lessons').where('status', '==', 'completed').get().catch(() => null),
  ]);

  const profileMap = new Map<string, Record<string, unknown>>(
    profilesSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
  );
  const authMap = new Map(authList.users.map((u) => [u.uid, u]));

  const xpByUser = new Map<string, number>();
  for (const d of xpSnap.docs) {
    const uid = String(d.data().user_id ?? '');
    xpByUser.set(uid, (xpByUser.get(uid) ?? 0) + Number(d.data().amount ?? 0));
  }

  const lessonsByUser = new Map<string, number>();
  for (const d of lessonProgressSnap?.docs ?? []) {
    const uid = String(d.data().user_id ?? '');
    lessonsByUser.set(uid, (lessonsByUser.get(uid) ?? 0) + 1);
  }

  const allUids = new Set<string>([...profileMap.keys(), ...authMap.keys()]);
  let users = Array.from(allUids).map((uid) => {
    const prof = profileMap.get(uid);
    const authUser = authMap.get(uid);
    const email = authUser?.email ?? '';
    const role = String(prof?.role ?? authUser?.customClaims?.role ?? 'student');
    return {
      uid,
      email,
      domainAllowed: isCollegeEmail(email) || isConfiguredAdminEmail(email),
      emailVerified: Boolean(authUser?.emailVerified ?? prof?.email_verified),
      disabled: Boolean(authUser?.disabled),
      lastSignInTime: authUser?.metadata.lastSignInTime ?? null,
      creationTime: String(prof?.created_at ?? authUser?.metadata.creationTime ?? ''),
      full_name: String(prof?.full_name ?? authUser?.displayName ?? 'Unfinished Profile'),
      roll_number: String(prof?.roll_number ?? '—'),
      branch: String(prof?.branch ?? 'Unassigned'),
      year_of_study: Number(prof?.year_of_study ?? 1),
      role,
      hasProfile: Boolean(prof),
      total_xp: xpByUser.get(uid) ?? 0,
      completed_lessons: lessonsByUser.get(uid) ?? 0,
      onboarding_completed: Boolean(prof?.onboarding_completed),
    };
  });

  if (search) {
    users = users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.roll_number.toLowerCase().includes(search) ||
        u.branch.toLowerCase().includes(search)
    );
  }
  if (roleFilter !== 'all') {
    users = users.filter((u) => u.role === roleFilter);
  }
  if (branchFilter !== 'all') {
    users = users.filter((u) => u.branch === branchFilter);
  }

  users.sort((a, b) => b.creationTime.localeCompare(a.creationTime));

  const total = users.length;
  const start = (page - 1) * pageSize;
  const items = users.slice(start, start + pageSize);

  return NextResponse.json({
    users: items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const adminAuth = getAdminAuth()!;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid user payload.' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const rollKey = `${COLLEGE_CODE}_${data.roll_number}`;
  const existingRoll = await db.collection('roll_numbers').doc(rollKey).get();
  if (existingRoll.exists) {
    return NextResponse.json(
      { error: `Roll number ${data.roll_number} is already registered.` },
      { status: 409 }
    );
  }

  try {
    const userRecord = await adminAuth.createUser({
      email: data.email,
      password: data.password,
      displayName: data.full_name,
      emailVerified: data.email_verified,
    });

    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: data.role,
      admin: data.role === 'admin',
    });

    const now = new Date().toISOString();
    await db.runTransaction(async (tx) => {
      tx.set(db.collection('roll_numbers').doc(rollKey), {
        uid: userRecord.uid,
        college_code: COLLEGE_CODE,
        roll_number: data.roll_number,
        created_at: now,
      });
      tx.set(db.collection('profiles').doc(userRecord.uid), {
        uid: userRecord.uid,
        college_code: COLLEGE_CODE,
        full_name: data.full_name,
        roll_number: data.roll_number,
        branch: data.branch,
        year_of_study: data.year_of_study,
        role: data.role,
        avatar_seed: 'pixel-cadet',
        bio: '',
        experience_level: 'beginner',
        career_goal: 'software-development',
        learning_goals: [],
        leaderboard_opt_in: false,
        onboarding_completed: false,
        email_verified: data.email_verified,
        created_at: now,
        updated_at: now,
      });
      tx.set(db.collection('learning_streaks').doc(userRecord.uid), {
        user_id: userRecord.uid,
        current_streak: 0,
        longest_streak: 0,
        last_activity_date: null,
        updated_at: now,
      });
    });

    await recordAdminAuditLog({
      actor: admin,
      action: 'user.create',
      resourceType: 'user',
      resourceId: userRecord.uid,
      summary: `Created ${data.role} account for ${data.full_name} (${data.email})`,
      metadata: { role: data.role, roll_number: data.roll_number },
    });

    return NextResponse.json({ ok: true, uid: userRecord.uid });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create user.' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const adminAuth = getAdminAuth()!;

  const body = await request.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid update payload.' },
      { status: 400 }
    );
  }

  const { uid, role, disabled, branch, year_of_study, full_name } = parsed.data;
  if (uid === admin.uid && disabled === true) {
    return NextResponse.json({ error: 'You cannot disable your own active admin account.' }, { status: 400 });
  }
  if (uid === admin.uid && role && role !== admin.role && role === 'student') {
    return NextResponse.json({ error: 'You cannot demote your own active admin account.' }, { status: 400 });
  }

  try {
    if (typeof disabled === 'boolean' || full_name) {
      await adminAuth.updateUser(uid, {
        ...(typeof disabled === 'boolean' ? { disabled } : {}),
        ...(full_name ? { displayName: full_name } : {}),
      });
    }

    if (role) {
      await adminAuth.setCustomUserClaims(uid, {
        role,
        admin: role === 'admin',
      });
    }

    const profileUpdates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (role) profileUpdates.role = role;
    if (branch) profileUpdates.branch = branch;
    if (year_of_study) profileUpdates.year_of_study = year_of_study;
    if (full_name) profileUpdates.full_name = full_name;

    await db.collection('profiles').doc(uid).set(profileUpdates, { merge: true });

    await recordAdminAuditLog({
      actor: admin,
      action: 'user.update',
      resourceType: 'user',
      resourceId: uid,
      summary: `Updated user ${uid}${role ? ` role → ${role}` : ''}${typeof disabled === 'boolean' ? ` disabled → ${disabled}` : ''}`,
      metadata: { role, disabled, branch, year_of_study },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update user.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const adminAuth = getAdminAuth()!;
  const { searchParams } = new URL(request.url);
  const uid = searchParams.get('uid');

  if (!uid) {
    return NextResponse.json({ error: 'Missing uid parameter.' }, { status: 400 });
  }
  if (uid === admin.uid) {
    return NextResponse.json({ error: 'You cannot delete your own active admin account.' }, { status: 400 });
  }

  try {
    const profileSnap = await db.collection('profiles').doc(uid).get();
    const roll = profileSnap.data()?.roll_number as string | undefined;
    const fullName = String(profileSnap.data()?.full_name ?? uid);

    await adminAuth.deleteUser(uid).catch(() => {});
    await db.collection('profiles').doc(uid).delete().catch(() => {});
    await db.collection('leaderboard_public').doc(uid).delete().catch(() => {});
    if (roll) {
      await db.collection('roll_numbers').doc(`${COLLEGE_CODE}_${roll}`).delete().catch(() => {});
    }

    await recordAdminAuditLog({
      actor: admin,
      action: 'user.delete',
      resourceType: 'user',
      resourceId: uid,
      summary: `Deleted user ${fullName} (${uid})`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete user.' },
      { status: 500 }
    );
  }
}
