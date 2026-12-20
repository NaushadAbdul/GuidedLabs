import { NextResponse } from 'next/server';
import { isConfiguredAdminEmail, isPrivilegedRole } from '@/lib/admin/auth';
import { COLLEGE_EMAIL_ERROR, isCollegeEmail } from '@/lib/constants/academy';
import { getAdminAuth, getAdminDb, SESSION_COOKIE_NAME } from '@/lib/firebase/admin';

const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    return NextResponse.json(
      {
        error:
          'Firebase Admin SDK is not configured on the server. Set FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS) in .env.local.',
      },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { idToken?: string };
  if (!body.idToken) {
    return NextResponse.json({ error: 'Missing Firebase ID token.' }, { status: 400 });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(body.idToken, true);
    const email = decoded.email || '';
    const envAdmin = isConfiguredAdminEmail(email);

    const db = getAdminDb();
    const profileSnap = db ? await db.collection('profiles').doc(decoded.uid).get() : null;
    const profileRole = profileSnap?.data()?.role as string | undefined;

    // Also inspect live Firebase Auth customClaims in case ID token claims are slightly stale
    let recordAdmin = false;
    if (!envAdmin && decoded.admin !== true && !isPrivilegedRole(String(decoded.role ?? '')) && !isPrivilegedRole(profileRole)) {
      try {
        const authRecord = await adminAuth.getUser(decoded.uid);
        const claims = authRecord.customClaims ?? {};
        recordAdmin = Boolean(claims.admin === true || isPrivilegedRole(String(claims.role ?? '')));
      } catch {
        recordAdmin = false;
      }
    }

    const hasAdminAccess =
      envAdmin ||
      decoded.admin === true ||
      isPrivilegedRole(String(decoded.role ?? '')) ||
      isPrivilegedRole(profileRole) ||
      recordAdmin;

    // Block every non-@amritasai.org.in login EXCEPT verified admin/faculty accounts
    if (!isCollegeEmail(email) && !hasAdminAccess) {
      await adminAuth.updateUser(decoded.uid, { disabled: true }).catch(() => {});
      const blockedRes = NextResponse.json(
        { error: COLLEGE_EMAIL_ERROR, invalidDomain: true, blocked: true },
        { status: 403 }
      );
      blockedRes.cookies.delete(SESSION_COOKIE_NAME);
      return blockedRes;
    }

    if (!decoded.email_verified) {
      return NextResponse.json(
        { error: 'Please verify your email address before signing in.', requiresVerification: true },
        { status: 403 }
      );
    }

    if (hasAdminAccess && db && !profileSnap?.data()?.email) {
      await db
        .collection('profiles')
        .doc(decoded.uid)
        .set(
          {
            uid: decoded.uid,
            email,
            email_verified: true,
            role: isPrivilegedRole(profileRole) ? profileRole : 'admin',
            updated_at: new Date().toISOString(),
          },
          { merge: true }
        )
        .catch(() => {});
    }

    const sessionCookie = await adminAuth.createSessionCookie(body.idToken, {
      expiresIn: FIVE_DAYS_MS,
    });

    const hasProfile = Boolean(profileSnap?.exists);

    const forwardedProto = request.headers.get('x-forwarded-proto');
    const isHttps =
      forwardedProto === 'https' ||
      (forwardedProto == null && request.url.startsWith('https://'));

    const response = NextResponse.json({
      ok: true,
      uid: decoded.uid,
      hasProfile,
      isAdmin: hasAdminAccess,
    });
    response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
      maxAge: FIVE_DAYS_MS / 1000,
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      path: '/',
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid Firebase session token.' },
      { status: 401 }
    );
  }
}
