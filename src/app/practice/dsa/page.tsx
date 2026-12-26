import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { PracticeClient, type PracticeEntryMap } from '@/app/practice/dsa/PracticeClient';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function DsaPracticePage() {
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
      <PracticeClient initialEntries={entries} isAuthenticated={Boolean(user)} />
    </AcademyPageFrame>
  );
}
