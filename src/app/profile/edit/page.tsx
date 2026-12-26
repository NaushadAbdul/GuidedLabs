import { redirect } from 'next/navigation';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { ProfileEditorClient } from '@/app/profile/edit/ProfileEditorClient';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import type { StudentProfile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function ProfileEditPage() {
  const user = await getAuthenticatedUser();
  const db = getAdminDb();
  if (!user) redirect('/login');
  if (!db) redirect('/dashboard');

  const snap = await db.collection('profiles').doc(user.uid).get();
  if (!snap.exists) redirect('/dashboard');

  const profile = { id: user.uid, ...snap.data() } as StudentProfile;

  return (
    <AcademyPageFrame>
      <ProfileEditorClient profile={profile} email={user.email} />
    </AcademyPageFrame>
  );
}
