import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { ProjectsCatalogClient } from '@/components/projects/ProjectsCatalogClient';
import { PROJECTS_CATALOG } from '@/data/projects';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const statusBySlug: Record<string, string> = {};
  const user = await getAuthenticatedUser();
  const db = getAdminDb();

  if (user && db) {
    const snap = await db
      .collection('student_projects')
      .doc(user.uid)
      .collection('projects')
      .get();
    for (const d of snap.docs) {
      statusBySlug[d.id] = d.data().status as string;
    }
  }

  return (
    <AcademyPageFrame>
      <ProjectsCatalogClient projects={PROJECTS_CATALOG} statusBySlug={statusBySlug} />
    </AcademyPageFrame>
  );
}
