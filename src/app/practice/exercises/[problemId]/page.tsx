import { notFound } from 'next/navigation';
import { PracticeWorkspaceClient } from '@/components/practice/PracticeWorkspaceClient';
import {
  getAdjacentPracticeExercises,
  getPracticeExerciseById,
  getPracticeExerciseVariants,
} from '@/data/practice-exercises-bank';
import type { PracticeStatus } from '@/data/practice-types';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function PracticeExerciseSolverPage({
  params,
}: {
  params: Promise<{ problemId: string }>;
}) {
  const { problemId } = await params;
  const problem = getPracticeExerciseById(problemId);
  if (!problem) notFound();

  const { prev, next } = getAdjacentPracticeExercises(problemId);
  const languageVariants = getPracticeExerciseVariants(problemId);
  const user = await getAuthenticatedUser();

  let entry:
    | { status?: PracticeStatus; starred?: boolean; code?: string }
    | undefined;

  if (user) {
    const db = getAdminDb();
    if (db) {
      try {
        const snap = await db.collection('saved_code').doc(`practice_${user.uid}`).get();
        const entries = snap.exists ? snap.data()?.entries : null;
        if (entries && typeof entries === 'object') {
          entry = (entries as Record<string, typeof entry>)[problemId];
        }
      } catch {
        entry = undefined;
      }
    }
  }

  return (
    <PracticeWorkspaceClient
      problem={problem}
      languageVariants={languageVariants}
      prevProblem={prev ? { id: prev.id, title: prev.title } : null}
      nextProblem={next ? { id: next.id, title: next.title } : null}
      initialCode={entry?.code}
      initialStatus={entry?.status ?? 'not_started'}
      initialStarred={Boolean(entry?.starred)}
      isAuthenticated={Boolean(user)}
      backHref="/practice/exercises"
      backLabel="Practice Exercises"
      problemHrefPrefix="/practice/exercises"
    />
  );
}
