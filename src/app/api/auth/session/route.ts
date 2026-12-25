import { NextResponse } from 'next/server';
import { isConfiguredAdminEmail, isPrivilegedRole } from '@/lib/admin/auth';
import { COLLEGE_EMAIL_ERROR, isCollegeEmail } from '@/lib/constants/academy';
import { getAdminAuth, getAdminDb, SESSION_COOKIE_NAME } from '@/lib/firebase/admin';
import { checkRateLimitAsync, rateLimitHeaders } from '@/lib/security/rate-limit';
import { getClientIp, isHttpsRequest, verifySameOrigin } from '@/lib/security/request-guard';

const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const clientIp = getClientIp(request);
  const rate = await checkRateLimitAsync({
    key: `auth-session:${clientIp}`,
    limit: 25,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Retry in ${rate.retryAfterSec}s.` },
      { status: 429, headers: rateLimitHeaders(rate, 25) }
    );
  }

  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    return NextResponse.json(
      {
        error:
          'Firebase Admin SDK is not configured on the server for login verification.',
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
    const profileSnap = db
      ? await db.collection('profiles').doc(decoded.uid).get().catch(() => null)
      : null;
    const profileRole = profileSnap?.data()?.role as string | undefined;

    const hasAdminAccess =
      envAdmin ||
      decoded.admin === true ||
      isPrivilegedRole(String(decoded.role ?? '')) ||
      isPrivilegedRole(profileRole);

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
            full_name: decoded.name || email.split('@')[0] || 'Admin User',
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

    const isHttps = isHttpsRequest(request) || process.env.NODE_ENV === 'production';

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
