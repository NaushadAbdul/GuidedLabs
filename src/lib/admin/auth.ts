import { cache } from 'react';
import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import type { StudentProfile, UserRole } from '@/types/database';

export interface VerifiedAdminContext {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  profile: StudentProfile | null;
}

export function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || '';
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isConfiguredAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getAllowedAdminEmails().has(email.trim().toLowerCase());
}

export function isPrivilegedRole(role?: string | null): boolean {
  return role === 'admin' || role === 'faculty';
}

async function resolveAdminUser(request?: Request): Promise<VerifiedAdminContext | null> {
  const user = await getAuthenticatedUser(request);
  if (!user || !user.emailVerified) {
    return null;
  }

  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!db || !adminAuth) {
    return null;
  }

  let profile: StudentProfile | null = null;
  try {
    const profileSnap = await db.collection('profiles').doc(user.uid).get();
    profile = profileSnap.exists
      ? ({ id: user.uid, ...profileSnap.data() } as StudentProfile)
      : null;
  } catch {
    profile = null;
  }

  const profileRole = profile?.role;
  const allowedEmails = getAllowedAdminEmails();
  const isEnvAdmin = Boolean(user.email && allowedEmails.has(user.email.toLowerCase()));
  const isClaimAdmin = Boolean(user.claimAdmin || isPrivilegedRole(user.claimRole));

  if (!isPrivilegedRole(profileRole) && !isEnvAdmin && !isClaimAdmin) {
    return null;
  }

  const effectiveRole: UserRole = isPrivilegedRole(profileRole)
    ? (profileRole as UserRole)
    : 'admin';

  return {
    uid: user.uid,
    email: user.email,
    displayName: profile?.full_name || user.displayName || user.email || 'Admin User',
    role: effectiveRole,
    profile,
  };
}

const getCachedAdminUser = cache(async () => resolveAdminUser());

export async function requireAdminUser(request?: Request): Promise<VerifiedAdminContext | null> {
  if (!request) {
    return getCachedAdminUser();
  }
  return resolveAdminUser(request);
}

export async function checkAdminOrReason(request?: Request): Promise<{
  admin: VerifiedAdminContext | null;
  status: 'ok' | 'not_configured' | 'unauthenticated' | 'forbidden';
}> {
  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!db || !adminAuth) {
    return { admin: null, status: 'not_configured' };
  }

  const user = await getAuthenticatedUser(request);
  if (!user || !user.emailVerified) {
    return { admin: null, status: 'unauthenticated' };
  }

  const admin = await requireAdminUser(request);
  if (!admin) {
    return { admin: null, status: 'forbidden' };
  }

  return { admin, status: 'ok' };
}

export async function requireAdminApi(request?: Request): Promise<{
  admin: VerifiedAdminContext | null;
  errorResponse: NextResponse | null;
}> {
  const check = await checkAdminOrReason(request);
  if (check.status === 'not_configured') {
    return {
      admin: null,
      errorResponse: NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 }),
    };
  }
  if (check.status === 'unauthenticated') {
    return {
      admin: null,
      errorResponse: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }
  if (check.status === 'forbidden' || !check.admin) {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: 'Admin or faculty role required to access this resource.' },
        { status: 403 }
      ),
    };
  }
  return { admin: check.admin, errorResponse: null };
}

export async function hasAnyConfiguredAdmin(): Promise<boolean> {
  if (getAllowedAdminEmails().size > 0) return true;
  const db = getAdminDb();
  if (!db) return false;
  const snap = await db
    .collection('profiles')
    .where('role', 'in', ['admin', 'faculty'])
    .limit(1)
    .get()
    .catch(() => null);
  return Boolean(snap && !snap.empty);
}
