import { ALL_COURSES, getPublishedCourses } from '@/data/courses';
import { calculateLevelFromXp } from '@/lib/constants/academy';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import type { StudentProfile } from '@/types/database';

export interface StudentDashboardData {
  profile: StudentProfile | null;
  totalXp: number;
  levelInfo: ReturnType<typeof calculateLevelFromXp>;
  currentStreak: number;
  longestStreak: number;
  completedLessonsCount: number;
  totalPublishedLessons: number;
  overallProgressPercent: number;
  estimatedMinutesLearned: number;
  coursesInProgress: {
    slug: string;
    title: string;
    completedLessons: number;
    totalLessons: number;
    nextLessonSlug: string;
    nextLessonTitle: string;
  }[];
  recommendedNextLesson: {
    courseSlug: string;
    courseTitle: string;
    lessonSlug: string;
    lessonTitle: string;
    reason: string;
  } | null;
  skills: { topic: string; proficiency_score: number }[];
  recentAchievements: { achievement_slug: string; earned_at: string }[];
  projectsInProgress: { project_slug: string; status: string }[];
  roadmapItems: {
    course_slug: string;
    title: string;
    level: string;
    status: string;
    recommendation_reason: string;
    sort_order: number;
  }[];
  hasCompletedAssessment: boolean;
  latestAssessmentId: string | null;
  certificates: {
    certificate_code: string;
    course_slug: string;
    course_title: string;
    issued_at: string;
  }[];
}

