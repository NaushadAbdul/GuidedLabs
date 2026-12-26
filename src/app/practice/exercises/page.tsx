import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { PracticeExercisesClient } from '@/app/practice/exercises/PracticeExercisesClient';
import type { PracticeEntryMap } from '@/app/practice/PracticeSheetView';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function PracticeExercisesPage() {
  const user = await getAuthenticatedUser();
  let entries: PracticeEntryMap = {};

  if (user) {
    const db = getAdminDb();
    if (db) {
      try {
        const snap = await db.collection('saved_code').doc(`practice_${user.uid}`).get();
        const raw = snap.exists ? snap.data()?.entries : null;
        if (raw && typeof raw === 'object') {
          entries = raw as PracticeEntryMap;
        }
      } catch {
        entries = {};
      }
    }
  }

  return (
    <AcademyPageFrame>
      <PracticeExercisesClient initialEntries={entries} isAuthenticated={Boolean(user)} />
    </AcademyPageFrame>
  );
}
