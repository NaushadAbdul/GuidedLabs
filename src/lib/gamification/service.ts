import { ACHIEVEMENTS_CATALOG } from '@/data/achievements';
import { getPlatformGeneralSettings } from '@/lib/admin/settings';
import { getCourseBySlugLive } from '@/lib/courses/repository';
import { getAdminDb } from '@/lib/firebase/admin';

function sanitizeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function awardXpIdempotent(params: {
  userId: string;
  amount: number;
  sourceType:
    | 'lesson'
    | 'exercise'
    | 'assessment'
    | 'module_exam'
    | 'course_exam'
    | 'daily_challenge'
    | 'project'
    | 'achievement'
    | 'streak';
  sourceRef: string;
  idempotencyKey: string;
}): Promise<{ awarded: boolean }> {
  const db = getAdminDb();
  if (!db || params.amount <= 0) return { awarded: false };

  const docRef = db.collection('xp_transactions').doc(sanitizeDocId(params.idempotencyKey));
  try {
    const awarded = await db.runTransaction(async (tx) => {
      const snap = await tx.get(docRef);
      if (snap.exists) return false;
      tx.set(docRef, {
        user_id: params.userId,
        amount: Math.min(params.amount, 1000),
        source_type: params.sourceType,
        source_ref: params.sourceRef,
        idempotency_key: params.idempotencyKey,
        created_at: new Date().toISOString(),
      });
      return true;
    });
    return { awarded };
  } catch (err) {
    console.error('XP award error:', err);
    return { awarded: false };
  }
}

export async function updateLearningStreak(userId: string): Promise<{
  currentStreak: number;
  longestStreak: number;
}> {
  const db = getAdminDb();
  if (!db) return { currentStreak: 0, longestStreak: 0 };

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const ref = db.collection('learning_streaks').doc(userId);

  return await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      tx.set(ref, {
        user_id: userId,
        current_streak: 1,
        longest_streak: 1,
        last_activity_date: today,
        updated_at: new Date().toISOString(),
      });
      return { currentStreak: 1, longestStreak: 1 };
    }

    const data = snap.data()!;
    if (data.last_activity_date === today) {
      return {
        currentStreak: data.current_streak ?? 0,
        longestStreak: data.longest_streak ?? 0,
      };
    }

    const nextStreak =
      data.last_activity_date === yesterday ? (data.current_streak ?? 0) + 1 : 1;
    const nextLongest = Math.max(data.longest_streak ?? 0, nextStreak);

    tx.update(ref, {
      current_streak: nextStreak,
      longest_streak: nextLongest,
      last_activity_date: today,
      updated_at: new Date().toISOString(),
    });

    return { currentStreak: nextStreak, longestStreak: nextLongest };
  });
}

export async function syncLeaderboardSnapshot(userId: string) {
  const db = getAdminDb();
  if (!db) return;

  const profileSnap = await db.collection('profiles').doc(userId).get();
  if (!profileSnap.exists) return;
  const profile = profileSnap.data()!;

  const lbRef = db.collection('leaderboard_public').doc(userId);
  if (!profile.leaderboard_opt_in) {
    await lbRef.delete().catch(() => {});
    return;
  }

  const [xpSnap, streakSnap] = await Promise.all([
    db.collection('xp_transactions').where('user_id', '==', userId).get(),
    db.collection('learning_streaks').doc(userId).get(),
  ]);

  const totalXp = xpSnap.docs.reduce((sum, d) => sum + (d.data().amount ?? 0), 0);
  const parts = String(profile.full_name || 'Student').trim().split(/\s+/);
  const displayAlias =
    parts.length > 1 ? `${parts[0]} ${parts[1][0].toUpperCase()}.` : parts[0];

  await lbRef.set({
    display_alias: displayAlias,
    branch: profile.branch,
    year_of_study: profile.year_of_study,
    total_xp: totalXp,
    current_streak: streakSnap.exists ? streakSnap.data()?.current_streak ?? 0 : 0,
    updated_at: new Date().toISOString(),
  });
}