export async function loadStudentDashboardData(): Promise<StudentDashboardData | null> {
  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (!user || !db) return null;

  const [
    profileSnap,
    xpSnap,
    streakSnap,
    progressSnap,
    skillsSnap,
    badgesSnap,
    projectsSnap,
    roadmapSnap,
    attemptsSnap,
    certsSnap,
  ] = await Promise.all([
    db.collection('profiles').doc(user.uid).get(),
    db.collection('xp_transactions').where('user_id', '==', user.uid).get(),
    db.collection('learning_streaks').doc(user.uid).get(),
    db.collection('lesson_progress').doc(user.uid).collection('lessons').get(),
    db.collection('student_skills').doc(user.uid).get(),
    db
      .collection('student_achievements')
      .doc(user.uid)
      .collection('badges')
      .orderBy('earned_at', 'desc')
      .limit(6)
      .get(),
    db.collection('student_projects').doc(user.uid).collection('projects').get(),
    db.collection('learning_roadmaps').doc(user.uid).get(),
    db
      .collection('assessment_attempts')
      .where('user_id', '==', user.uid)
      .orderBy('created_at', 'desc')
      .limit(1)
      .get(),
    db.collection('certificates').where('user_id', '==', user.uid).get(),
  ]);

  const profile = profileSnap.exists
    ? ({ id: user.uid, ...profileSnap.data() } as StudentProfile)
    : null;

  const totalXp = xpSnap.docs.reduce((sum, d) => sum + (d.data().amount ?? 0), 0);
  const levelInfo = calculateLevelFromXp(totalXp);

  const streak = streakSnap.exists ? streakSnap.data()! : {};
  const progressRows = progressSnap.docs.map((d) => d.data());

  const publishedCourses = getPublishedCourses();
  const totalPublishedLessons = publishedCourses.reduce((acc, c) => acc + c.lessons.length, 0);

  const completedMap = new Set(
    progressRows
      .filter((r) => r.status === 'completed')
      .map((r) => `${r.course_slug}:${r.lesson_slug}`)
  );
  const startedCourseSlugs = new Set(progressRows.map((r) => r.course_slug as string));

  const coursesInProgress: StudentDashboardData['coursesInProgress'] = [];
  for (const course of publishedCourses) {
    const completedInCourse = course.lessons.filter((l) =>
      completedMap.has(`${course.slug}:${l.slug}`)
    ).length;

    if (
      (startedCourseSlugs.has(course.slug) || completedInCourse > 0) &&
      completedInCourse < course.lessons.length
    ) {
      const nextLesson =
        course.lessons.find((l) => !completedMap.has(`${course.slug}:${l.slug}`)) ??
        course.lessons[0];
      coursesInProgress.push({
        slug: course.slug,
        title: course.title,
        completedLessons: completedInCourse,
        totalLessons: course.lessons.length,
        nextLessonSlug: nextLesson.slug,
        nextLessonTitle: nextLesson.title,
      });
    }
  }

  const roadmapItems: StudentDashboardData['roadmapItems'] = roadmapSnap.exists
    ? (roadmapSnap.data()?.items ?? [])
    : [];

  let recommendedNextLesson: StudentDashboardData['recommendedNextLesson'] = null;
  if (coursesInProgress.length > 0) {
    const active = coursesInProgress[0];
    recommendedNextLesson = {
      courseSlug: active.slug,
      courseTitle: active.title,
      lessonSlug: active.nextLessonSlug,
      lessonTitle: active.nextLessonTitle,
      reason: 'Continue your active course in progress',
    };
  } else if (roadmapItems.length > 0) {
    const nextNode = roadmapItems.find((r) => {
      const course = ALL_COURSES.find((c) => c.slug === r.course_slug);
      return course?.status === 'published' && r.status !== 'completed';
    });
    if (nextNode) {
      const course = publishedCourses.find((c) => c.slug === nextNode.course_slug);
      if (course && course.lessons.length > 0) {
        const nextLesson =
          course.lessons.find((l) => !completedMap.has(`${course.slug}:${l.slug}`)) ??
          course.lessons[0];
        recommendedNextLesson = {
          courseSlug: course.slug,
          courseTitle: course.title,
          lessonSlug: nextLesson.slug,
          lessonTitle: nextLesson.title,
          reason: nextNode.recommendation_reason,
        };
      }
    }
  }

  if (!recommendedNextLesson && publishedCourses[0]?.lessons[0]) {
    const firstCourse = publishedCourses[0];
    recommendedNextLesson = {
      courseSlug: firstCourse.slug,
      courseTitle: firstCourse.title,
      lessonSlug: firstCourse.lessons[0].slug,
      lessonTitle: firstCourse.lessons[0].title,
      reason: 'Recommended starter lesson',
    };
  }

  const completedLessonsCount = completedMap.size;
  const overallProgressPercent =
    totalPublishedLessons > 0
      ? Math.round((completedLessonsCount / totalPublishedLessons) * 100)
      : 0;

  const recordedSeconds = progressRows.reduce(
    (sum, r) => sum + (r.time_spent_seconds ?? 0),
    0
  );
  const completedLessonMinutesFallback = publishedCourses
    .flatMap((c) => c.lessons.map((l) => ({ key: `${c.slug}:${l.slug}`, mins: l.estimated_minutes })))
    .filter((item) => completedMap.has(item.key))
    .reduce((sum, item) => sum + item.mins, 0);

  const estimatedMinutesLearned = Math.max(
    Math.round(recordedSeconds / 60),
    completedLessonMinutesFallback
  );

  const skillsObj = skillsSnap.exists ? (skillsSnap.data()?.topics ?? []) : [];

  return {
    profile,
    totalXp,
    levelInfo,
    currentStreak: streak.current_streak ?? 0,
    longestStreak: streak.longest_streak ?? 0,
    completedLessonsCount,
    totalPublishedLessons,
    overallProgressPercent,
    estimatedMinutesLearned,
    coursesInProgress,
    recommendedNextLesson,
    skills: skillsObj,
    recentAchievements: badgesSnap.docs.map((d) => ({
      achievement_slug: d.data().achievement_slug,
      earned_at: d.data().earned_at,
    })),
    projectsInProgress: projectsSnap.docs
      .map((d) => ({
        project_slug: d.data().project_slug as string,
        status: d.data().status as string,
      }))
      .filter((p) => p.status !== 'completed'),
    roadmapItems,
    hasCompletedAssessment: !attemptsSnap.empty,
    latestAssessmentId: attemptsSnap.empty ? null : attemptsSnap.docs[0].id,
    certificates: certsSnap.docs.map((d) => ({
      certificate_code: d.data().certificate_code,
      course_slug: d.data().course_slug,
      course_title: d.data().course_title,
      issued_at: d.data().issued_at,
    })),
  };
}
