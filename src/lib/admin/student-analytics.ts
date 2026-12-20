import { isConfiguredAdminEmail } from '@/lib/admin/auth';
import { calculateLevelFromXp, isCollegeEmail } from '@/lib/constants/academy';
import { getAllCoursesLive } from '@/lib/courses/repository';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';

export type XpTrendDirection = 'increasing' | 'decreasing' | 'steady' | 'inactive';
export type StudentVerificationStatus = 'verified' | 'pending' | 'needs_review' | 'blocked';
export type StudentPerformanceTier = 'excellent' | 'on_track' | 'needs_attention' | 'at_risk';

export interface StudentCoursePerformance {
  courseSlug: string;
  courseTitle: string;
  category: string;
  totalLessons: number;
  completedLessons: number;
  inProgressLessons: number;
  progressPercent: number;
  exercisesAttempted: number;
  exercisesPassed: number;
  exercisePassRate: number;
  moduleExamsTotal: number;
  moduleExamsPassed: number;
  avgModuleExamScore: number | null;
  grandExamScore: number | null;
  grandExamPassed: boolean;
  certificateCode: string | null;
  certificateIssuedAt: string | null;
  status: 'completed' | 'in_progress' | 'not_started';
}

export interface StudentXpPoint {
  date: string;
  label: string;
  dailyXp: number;
  cumulativeXp: number;
}

export interface StudentXpTransaction {
  id: string;
  amount: number;
  source_type: string;
  source_ref: string;
  created_at: string;
}

export interface StudentAssignmentSummary {
  id: string;
  title: string;
  language: string;
  status: string;
  score: number | null;
  submitted_at: string;
}

export interface IndividualStudentAnalysis {
  uid: string;
  full_name: string;
  email: string;
  roll_number: string;
  branch: string;
  year_of_study: number;
  role: string;
  emailVerified: boolean;
  disabled: boolean;
  hasLoggedIn: boolean;
  lastSignInTime: string | null;
  creationTime: string;
  onboarding_completed: boolean;
  verification_status: StudentVerificationStatus;
  verified_at: string | null;
  verified_by: string | null;
  verification_note: string;
  totalXp: number;
  level: number;
  levelTitle: string;
  xpLast7d: number;
  xpPrev7d: number;
  xpDelta7d: number;
  xpChangePercent: number | null;
  xpTrend: XpTrendDirection;
  xpTimeline14d: StudentXpPoint[];
  xpBySource: { source: string; amount: number }[];
  recentXpTransactions: StudentXpTransaction[];
  overallCourseProgressPercent: number;
  enrolledCoursesCount: number;
  completedCoursesCount: number;
  totalLessonsCompleted: number;
  totalPublishedLessons: number;
  exercisesAttempted: number;
  exercisesPassed: number;
  exercisePassRate: number;
  avgExamScore: number | null;
  examsPassedCount: number;
  assignmentsSubmitted: number;
  assignmentsReviewed: number;
  avgAssignmentScore: number | null;
  diagnosticScore: number | null;
  currentStreak: number;
  longestStreak: number;
  certificatesCount: number;
  performanceTier: StudentPerformanceTier;
  coursePerformance: StudentCoursePerformance[];
  recentAssignments: StudentAssignmentSummary[];
}

export interface BlockedDomainAccount {
  uid: string;
  email: string;
  full_name: string;
  role: string;
  disabled: boolean;
  lastSignInTime: string | null;
  creationTime: string;
}

function dateDayKey(iso?: string | null): string {
  if (!iso || typeof iso !== 'string') return '';
  return iso.slice(0, 10);
}

function lastNDays(n: number, nowMs = Date.now()): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(new Date(nowMs - i * 86_400_000).toISOString().slice(0, 10));
  }
  return days;
}

