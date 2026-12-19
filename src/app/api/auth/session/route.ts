import { NextResponse } from 'next/server';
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
    if (!isCollegeEmail(decoded.email || '')) {
      return NextResponse.json(
        { error: COLLEGE_EMAIL_ERROR, invalidDomain: true },
        { status: 403 }
      );
    }
    if (!decoded.email_verified) {
      return NextResponse.json(
        { error: 'Please verify your email address before signing in.', requiresVerification: true },
        { status: 403 }
      );
    }

    const sessionCookie = await adminAuth.createSessionCookie(body.idToken, {
      expiresIn: FIVE_DAYS_MS,
    });

    const db = getAdminDb();
    const profileSnap = db ? await db.collection('profiles').doc(decoded.uid).get() : null;
    const hasProfile = Boolean(profileSnap?.exists);

    const forwardedProto = request.headers.get('x-forwarded-proto');
    const isHttps =
      forwardedProto === 'https' ||
      (forwardedProto == null && request.url.startsWith('https://'));

    const response = NextResponse.json({ ok: true, uid: decoded.uid, hasProfile });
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
