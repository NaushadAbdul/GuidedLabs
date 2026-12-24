import fs from 'node:fs';
import { cache } from 'react';
import { cert, getApps, initializeApp, applicationDefault, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import { cookies, headers } from 'next/headers';
import { isFirebaseAdminConfigured, isFirebaseConfigured } from './config';
import { isSupabaseDbConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminDb } from '@/lib/supabase/firestore-adapter';

export const SESSION_COOKIE_NAME = '__session';

function getAdminApp(): App | null {
  if (!isFirebaseConfigured() || !isFirebaseAdminConfigured()) {
    return null;
  }

  if (getApps().length > 0) {
    return getApps()[0];
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim().replace(/^["']|["']$/g, '');
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim().replace(/^["']|["']$/g, '');
  const rawKey = process.env.FIREBASE_PRIVATE_KEY?.trim().replace(/^["']|["']$/g, '');

  if (clientEmail && rawKey) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: rawKey.replace(/\\n/g, '\n'),
      }),
      projectId,
    });
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim().replace(/^["']|["']$/g, '');
  if (credPath && fs.existsSync(credPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    return initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || projectId,
    });
  }

  return initializeApp({
    credential: applicationDefault(),
    projectId,
  });
}

export function getAdminAuth(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}

/**
 * Returns the Supabase Postgres database adapter ONLY (never Firestore).
 * Firebase is used strictly for Authentication/logins only.
 */
export function getAdminDb(): Firestore | null {
  if (!isSupabaseDbConfigured()) {
    return null;
  }
  return getSupabaseAdminDb();
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  claimAdmin?: boolean;
  claimRole?: string;
}

async function resolveAuthenticatedUser(request?: Request): Promise<VerifiedFirebaseUser | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  let authHeader = request?.headers.get('authorization') ?? null;
  if (!authHeader && !sessionCookie) {
    try {
      authHeader = (await headers()).get('authorization');
    } catch {
      authHeader = null;
    }
  }

  if (!sessionCookie && !authHeader?.startsWith('Bearer ')) {
    return null;
  }

  const adminAuth = getAdminAuth();
  if (!adminAuth) return null;

  if (sessionCookie) {
    try {
      const decoded = await adminAuth.verifySessionCookie(sessionCookie, false);
      return {
        uid: decoded.uid,
        email: decoded.email ?? '',
        emailVerified: Boolean(decoded.email_verified),
        displayName: decoded.name,
        claimAdmin: decoded.admin === true,
        claimRole: typeof decoded.role === 'string' ? decoded.role : undefined,
      };
    } catch {
      // Fall through to Bearer ID token verification if session cookie is stale or invalid.
    }
  }

  if (!authHeader) {
    try {
      authHeader = (await headers()).get('authorization');
    } catch {
      authHeader = null;
    }
  }

  if (authHeader?.startsWith('Bearer ')) {
    const idToken = authHeader.slice(7).trim();
    if (idToken) {
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        return {
          uid: decoded.uid,
          email: decoded.email ?? '',
          emailVerified: Boolean(decoded.email_verified),
          displayName: decoded.name,
          claimAdmin: decoded.admin === true,
          claimRole: typeof decoded.role === 'string' ? decoded.role : undefined,
        };
      } catch {
        return null;
      }
    }
  }

  return null;
}

const getCachedAuthenticatedUser = cache(async () => resolveAuthenticatedUser());

export async function getAuthenticatedUser(request?: Request): Promise<VerifiedFirebaseUser | null> {
  if (!request) {
    return getCachedAuthenticatedUser();
  }
  return resolveAuthenticatedUser(request);
}