export function computeStudentXpAnalytics(
  xpEntries: { id: string; amount: number; source_type: string; source_ref: string; created_at: string }[],
  nowMs = Date.now()
) {
  const dayKeys = lastNDays(14, nowMs);
  const windowStartDay = dayKeys[0];
  const recent7StartDay = dayKeys[7];

  let totalXp = 0;
  let baseXpBeforeWindow = 0;
  let xpLast7d = 0;
  let xpPrev7d = 0;
  const dailyBucket = new Map<string, number>();
  for (const d of dayKeys) dailyBucket.set(d, 0);

  const sourceTotals = new Map<string, number>();

  for (const tx of xpEntries) {
    const amount = Number(tx.amount ?? 0);
    totalXp += amount;

    const src = tx.source_type || 'other';
    sourceTotals.set(src, (sourceTotals.get(src) ?? 0) + amount);

    const dk = dateDayKey(tx.created_at);
    if (!dk || dk < windowStartDay) {
      baseXpBeforeWindow += amount;
    } else {
      if (dailyBucket.has(dk)) {
        dailyBucket.set(dk, (dailyBucket.get(dk) ?? 0) + amount);
      }
      if (dk >= recent7StartDay) {
        xpLast7d += amount;
      } else {
        xpPrev7d += amount;
      }
    }
  }

  let runningCumulative = baseXpBeforeWindow;
  const xpTimeline14d: StudentXpPoint[] = dayKeys.map((d) => {
    const dailyXp = dailyBucket.get(d) ?? 0;
    runningCumulative += dailyXp;
    return {
      date: d,
      label: d.slice(5),
      dailyXp,
      cumulativeXp: runningCumulative,
    };
  });

  const xpDelta7d = xpLast7d - xpPrev7d;
  let xpTrend: XpTrendDirection = 'inactive';
  if (xpLast7d < 0 || xpDelta7d < 0) {
    xpTrend = 'decreasing';
  } else if (xpDelta7d > 0) {
    xpTrend = 'increasing';
  } else if (xpLast7d > 0) {
    xpTrend = 'steady';
  }

  const xpChangePercent =
    xpPrev7d === 0
      ? xpLast7d > 0
        ? 100
        : xpLast7d < 0
          ? -100
          : null
      : Math.round(((xpLast7d - xpPrev7d) / Math.abs(xpPrev7d)) * 100);

  const xpBySource = Array.from(sourceTotals.entries())
    .map(([source, amount]) => ({ source, amount }))
    .sort((a, b) => b.amount - a.amount);

  const recentXpTransactions = [...xpEntries]
    .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
    .slice(0, 15);

  return {
    totalXp,
    xpLast7d,
    xpPrev7d,
    xpDelta7d,
    xpChangePercent,
    xpTrend,
    xpTimeline14d,
    xpBySource,
    recentXpTransactions,
  };
}

export function computePerformanceTier(params: {
  overallCourseProgressPercent: number;
  exercisePassRate: number;
  exercisesAttempted: number;
  xpTrend: XpTrendDirection;
  totalXp: number;
}): StudentPerformanceTier {
  const { overallCourseProgressPercent, exercisePassRate, exercisesAttempted, xpTrend, totalXp } = params;

  if (
    overallCourseProgressPercent >= 60 &&
    (exercisesAttempted === 0 || exercisePassRate >= 70) &&
    xpTrend !== 'inactive'
  ) {
    return 'excellent';
  }
  if (
    totalXp > 0 &&
    (overallCourseProgressPercent >= 20 || xpTrend === 'increasing' || xpTrend === 'steady')
  ) {
    return 'on_track';
  }
  if (totalXp > 0 || exercisesAttempted > 0) {
    return 'needs_attention';
  }
  return 'at_risk';
}