export async function syncStudentAchievementsAndCertificates(params: {
  userId: string;
  studentName: string;
  courseSlugJustCompleted?: string;
}): Promise<{ unlockedSlugs: string[]; issuedCertificateCode: string | null }> {
  const db = getAdminDb();
  if (!db) return { unlockedSlugs: [], issuedCertificateCode: null };

  const [
    lessonsSnap,
    assessmentsSnap,
    projectsSnap,
    dailySnap,
    streakSnap,
    earnedBadgesSnap,
  ] = await Promise.all([
    db
      .collection('lesson_progress')
      .doc(params.userId)
      .collection('lessons')
      .where('status', '==', 'completed')
      .get(),
    db.collection('assessment_attempts').where('user_id', '==', params.userId).get(),
    db
      .collection('student_projects')
      .doc(params.userId)
      .collection('projects')
      .where('status', '==', 'completed')
      .get(),
    db
      .collection('xp_transactions')
      .where('user_id', '==', params.userId)
      .where('source_type', '==', 'daily_challenge')
      .get(),
    db.collection('learning_streaks').doc(params.userId).get(),
    db.collection('student_achievements').doc(params.userId).collection('badges').get(),
  ]);

  let issuedCertificateCode: string | null = null;

  if (params.courseSlugJustCompleted) {
    const [course, generalSettings] = await Promise.all([
      getCourseBySlugLive(params.courseSlugJustCompleted),
      getPlatformGeneralSettings(),
    ]);
    if (
      generalSettings.auto_issue_certificates &&
      course &&
      course.status === 'published' &&
      course.lessons.length > 0
    ) {
      const doneInCourse = lessonsSnap.docs.filter(
        (d) => d.data().course_slug === course.slug
      ).length;

      if (doneInCourse >= course.lessons.length) {
        const existingCertSnap = await db
          .collection('certificates')
          .where('user_id', '==', params.userId)
          .where('course_slug', '==', course.slug)
          .limit(1)
          .get();

        if (existingCertSnap.empty) {
          const year = new Date().getFullYear();
          const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
          const code = `ASC-${year}-${rand}`;
          await db.collection('certificates').doc(code).set({
            certificate_code: code,
            user_id: params.userId,
            student_name: params.studentName,
            course_slug: course.slug,
            course_title: course.title,
            issued_at: new Date().toISOString(),
          });
          issuedCertificateCode = code;
          await awardXpIdempotent({
            userId: params.userId,
            amount: course.xp_reward,
            sourceType: 'lesson',
            sourceRef: `course-complete:${course.slug}`,
            idempotencyKey: `course-bonus:${params.userId}:${course.slug}`,
          });
        }
      }
    }
  }

  const certsSnap = await db
    .collection('certificates')
    .where('user_id', '==', params.userId)
    .get();

  const owned = new Set(earnedBadgesSnap.docs.map((d) => d.id));
  const streakData = streakSnap.exists ? streakSnap.data()! : {};
  const bestStreak = Math.max(streakData.current_streak ?? 0, streakData.longest_streak ?? 0);

  const criteriaChecks: Record<string, boolean> = {
    'first-diagnostic': assessmentsSnap.size >= 1,
    'first-lesson': lessonsSnap.size >= 1,
    'five-lessons': lessonsSnap.size >= 5,
    'streak-3': bestStreak >= 3,
    'streak-7': bestStreak >= 7,
    'course-graduate': certsSnap.size >= 1,
    'project-shipper': projectsSnap.size >= 1,
    'daily-solver': dailySnap.size >= 1,
  };

  const unlockedSlugs: string[] = [];
  for (const badge of ACHIEVEMENTS_CATALOG) {
    if (!owned.has(badge.slug) && criteriaChecks[badge.slug]) {
      await db
        .collection('student_achievements')
        .doc(params.userId)
        .collection('badges')
        .doc(badge.slug)
        .set({
          user_id: params.userId,
          achievement_slug: badge.slug,
          earned_at: new Date().toISOString(),
        });
      unlockedSlugs.push(badge.slug);
      await awardXpIdempotent({
        userId: params.userId,
        amount: badge.xp_bonus,
        sourceType: 'achievement',
        sourceRef: badge.slug,
        idempotencyKey: `badge:${params.userId}:${badge.slug}`,
      });
    }
  }

  await syncLeaderboardSnapshot(params.userId);
  return { unlockedSlugs, issuedCertificateCode };
}
