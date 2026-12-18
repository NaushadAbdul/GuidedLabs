import { notFound } from 'next/navigation';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { ProjectWorkspaceClient } from '@/components/projects/ProjectWorkspaceClient';
import { getProjectBySlug } from '@/data/projects';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  let initialCode = project.starter_code;
  let initialReflection = '';
  let initialStatus = 'not_started';
  let initialMilestones: string[] = [];

  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (user && db) {
    const snap = await db
      .collection('student_projects')
      .doc(user.uid)
      .collection('projects')
      .doc(slug)
      .get();

    if (snap.exists) {
      const sp = snap.data()!;
      initialCode = sp.workspace_code || project.starter_code;
      initialReflection = sp.reflection_notes || '';
      initialStatus = sp.status || 'not_started';
      initialMilestones = (sp.completed_milestones as string[]) ?? [];
    }
  }

  return (
    <AcademyPageFrame>
      <ProjectWorkspaceClient
        project={project}
        initialCode={initialCode}
        initialReflection={initialReflection}
        initialCompletedMilestones={initialMilestones}
        initialStatus={initialStatus}
      />
    </AcademyPageFrame>
  );
}
