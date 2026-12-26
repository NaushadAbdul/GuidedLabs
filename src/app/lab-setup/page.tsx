import { redirect } from 'next/navigation';
import { AcademyPageFrame } from '@/components/shared/layout/AcademyPageFrame';
import { LabSetupClient } from '@/app/lab-setup/LabSetupClient';
import { getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function LabSetupPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect('/login');

  return (
    <AcademyPageFrame>
      <LabSetupClient />
    </AcademyPageFrame>
  );
}
