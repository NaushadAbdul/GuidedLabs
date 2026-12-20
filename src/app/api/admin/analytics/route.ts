import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminPlatformMetrics } from '@/lib/admin/analytics';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { isConfiguredAdminEmail, requireAdminApi } from '@/lib/admin/auth';
import { getStudentIndividualAnalytics } from '@/lib/admin/student-analytics';
import { isCollegeEmail } from '@/lib/constants/academy';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';

const verifyStudentSchema = z.object({
  action: z.literal('verify_student'),
  uid: z.string().min(1),
  status: z.enum(['verified', 'needs_review', 'pending']),
  note: z.string().trim().max(300).optional().default(''),
});

const toggleBlockSchema = z.object({
  action: z.literal('toggle_block_student'),
  uid: z.string().min(1),
  disabled: z.boolean(),
  note: z.string().trim().max(300).optional().default(''),
});

const blockNonCollegeSchema = z.object({
  action: z.literal('block_non_college_accounts'),
});

const postSchema = z.discriminatedUnion('action', [
  verifyStudentSchema,
  toggleBlockSchema,
  blockNonCollegeSchema,
]);

function csvEscape(value: unknown): string {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const [metrics, individual] = await Promise.all([
    getAdminPlatformMetrics(),
    getStudentIndividualAnalytics(),
  ]);

  if (!metrics || !individual) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get('format') === 'csv') {
    if (searchParams.get('scope') === 'students') {
      const header =
        'FullName,Email,RollNumber,Branch,Year,Role,VerificationStatus,TotalXP,XPLast7d,XPPrev7d,XPTrend,CourseProgressPct,LessonsCompleted,ExercisesPassed,ExercisesAttempted,ExercisePassRatePct,AvgExamScorePct,CurrentStreak,Certificates,PerformanceTier,LastLogin\n';
      const rows = individual.students
        .map((s) =>
          [
            s.full_name,
            s.email,
            s.roll_number,
            s.branch,
            s.year_of_study,
            s.role,
            s.verification_status,
            s.totalXp,
            s.xpLast7d,
            s.xpPrev7d,
            s.xpTrend,
            s.overallCourseProgressPercent,
            s.totalLessonsCompleted,
            s.exercisesPassed,
            s.exercisesAttempted,
            s.exercisePassRate,
            s.avgExamScore ?? '',
            s.currentStreak,
            s.certificatesCount,
            s.performanceTier,
            s.lastSignInTime ?? '',
          ]
            .map(csvEscape)
            .join(',')
        )
        .join('\n');

      return new NextResponse(header + rows, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="amritasai-student-analysis.csv"',
        },
      });
    }

    const header = 'Date,ActiveUsers,Submissions,AICalls,Executions,XPAwarded\n';
    const rows = metrics.dailyActivity
      .map((r) => `${r.date},${r.activeUsers},${r.submissions},${r.aiCalls},${r.executions},${r.xpAwarded}`)
      .join('\n');
    return new NextResponse(header + rows, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="codequest-analytics.csv"',
      },
    });
  }

  return NextResponse.json({
    ...metrics,
    students: individual.students,
    blockedAccounts: individual.blockedAccounts,
  });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!db || !adminAuth) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid analytics action payload.' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  if (parsed.data.action === 'verify_student') {
    const { uid, status, note } = parsed.data;
    const authUser = await adminAuth.getUser(uid).catch(() => null);
    const email = authUser?.email ?? '';
    if (!isCollegeEmail(email)) {
      return NextResponse.json(
        { error: 'Only @amritasai.org.in accounts can be verified.' },
        { status: 400 }
      );
    }

    await db
      .collection('profiles')
      .doc(uid)
      .set(
        {
          verification_status: status,
          verified_at: status === 'verified' ? now : null,
          verified_by: status === 'verified' ? admin.email : null,
          verification_note: note,
          updated_at: now,
        },
        { merge: true }
      );

    await recordAdminAuditLog({
      actor: admin,
      action: 'student.verify_status',
      resourceType: 'user',
      resourceId: uid,
      summary: `Marked ${email} status as "${status}"${note ? ` (${note})` : ''}`,
      metadata: { status, note },
    });

    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === 'toggle_block_student') {
    const { uid, disabled, note } = parsed.data;
    if (uid === admin.uid && disabled) {
      return NextResponse.json(
        { error: 'You cannot block your own active admin account.' },
        { status: 400 }
      );
    }

    const authUser = await adminAuth.getUser(uid).catch(() => null);
    if (!authUser) {
      return NextResponse.json({ error: 'User not found in Firebase Auth.' }, { status: 404 });
    }

    await adminAuth.updateUser(uid, { disabled });
    await db
      .collection('profiles')
      .doc(uid)
      .set(
        {
          verification_status: disabled ? 'blocked' : 'pending',
          verification_note: note || (disabled ? 'Blocked by admin' : ''),
          updated_at: now,
        },
        { merge: true }
      );

    await recordAdminAuditLog({
      actor: admin,
      action: disabled ? 'student.block' : 'student.unblock',
      resourceType: 'user',
      resourceId: uid,
      summary: `${disabled ? 'Blocked' : 'Unblocked'} account ${authUser.email || uid}`,
      metadata: { disabled, note },
    });

    return NextResponse.json({ ok: true });
  }

  // Bulk block all non-@amritasai.org.in accounts (excluding env ADMIN_EMAILS)
  const authList = await adminAuth.listUsers(1000);
  let blockedCount = 0;
  for (const u of authList.users) {
    const email = u.email ?? '';
    if (email && !isCollegeEmail(email) && !isConfiguredAdminEmail(email) && !u.disabled) {
      await adminAuth.updateUser(u.uid, { disabled: true }).catch(() => {});
      await db
        .collection('profiles')
        .doc(u.uid)
        .set(
          {
            verification_status: 'blocked',
            verification_note: 'Auto-blocked: non-@amritasai.org.in email domain',
            updated_at: now,
          },
          { merge: true }
        )
        .catch(() => {});
      blockedCount += 1;
    }
  }

  await recordAdminAuditLog({
    actor: admin,
    action: 'security.block_non_college_emails',
    resourceType: 'auth',
    resourceId: 'domain-policy',
    summary: `Blocked ${blockedCount} non-@amritasai.org.in account(s)`,
    metadata: { blockedCount },
  });

  return NextResponse.json({ ok: true, blockedCount });
}
