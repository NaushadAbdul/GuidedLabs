import { PlaygroundClient } from '@/components/playground/PlaygroundClient';
import { getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured, isRemoteRunnerConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default async function PlaygroundPage() {
  let isAuthenticated = false;
  if (isFirebaseAdminConfigured()) {
    const user = await getAuthenticatedUser();
    isAuthenticated = Boolean(user?.emailVerified);
  }

  return (
    <PlaygroundClient
      remoteRunnerConfigured={isRemoteRunnerConfigured()}
      isAuthenticated={isAuthenticated}
    />
  );
}
