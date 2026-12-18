import { notFound, redirect } from 'next/navigation';
import { LessonWorkspace } from '@/components/courses/LessonWorkspace';
import { getLessonFromCourse } from '@/data/courses';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured, isRemoteRunnerConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonSlug: string }>;
}) {
  const { slug, lessonSlug } = await params;
  const found = getLessonFromCourse(slug, lessonSlug);
  if (!found) notFound();

  let initiallyCompleted = false;
  let initialBookmarked = false;
  let initialQuizScore: number | null = null;
  let completedLessonSlugs: string[] = [];
  let experienceLevel = 'beginner';

  const user = await getAuthenticatedUser();
  if (isFirebaseAdminConfigured()) {
    if (!user) {
      redirect(`/login?next=/courses/${slug}/lessons/${lessonSlug}`);
    }
    if (!user.emailVerified) {
      redirect('/verify-email');
    }
  }

  const db = getAdminDb();
  if (user && db) {
    const [courseProgressSnap, profileSnap] = await Promise.all([
      db
        .collection('lesson_progress')
        .doc(user.uid)
        .collection('lessons')
        .where('course_slug', '==', slug)
        .get(),
      db.collection('profiles').doc(user.uid).get(),
    ]);

    const completedSet: string[] = [];
    for (const docSnap of courseProgressSnap.docs) {
      const data = docSnap.data();
      if (data?.status === 'completed' && typeof data.lesson_slug === 'string') {
        completedSet.push(data.lesson_slug);
      }
      if (data?.lesson_slug === lessonSlug) {
        initiallyCompleted = data?.status === 'completed';
        initialBookmarked = Boolean(data?.bookmarked);
        initialQuizScore = typeof data?.quiz_score === 'number' ? data.quiz_score : null;
      }
    }

    completedLessonSlugs = completedSet;
    experienceLevel = profileSnap.data()?.experience_level ?? 'beginner';
  }

  return (
    <LessonWorkspace
      course={found.course}
      lesson={found.lesson}
      nextLesson={found.nextLesson}
      initiallyCompleted={initiallyCompleted}
      initialBookmarked={initialBookmarked}
      initialQuizScore={initialQuizScore}
      completedLessonSlugs={completedLessonSlugs}
      remoteRunnerConfigured={isRemoteRunnerConfigured()}
      experienceLevel={experienceLevel}
    />
  );
}
