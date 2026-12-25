import { NextResponse } from 'next/server';
import { getProjectBySlug } from '@/data/projects';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import {
  awardXpIdempotent,
  syncStudentAchievementsAndCertificates,
  updateLearningStreak,
} from '@/lib/gamification/service';
import { verifySameOrigin } from '@/lib/security/request-guard';

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();

  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user || !user.emailVerified) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    projectSlug?: string;
    workspaceCode?: string;
    reflectionNotes?: string;
    completedMilestones?: string[];
  };

  const project = body.projectSlug ? getProjectBySlug(body.projectSlug) : undefined;
  if (!project) {
    return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  }

  const completedKeys = Array.isArray(body.completedMilestones) ? body.completedMilestones : [];
  const reflection = (body.reflectionNotes ?? '').trim();
  const allMilestonesDone = project.milestones.every((m) => completedKeys.includes(m.key));
  const hasMeaningfulReflection = reflection.length >= 20;

  const status =
    allMilestonesDone && hasMeaningfulReflection
      ? 'completed'
      : completedKeys.length > 0 || (body.workspaceCode ?? '').trim().length > 0
        ? 'in_progress'
        : 'not_started';

  const now = new Date().toISOString();
  await db
    .collection('student_projects')
    .doc(user.uid)
    .collection('projects')
    .doc(project.slug)
    .set(
      {
        user_id: user.uid,
        project_slug: project.slug,
        status,
        workspace_code: (body.workspaceCode ?? '').slice(0, 30000),
        reflection_notes: reflection.slice(0, 4000),
        completed_milestones: completedKeys,
        completed_at: status === 'completed' ? now : null,
        updated_at: now,
      },
      { merge: true }
    );

  let xpAwarded = 0;
  let unlockedAchievements: string[] = [];

  if (status === 'completed') {
    const { awarded } = await awardXpIdempotent({
      userId: user.uid,
      amount: project.xp_reward,
      sourceType: 'project',
      sourceRef: project.slug,
      idempotencyKey: `project-complete:${user.uid}:${project.slug}`,
    });
    if (awarded) xpAwarded = project.xp_reward;

    await updateLearningStreak(user.uid);
    const profileSnap = await db.collection('profiles').doc(user.uid).get();
    const sync = await syncStudentAchievementsAndCertificates({
      userId: user.uid,
      studentName: profileSnap.data()?.full_name || 'Amrita Sai Student',
    });
    unlockedAchievements = sync.unlockedSlugs;
  }

  return NextResponse.json({
    ok: true,
    status,
    xpAwarded,
    unlockedAchievements,
    requiresReflectionHint:
      allMilestonesDone && !hasMeaningfulReflection
        ? 'Write at least 20 characters in your reflection notes to mark the project completed.'
        : null,
  });
}
