import { notFound, redirect } from 'next/navigation';
import { LessonWorkspace } from '@/components/courses/LessonWorkspace';
import { getLessonFromCourse } from '@/data/courses';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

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
    const [progSnap, profileSnap] = await Promise.all([
      db
        .collection('lesson_progress')
        .doc(user.uid)
        .collection('lessons')
        .doc(`${slug}__${lessonSlug}`)
        .get(),
      db.collection('profiles').doc(user.uid).get(),
    ]);
    initiallyCompleted = progSnap.exists && progSnap.data()?.status === 'completed';
    experienceLevel = profileSnap.data()?.experience_level ?? 'beginner';
  }

  return (
    <LessonWorkspace
      course={found.course}
      lesson={found.lesson}
      nextLesson={found.nextLesson}
      initiallyCompleted={initiallyCompleted}
      experienceLevel={experienceLevel}
    />
  );
}
