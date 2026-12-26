import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { CourseCatalogClient } from '@/app/courses/CourseCatalogClient';
import { getCatalogCoursesLive } from '@/lib/courses/repository';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function CoursesPage() {
  const completedSlugsByCourse: Record<string, string[]> = {};
  const user = await getAuthenticatedUser();
  const db = getAdminDb();

  const [snap, courses] = await Promise.all([
    user && db
      ? db
          .collection('lesson_progress')
          .doc(user.uid)
          .collection('lessons')
          .where('status', '==', 'completed')
          .get()
          .catch(() => null)
      : Promise.resolve(null),
    getCatalogCoursesLive(),
  ]);

  if (snap) {
    for (const doc of snap.docs) {
      const courseSlug = doc.data().course_slug as string;
      const lessonSlug = doc.data().lesson_slug as string;
      if (!completedSlugsByCourse[courseSlug]) {
        completedSlugsByCourse[courseSlug] = [];
      }
      completedSlugsByCourse[courseSlug].push(lessonSlug);
    }
  }

  return (
    <AcademyPageFrame>
      <CourseCatalogClient
        courses={courses}
        completedSlugsByCourse={completedSlugsByCourse}
      />
    </AcademyPageFrame>
  );
}
