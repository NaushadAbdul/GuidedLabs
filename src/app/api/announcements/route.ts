import { NextResponse } from 'next/server';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import type { AdminAnnouncement } from '@/types/database';

export async function GET(request: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ announcements: [] });
  }

  const user = await getAuthenticatedUser(request);
  let branch = '';
  let year = 0;

  if (user) {
    const profileSnap = await db.collection('profiles').doc(user.uid).get();
    if (profileSnap.exists) {
      branch = String(profileSnap.data()?.branch ?? '');
      year = Number(profileSnap.data()?.year_of_study ?? 0);
    }
  }

  const snap = await db
    .collection('announcements')
    .where('published', '==', true)
    .get();

  const items = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAnnouncement, 'id'>) }))
    .filter((a) => {
      if (a.audience === 'branch' && a.target_branch && branch) {
        return a.target_branch === branch;
      }
      if (a.audience === 'year' && a.target_year && year) {
        return a.target_year === year;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.created_at.localeCompare(a.created_at);
    });

  return NextResponse.json({ announcements: items });
}
