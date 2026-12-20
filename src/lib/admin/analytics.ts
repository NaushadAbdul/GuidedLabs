import { getAllCoursesLive } from '@/lib/courses/repository';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';

function dateDayKey(iso?: string | null): string {
  if (!iso || typeof iso !== 'string') return '';
  return iso.slice(0, 10);
}

function dateMonthKey(iso?: string | null): string {
  if (!iso || typeof iso !== 'string') return '';
  return iso.slice(0, 7);
}

function lastNDays(n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10));
  }
  return days;
}

function lastNMonths(n: number): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  return months;
}

export async function getAdminPlatformMetrics() {
  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  const courses = await getAllCoursesLive();

  if (!db) {
    return null;
  }

  const [
    profilesSnap,
    lessonProgressGroupSnap,
    exerciseSubsSnap,
    assignmentSubsSnap,
    assignmentsSnap,
    assessmentsSnap,
    aiLogsSnap,
    execLogsSnap,
    xpSnap,
    streaksSnap,
    certsSnap,
    announcementsSnap,
    auditSnap,
    savedCodeSnap,
    authUsersPage,
  ] = await Promise.all([
    db.collection('profiles').get().catch(() => null),
    db.collectionGroup('lessons').get().catch(() => null),
    db.collection('exercise_submissions').get().catch(() => null),
    db.collection('assignment_submissions').get().catch(() => null),
    db.collection('assignments').get().catch(() => null),
    db.collection('assessment_attempts').get().catch(() => null),
    db.collection('ai_usage_logs').get().catch(() => null),
    db.collection('code_execution_logs').get().catch(() => null),
    db.collection('xp_transactions').get().catch(() => null),
    db.collection('learning_streaks').get().catch(() => null),
    db.collection('certificates').get().catch(() => null),
    db.collection('announcements').get().catch(() => null),
    db.collection('admin_audit_logs').orderBy('created_at', 'desc').limit(15).get().catch(() => null),
    db.collection('saved_code').get().catch(() => null),
    adminAuth ? adminAuth.listUsers(1000).catch(() => null) : Promise.resolve(null),
  ]);

  const profiles = profilesSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const profileMap = new Map<string, Record<string, unknown>>(
    profiles.map((p) => [p.id, p as Record<string, unknown>])
  );

  const students = profiles.filter((p: Record<string, unknown>) => (p.role ?? 'student') === 'student');
  const faculty = profiles.filter((p: Record<string, unknown>) => p.role === 'faculty');
  const admins = profiles.filter((p: Record<string, unknown>) => p.role === 'admin');

  const publishedCourses = courses.filter((c) => c.status === 'published');
  const totalLessons = courses.reduce((acc, c) => acc + c.lessons.length, 0);
  const publishedLessons = publishedCourses.reduce((acc, c) => acc + c.lessons.length, 0);

  const lessonRows = lessonProgressGroupSnap?.docs.map((d) => d.data()) ?? [];
  const exerciseSubs = exerciseSubsSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const assignmentSubs = assignmentSubsSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const aiLogs = aiLogsSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const execLogs = execLogsSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const xpRows = xpSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const assessments = assessmentsSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const certs = certsSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];
  const streaks = streaksSnap?.docs.map((d) => ({ id: d.id, ...d.data() })) ?? [];

  // Active students in last 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const activeUidSet = new Set<string>();
  for (const row of lessonRows) {
    if (String(row.updated_at ?? '') >= sevenDaysAgo && row.user_id) {
      activeUidSet.add(String(row.user_id));
    }
  }
  for (const row of exerciseSubs as Record<string, unknown>[]) {
    if (String(row.created_at ?? '') >= sevenDaysAgo && row.user_id) {
      activeUidSet.add(String(row.user_id));
    }
  }
  for (const row of aiLogs as Record<string, unknown>[]) {
    if (String(row.created_at ?? '') >= sevenDaysAgo && row.user_id) {
      activeUidSet.add(String(row.user_id));
    }
  }
  for (const row of xpRows as Record<string, unknown>[]) {
    if (String(row.created_at ?? '') >= sevenDaysAgo && row.user_id) {
      activeUidSet.add(String(row.user_id));
    }
  }

  // Course completion rates
  const completedByCourseUser = new Map<string, Set<string>>();
  const startedByCourseUser = new Map<string, Set<string>>();
  for (const row of lessonRows) {
    const cSlug = String(row.course_slug ?? '');
    const uId = String(row.user_id ?? '');
    const lSlug = String(row.lesson_slug ?? '');
    if (!cSlug || !uId) continue;
    if (!startedByCourseUser.has(cSlug)) startedByCourseUser.set(cSlug, new Set());
    startedByCourseUser.get(cSlug)!.add(uId);
    if (row.status === 'completed' && lSlug) {
      const key = `${cSlug}::${uId}`;
      if (!completedByCourseUser.has(key)) completedByCourseUser.set(key, new Set());
      completedByCourseUser.get(key)!.add(lSlug);
    }
  }

  const courseCompletionRates = publishedCourses.map((course) => {
    const enrolledUsers = startedByCourseUser.get(course.slug) ?? new Set<string>();
    let completedUsers = 0;
    let totalPctSum = 0;
    for (const uid of enrolledUsers) {
      const done = completedByCourseUser.get(`${course.slug}::${uid}`)?.size ?? 0;
      const pct = course.lessons.length > 0 ? Math.min(100, (done / course.lessons.length) * 100) : 0;
      totalPctSum += pct;
      if (course.lessons.length > 0 && done >= course.lessons.length) {
        completedUsers += 1;
      }
    }
    const enrolledCount = enrolledUsers.size;
    return {
      slug: course.slug,
      title: course.title,
      totalLessons: course.lessons.length,
      enrolledStudents: enrolledCount,
      completedStudents: completedUsers,
      completionRate: enrolledCount > 0 ? Math.round((completedUsers / enrolledCount) * 100) : 0,
      avgProgressPercent: enrolledCount > 0 ? Math.round(totalPctSum / enrolledCount) : 0,
    };
  });

  // Daily activity (14 days)
  const dayKeys = lastNDays(14);
  const dailyMap = new Map<
    string,
    { date: string; activeUsers: Set<string>; submissions: number; aiCalls: number; executions: number; xpAwarded: number }
  >();
  for (const d of dayKeys) {
    dailyMap.set(d, {
      date: d,
      activeUsers: new Set(),
      submissions: 0,
      aiCalls: 0,
      executions: 0,
      xpAwarded: 0,
    });
  }

  for (const row of exerciseSubs as Record<string, unknown>[]) {
    const dk = dateDayKey(String(row.created_at ?? ''));
    const entry = dailyMap.get(dk);
    if (entry) {
      entry.submissions += 1;
      if (row.user_id) entry.activeUsers.add(String(row.user_id));
    }
  }
  for (const row of assignmentSubs as Record<string, unknown>[]) {
    const dk = dateDayKey(String(row.submitted_at ?? ''));
    const entry = dailyMap.get(dk);
    if (entry) {
      entry.submissions += 1;
      if (row.user_id) entry.activeUsers.add(String(row.user_id));
    }
  }
  for (const row of aiLogs as Record<string, unknown>[]) {
    const dk = dateDayKey(String(row.created_at ?? ''));
    const entry = dailyMap.get(dk);
    if (entry) {
      entry.aiCalls += 1;
      if (row.user_id) entry.activeUsers.add(String(row.user_id));
    }
  }
  for (const row of execLogs as Record<string, unknown>[]) {
    const dk = dateDayKey(String(row.created_at ?? ''));
    const entry = dailyMap.get(dk);
    if (entry) {
      entry.executions += 1;
      if (row.user_id && row.user_id !== 'guest') entry.activeUsers.add(String(row.user_id));
    }
  }
  for (const row of xpRows as Record<string, unknown>[]) {
    const dk = dateDayKey(String(row.created_at ?? ''));
    const entry = dailyMap.get(dk);
    if (entry) {
      entry.xpAwarded += Number(row.amount ?? 0);
      if (row.user_id) entry.activeUsers.add(String(row.user_id));
    }
  }

  const dailyActivity = dayKeys.map((d) => {
    const e = dailyMap.get(d)!;
    return {
      date: d,
      label: d.slice(5),
      activeUsers: e.activeUsers.size,
      submissions: e.submissions,
      aiCalls: e.aiCalls,
      executions: e.executions,
      xpAwarded: e.xpAwarded,
    };
  });

  // Monthly activity (6 months)
  const monthKeys = lastNMonths(6);
  const monthlyMap = new Map<
    string,
    { month: string; registrations: number; activeUsers: Set<string>; submissions: number; aiCalls: number }
  >();
  for (const m of monthKeys) {
    monthlyMap.set(m, { month: m, registrations: 0, activeUsers: new Set(), submissions: 0, aiCalls: 0 });
  }
  for (const p of profiles as Record<string, unknown>[]) {
    const mk = dateMonthKey(String(p.created_at ?? ''));
    const entry = monthlyMap.get(mk);
    if (entry) entry.registrations += 1;
  }
  for (const row of exerciseSubs as Record<string, unknown>[]) {
    const mk = dateMonthKey(String(row.created_at ?? ''));
    const entry = monthlyMap.get(mk);
    if (entry) {
      entry.submissions += 1;
      if (row.user_id) entry.activeUsers.add(String(row.user_id));
    }
  }
  for (const row of aiLogs as Record<string, unknown>[]) {
    const mk = dateMonthKey(String(row.created_at ?? ''));
    const entry = monthlyMap.get(mk);
    if (entry) {
      entry.aiCalls += 1;
      if (row.user_id) entry.activeUsers.add(String(row.user_id));
    }
  }
  const monthlyActivity = monthKeys.map((m) => {
    const e = monthlyMap.get(m)!;
    return {
      month: m,
      registrations: e.registrations,
      activeUsers: e.activeUsers.size,
      submissions: e.submissions,
      aiCalls: e.aiCalls,
    };
  });

  // Branch & year breakdown
  const branchCounts = new Map<string, number>();
  const yearCounts = new Map<number, number>();
  for (const s of students as Record<string, unknown>[]) {
    const br = String(s.branch || 'Other');
    branchCounts.set(br, (branchCounts.get(br) ?? 0) + 1);
    const yr = Number(s.year_of_study || 1);
    yearCounts.set(yr, (yearCounts.get(yr) ?? 0) + 1);
  }

  // Exercise pass rate
  const passedExercises = (exerciseSubs as Record<string, unknown>[]).filter((s) => Boolean(s.passed)).length;
  const exercisePassRate =
    exerciseSubs.length > 0 ? Math.round((passedExercises / exerciseSubs.length) * 100) : 0;

  // Overall average course completion rate
  const avgCourseCompletionRate =
    courseCompletionRates.length > 0
      ? Math.round(
          courseCompletionRates.reduce((sum, c) => sum + c.avgProgressPercent, 0) /
            courseCompletionRates.length
        )
      : 0;

  // Recent Activity Feed (real combined events)
  const recentActivity: {
    id: string;
    type: 'registration' | 'submission' | 'assignment' | 'ai' | 'certificate' | 'audit';
    title: string;
    subtitle: string;
    timestamp: string;
  }[] = [];

  for (const p of [...(profiles as Record<string, unknown>[])]
    .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
    .slice(0, 6)) {
    recentActivity.push({
      id: `reg-${p.id}`,
      type: 'registration',
      title: `${String(p.full_name || 'Student')} joined`,
      subtitle: `${String(p.roll_number || '')} • ${String(p.branch || '')}`,
      timestamp: String(p.created_at ?? ''),
    });
  }

  for (const s of [...(exerciseSubs as Record<string, unknown>[])]
    .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
    .slice(0, 6)) {
    const prof = profileMap.get(String(s.user_id ?? ''));
    recentActivity.push({
      id: `sub-${s.id}`,
      type: 'submission',
      title: `${String(prof?.full_name || 'Student')} ${s.passed ? 'passed' : 'attempted'} ${String(s.lesson_slug ?? '')}`,
      subtitle: `${String(s.course_slug ?? '')} • ${String(s.language ?? '')}`,
      timestamp: String(s.created_at ?? ''),
    });
  }

  for (const c of [...(certs as Record<string, unknown>[])]
    .sort((a, b) => String(b.issued_at ?? '').localeCompare(String(a.issued_at ?? '')))
    .slice(0, 4)) {
    recentActivity.push({
      id: `cert-${c.id}`,
      type: 'certificate',
      title: `Certificate issued to ${String(c.student_name ?? 'Student')}`,
      subtitle: `${String(c.course_title ?? '')} (${String(c.certificate_code ?? '')})`,
      timestamp: String(c.issued_at ?? ''),
    });
  }

  for (const a of auditSnap?.docs ?? []) {
    const d = a.data();
    recentActivity.push({
      id: `audit-${a.id}`,
      type: 'audit',
      title: String(d.summary || d.action || 'Admin action'),
      subtitle: `By ${String(d.actor_name || d.actor_email || 'Admin')}`,
      timestamp: String(d.created_at ?? ''),
    });
  }

  recentActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  // Total XP across platform
  const totalXpAwarded = (xpRows as Record<string, unknown>[]).reduce(
    (sum, r) => sum + Number(r.amount ?? 0),
    0
  );

  // Average assessment score
  const avgAssessmentScore =
    assessments.length > 0
      ? Math.round(
          (assessments as Record<string, unknown>[]).reduce(
            (sum, a) => sum + Number(a.overall_score ?? 0),
            0
          ) / assessments.length
        )
      : 0;

  return {
    kpis: {
      totalRegisteredUsers: Math.max(profiles.length, authUsersPage?.users.length ?? 0),
      totalStudents: students.length,
      activeStudents7d: activeUidSet.size,
      facultyMembers: faculty.length,
      adminUsers: admins.length,
      publishedCourses: publishedCourses.length,
      totalCourses: courses.length,
      totalLessons,
      publishedLessons,
      exerciseSubmissions: exerciseSubs.length,
      assignmentSubmissions: assignmentSubs.length,
      totalSubmissions: exerciseSubs.length + assignmentSubs.length,
      exercisePassRate,
      avgCourseCompletionRate,
      aiMentorCalls: aiLogs.length,
      codingLabExecutions: execLogs.length + exerciseSubs.length,
      savedSnippetsCount: savedCodeSnap?.size ?? 0,
      certificatesIssued: certs.length,
      assessmentsCompleted: assessments.length,
      avgAssessmentScore,
      totalXpAwarded,
      announcementsCount: announcementsSnap?.size ?? 0,
      assignmentsCount: assignmentsSnap?.size ?? 0,
      activeStreaksCount: (streaks as Record<string, unknown>[]).filter(
        (s) => Number(s.current_streak ?? 0) > 0
      ).length,
    },
    courseCompletionRates,
    dailyActivity,
    monthlyActivity,
    branchBreakdown: Array.from(branchCounts.entries()).map(([branch, count]) => ({ branch, count })),
    yearBreakdown: [1, 2, 3, 4].map((year) => ({ year, count: yearCounts.get(year) ?? 0 })),
    recentActivity: recentActivity.slice(0, 14),
  };
}
