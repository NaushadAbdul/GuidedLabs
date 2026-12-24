import { notFound } from 'next/navigation';
import { PracticeWorkspaceClient } from '@/components/practice/PracticeWorkspaceClient';
import {
  getAdjacentPracticeProblems,
  getPracticeProblemById,
  getPracticeProblemVariants,
  type PracticeStatus,
} from '@/data/practice-bank';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function PracticeProblemPage({
  params,
}: {
  params: Promise<{ problemId: string }>;
}) {
  const { problemId } = await params;
  const problem = getPracticeProblemById(problemId);
  if (!problem) {
    notFound();
  }

  const { prev, next } = getAdjacentPracticeProblems(problem.id);
  const languageVariants = getPracticeProblemVariants(problem.id);
  const user = await getAuthenticatedUser();

  let initialStatus: PracticeStatus = 'not_started';
  let initialStarred = false;
  let initialCode: string | undefined;

  if (user) {
    const db = getAdminDb();
    if (db) {
      try {
        const snap = await db.collection('saved_code').doc(`practice_${user.uid}`).get();
        const entry = snap.exists ? snap.data()?.entries?.[problem.id] : null;
        if (entry && typeof entry === 'object') {
          if (entry.status === 'solved' || entry.status === 'attempted') {
            initialStatus = entry.status;
          }
          initialStarred = Boolean(entry.starred);
          if (typeof entry.code === 'string' && entry.code.trim()) {
            initialCode = entry.code;
          }
        }
      } catch {
        // Ignore transient read errors; user can still solve and run code.
      }
    }
  }

  return (
    <PracticeWorkspaceClient
      problem={problem}
      languageVariants={languageVariants}
      prevProblem={prev ? { id: prev.id, title: prev.title } : null}
      nextProblem={next ? { id: next.id, title: next.title } : null}
      initialCode={initialCode}
      initialStatus={initialStatus}
      initialStarred={initialStarred}
      isAuthenticated={Boolean(user)}
    />
  );
}
