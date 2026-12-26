import { redirect } from 'next/navigation';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { ProfileOverviewClient } from '@/app/profile/ProfileOverviewClient';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import type { StudentProfile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string }>;
}) {
  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (!user) redirect('/login');
  if (!db) redirect('/dashboard');

  const snap = await db.collection('profiles').doc(user.uid).get();
  if (!snap.exists) redirect('/dashboard');

  const profile = { id: user.uid, ...snap.data() } as StudentProfile;
  const resolvedParams = searchParams ? await searchParams : undefined;

  return (
    <AcademyPageFrame>
      <ProfileOverviewClient
        profile={profile}
        email={user.email}
        saved={resolvedParams?.saved === '1'}
      />
    </AcademyPageFrame>
  );
}
