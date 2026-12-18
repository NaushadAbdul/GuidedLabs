import { getFirebaseAuth } from './client';

/**
 * Returns an Authorization Bearer header when a Firebase user is currently signed in on the client.
 * Provides resilient auth fallback alongside the HttpOnly __session cookie.
 */
export async function getClientAuthHeaders(): Promise<Record<string, string>> {
  try {
    const auth = getFirebaseAuth();
    const currentUser = auth?.currentUser;
    if (!currentUser) return {};
    const token = await currentUser.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}
