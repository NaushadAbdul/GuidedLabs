import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/firebase/admin';
import { isHttpsRequest, verifySameOrigin } from '@/lib/security/request-guard';

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const isHttps = isHttpsRequest(request) || process.env.NODE_ENV === 'production';
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    maxAge: 0,
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
  });
  return response;
}
