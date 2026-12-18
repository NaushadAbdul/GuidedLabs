import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/firebase/admin';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    maxAge: 0,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
  return response;
}