export async function getStudentIndividualAnalytics(): Promise<{
  students: IndividualStudentAnalysis[];
  blockedAccounts: BlockedDomainAccount[];
} | null> {
  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!db) return null;

  const courses = await getAllCoursesLive();
  const publishedCourses = courses.filter((c) => c.status === 'published');

  const [
    authList,
    profilesSnap,
    lessonsGroupSnap,
    exerciseSubsSnap,
    assignmentSubsSnap,
    assignmentsSnap,
    xpSnap,
    streaksSnap,
    certsSnap,
    assessmentsSnap,
    examsGroupSnap,
  ] = await Promise.all([
    adminAuth ? adminAuth.listUsers(1000).catch(() => null) : Promise.resolve(null),
    db.collection('profiles').get().catch(() => null),
    db.collectionGroup('lessons').get().catch(() => null),
    db.collection('exercise_submissions').get().catch(() => null),
    db.collection('assignment_submissions').get().catch(() => null),
    db.collection('assignments').get().catch(() => null),
    db.collection('xp_transactions').get().catch(() => null),
    db.collection('learning_streaks').get().catch(() => null),
    db.collection('certificates').get().catch(() => null),
    db.collection('assessment_attempts').get().catch(() => null),
    db.collectionGroup('exams').get().catch(() => null),
  ]);

  const profileMap = new Map<string, Record<string, unknown>>();
  for (const d of profilesSnap?.docs ?? []) {
    profileMap.set(d.id, d.data() as Record<string, unknown>);
  }

  const authMap = new Map<string, NonNullable<typeof authList>['users'][number]>();
  for (const u of authList?.users ?? []) {
    authMap.set(u.uid, u);
  }

  const assignmentMetaMap = new Map<string, { title: string; language: string }>();
  for (const d of assignmentsSnap?.docs ?? []) {
    const data = d.data();
    assignmentMetaMap.set(d.id, {
      title: String(data.title ?? 'Assignment'),
      language: String(data.language ?? ''),
    });
  }

  // Group lesson progress by user -> course -> { completedSet, inProgressSet }
  const lessonsByUser = new Map<
    string,
    Map<string, { completed: Set<string>; inProgress: Set<string> }>
  >();
  for (const d of lessonsGroupSnap?.docs ?? []) {
    const data = d.data();
    const uid = String(data.user_id ?? '');
    const cSlug = String(data.course_slug ?? '');
    const lSlug = String(data.lesson_slug ?? d.id);
    if (!uid || !cSlug) continue;
    if (!lessonsByUser.has(uid)) lessonsByUser.set(uid, new Map());
    const userCourses = lessonsByUser.get(uid)!;
    if (!userCourses.has(cSlug)) {
      userCourses.set(cSlug, { completed: new Set(), inProgress: new Set() });
    }
    const bucket = userCourses.get(cSlug)!;
    if (data.status === 'completed') {
      bucket.completed.add(lSlug);
    } else if (data.status === 'in_progress') {
      bucket.inProgress.add(lSlug);
    }
  }

  // Group exercise submissions by user
  const exercisesByUser = new Map<
    string,
    { course_slug: string; passed: boolean }[]
  >();
  for (const d of exerciseSubsSnap?.docs ?? []) {
    const data = d.data();
    const uid = String(data.user_id ?? '');
    if (!uid) continue;
    if (!exercisesByUser.has(uid)) exercisesByUser.set(uid, []);
    exercisesByUser.get(uid)!.push({
      course_slug: String(data.course_slug ?? ''),
      passed: Boolean(data.passed),
    });
  }

  // Group module & course exams by user
  const moduleExamsByUser = new Map<
    string,
    Map<string, { passed: boolean; bestScore: number }[]>
  >();
  const courseExamsByUser = new Map<
    string,
    Map<string, { passed: boolean; bestScore: number }>
  >();
  for (const d of examsGroupSnap?.docs ?? []) {
    const rootCollection = d.ref.parent.parent?.parent?.id;
    const data = d.data();
    const uid = String(data.user_id ?? d.ref.parent.parent?.id ?? '');
    const cSlug = String(data.course_slug ?? '');
    if (!uid || !cSlug) continue;
    const passed = Boolean(data.passed);
    const bestScore = Number(data.best_score ?? data.score_percent ?? 0);

    if (rootCollection === 'module_exams') {
      if (!moduleExamsByUser.has(uid)) moduleExamsByUser.set(uid, new Map());
      const byCourse = moduleExamsByUser.get(uid)!;
      if (!byCourse.has(cSlug)) byCourse.set(cSlug, []);
      byCourse.get(cSlug)!.push({ passed, bestScore });
    } else if (rootCollection === 'course_exams') {
      if (!courseExamsByUser.has(uid)) courseExamsByUser.set(uid, new Map());
      courseExamsByUser.get(uid)!.set(cSlug, { passed, bestScore });
    }
  }

  // Group assignment submissions by user
  const assignmentsByUser = new Map<string, StudentAssignmentSummary[]>();
  for (const d of assignmentSubsSnap?.docs ?? []) {
    const data = d.data();
    const uid = String(data.user_id ?? '');
    if (!uid) continue;
    const assignId = String(data.assignment_id ?? '');
    const meta = assignmentMetaMap.get(assignId);
    if (!assignmentsByUser.has(uid)) assignmentsByUser.set(uid, []);
    assignmentsByUser.get(uid)!.push({
      id: d.id,
      title: meta?.title ?? 'Assignment',
      language: meta?.language ?? '',
      status: String(data.status ?? 'submitted'),
      score: typeof data.score === 'number' ? data.score : null,
      submitted_at: String(data.submitted_at ?? data.created_at ?? ''),
    });
  }

  // Group XP transactions by user
  const xpByUser = new Map<
    string,
    { id: string; amount: number; source_type: string; source_ref: string; created_at: string }[]
  >();
  for (const d of xpSnap?.docs ?? []) {
    const data = d.data();
    const uid = String(data.user_id ?? '');
    if (!uid) continue;
    if (!xpByUser.has(uid)) xpByUser.set(uid, []);
    xpByUser.get(uid)!.push({
      id: d.id,
      amount: Number(data.amount ?? 0),
      source_type: String(data.source_type ?? 'other'),
      source_ref: String(data.source_ref ?? ''),
      created_at: String(data.created_at ?? ''),
    });
  }

  // Group streaks by user
  const streakByUser = new Map<string, { current: number; longest: number }>();
  for (const d of streaksSnap?.docs ?? []) {
    const data = d.data();
    streakByUser.set(d.id, {
      current: Number(data.current_streak ?? 0),
      longest: Number(data.longest_streak ?? 0),
    });
  }

  // Group certificates by user
  const certsByUser = new Map<
    string,
    Map<string, { code: string; issued_at: string }>
  >();
  for (const d of certsSnap?.docs ?? []) {
    const data = d.data();
    const uid = String(data.user_id ?? '');
    const cSlug = String(data.course_slug ?? '');
    if (!uid || !cSlug) continue;
    if (!certsByUser.has(uid)) certsByUser.set(uid, new Map());
    certsByUser.get(uid)!.set(cSlug, {
      code: String(data.certificate_code ?? d.id),
      issued_at: String(data.issued_at ?? ''),
    });
  }

  // Latest diagnostic assessment score by user
  const diagnosticByUser = new Map<string, { score: number; created_at: string }>();
  for (const d of assessmentsSnap?.docs ?? []) {
    const data = d.data();
    const uid = String(data.user_id ?? '');
    if (!uid) continue;
    const score = Number(data.overall_score ?? 0);
    const createdAt = String(data.created_at ?? '');
    const prev = diagnosticByUser.get(uid);
    if (!prev || createdAt > prev.created_at) {
      diagnosticByUser.set(uid, { score, created_at: createdAt });
    }
  }

  const totalPublishedLessons = publishedCourses.reduce((sum, c) => sum + c.lessons.length, 0);
  const allUids = new Set<string>([...profileMap.keys(), ...authMap.keys()]);

  const students: IndividualStudentAnalysis[] = [];
  const blockedAccounts: BlockedDomainAccount[] = [];

  for (const uid of allUids) {
    const prof = profileMap.get(uid);
    const authUser = authMap.get(uid);
    const email = String(authUser?.email ?? prof?.email ?? '').trim();
    const role = String(prof?.role ?? authUser?.customClaims?.role ?? 'student');
    const fullName = String(prof?.full_name ?? authUser?.displayName ?? 'Unfinished Profile');
    const disabled = Boolean(authUser?.disabled);
    const lastSignInTime = authUser?.metadata.lastSignInTime ?? null;
    const creationTime = String(prof?.created_at ?? authUser?.metadata.creationTime ?? '');

    if (!isCollegeEmail(email)) {
      if (email && !isConfiguredAdminEmail(email)) {
        blockedAccounts.push({
          uid,
          email,
          full_name: fullName,
          role,
          disabled,
          lastSignInTime,
          creationTime,
        });
      }
      continue;
    }

    const xpStats = computeStudentXpAnalytics(xpByUser.get(uid) ?? []);
    const levelInfo = calculateLevelFromXp(xpStats.totalXp);

    const userLessons =
      lessonsByUser.get(uid) ??
      new Map<string, { completed: Set<string>; inProgress: Set<string> }>();
    const userExercises = exercisesByUser.get(uid) ?? [];
    const userModExams =
      moduleExamsByUser.get(uid) ?? new Map<string, { passed: boolean; bestScore: number }[]>();
    const userCourseExams =
      courseExamsByUser.get(uid) ?? new Map<string, { passed: boolean; bestScore: number }>();
    const userCerts = certsByUser.get(uid) ?? new Map<string, { code: string; issued_at: string }>();
    const userAssignments = (assignmentsByUser.get(uid) ?? []).sort((a, b) =>
      b.submitted_at.localeCompare(a.submitted_at)
    );

    const coursePerformance: StudentCoursePerformance[] = publishedCourses.map((course) => {
      const lessonBucket = userLessons.get(course.slug);
      const completedLessons = lessonBucket?.completed.size ?? 0;
      const inProgressLessons = lessonBucket?.inProgress.size ?? 0;
      const totalLessons = course.lessons.length;
      const progressPercent =
        totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;

      const cExercises = userExercises.filter((e) => e.course_slug === course.slug);
      const exAttempted = cExercises.length;
      const exPassed = cExercises.filter((e) => e.passed).length;
      const exPassRate = exAttempted > 0 ? Math.round((exPassed / exAttempted) * 100) : 0;

      const modAttempts = userModExams.get(course.slug) ?? [];
      const modPassed = modAttempts.filter((m) => m.passed).length;
      const avgModScore =
        modAttempts.length > 0
          ? Math.round(modAttempts.reduce((s, m) => s + m.bestScore, 0) / modAttempts.length)
          : null;

      const grand = userCourseExams.get(course.slug);
      const cert = userCerts.get(course.slug);

      let status: 'completed' | 'in_progress' | 'not_started' = 'not_started';
      if ((totalLessons > 0 && completedLessons >= totalLessons) || cert) {
        status = 'completed';
      } else if (completedLessons > 0 || inProgressLessons > 0 || exAttempted > 0 || modAttempts.length > 0) {
        status = 'in_progress';
      }

      return {
        courseSlug: course.slug,
        courseTitle: course.title,
        category: course.category,
        totalLessons,
        completedLessons,
        inProgressLessons,
        progressPercent,
        exercisesAttempted: exAttempted,
        exercisesPassed: exPassed,
        exercisePassRate: exPassRate,
        moduleExamsTotal: course.modules.length,
        moduleExamsPassed: modPassed,
        avgModuleExamScore: avgModScore,
        grandExamScore: grand ? grand.bestScore : null,
        grandExamPassed: Boolean(grand?.passed),
        certificateCode: cert?.code ?? null,
        certificateIssuedAt: cert?.issued_at ?? null,
        status,
      };
    });

    const totalLessonsCompleted = coursePerformance.reduce((s, c) => s + c.completedLessons, 0);
    const enrolledCoursesCount = coursePerformance.filter((c) => c.status !== 'not_started').length;
    const completedCoursesCount = coursePerformance.filter((c) => c.status === 'completed').length;
    const overallCourseProgressPercent =
      coursePerformance.length > 0
        ? Math.round(
            coursePerformance.reduce((s, c) => s + c.progressPercent, 0) / coursePerformance.length
          )
        : 0;

    const exercisesAttempted = userExercises.length;
    const exercisesPassed = userExercises.filter((e) => e.passed).length;
    const exercisePassRate =
      exercisesAttempted > 0 ? Math.round((exercisesPassed / exercisesAttempted) * 100) : 0;

    const allExamScores: number[] = [];
    let examsPassedCount = 0;
    for (const arr of userModExams.values()) {
      for (const m of arr) {
        allExamScores.push(m.bestScore);
        if (m.passed) examsPassedCount += 1;
      }
    }
    for (const g of userCourseExams.values()) {
      allExamScores.push(g.bestScore);
      if (g.passed) examsPassedCount += 1;
    }
    const avgExamScore =
      allExamScores.length > 0
        ? Math.round(allExamScores.reduce((s, v) => s + v, 0) / allExamScores.length)
        : null;

    const reviewedAssignments = userAssignments.filter(
      (a) => a.status === 'reviewed' && a.score !== null
    );
    const avgAssignmentScore =
      reviewedAssignments.length > 0
        ? Math.round(
            reviewedAssignments.reduce((s, a) => s + (a.score ?? 0), 0) / reviewedAssignments.length
          )
        : null;

    const streak = streakByUser.get(uid) ?? { current: 0, longest: 0 };
    const storedVerification = String(prof?.verification_status ?? '');
    let verificationStatus: StudentVerificationStatus = 'pending';
    if (disabled) {
      verificationStatus = 'blocked';
    } else if (
      storedVerification === 'verified' ||
      storedVerification === 'needs_review' ||
      storedVerification === 'pending'
    ) {
      verificationStatus = storedVerification;
    }

    const performanceTier = computePerformanceTier({
      overallCourseProgressPercent,
      exercisePassRate,
      exercisesAttempted,
      xpTrend: xpStats.xpTrend,
      totalXp: xpStats.totalXp,
    });

    students.push({
      uid,
      full_name: fullName,
      email,
      roll_number: String(prof?.roll_number ?? '—'),
      branch: String(prof?.branch ?? 'Unassigned'),
      year_of_study: Number(prof?.year_of_study ?? 1),
      role,
      emailVerified: Boolean(authUser?.emailVerified ?? prof?.email_verified),
      disabled,
      hasLoggedIn: Boolean(lastSignInTime),
      lastSignInTime,
      creationTime,
      onboarding_completed: Boolean(prof?.onboarding_completed),
      verification_status: verificationStatus,
      verified_at: prof?.verified_at ? String(prof.verified_at) : null,
      verified_by: prof?.verified_by ? String(prof.verified_by) : null,
      verification_note: String(prof?.verification_note ?? ''),
      totalXp: xpStats.totalXp,
      level: levelInfo.level,
      levelTitle: levelInfo.title,
      xpLast7d: xpStats.xpLast7d,
      xpPrev7d: xpStats.xpPrev7d,
      xpDelta7d: xpStats.xpDelta7d,
      xpChangePercent: xpStats.xpChangePercent,
      xpTrend: xpStats.xpTrend,
      xpTimeline14d: xpStats.xpTimeline14d,
      xpBySource: xpStats.xpBySource,
      recentXpTransactions: xpStats.recentXpTransactions,
      overallCourseProgressPercent,
      enrolledCoursesCount,
      completedCoursesCount,
      totalLessonsCompleted,
      totalPublishedLessons,
      exercisesAttempted,
      exercisesPassed,
      exercisePassRate,
      avgExamScore,
      examsPassedCount,
      assignmentsSubmitted: userAssignments.length,
      assignmentsReviewed: reviewedAssignments.length,
      avgAssignmentScore,
      diagnosticScore: diagnosticByUser.get(uid)?.score ?? null,
      currentStreak: streak.current,
      longestStreak: streak.longest,
      certificatesCount: userCerts.size,
      performanceTier,
      coursePerformance,
      recentAssignments: userAssignments.slice(0, 8),
    });
  }

  students.sort((a, b) => {
    if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
    return b.creationTime.localeCompare(a.creationTime);
  });

  blockedAccounts.sort((a, b) => Number(a.disabled) - Number(b.disabled));

  return { students, blockedAccounts };
}
