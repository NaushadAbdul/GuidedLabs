import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PREFIXES = [
  '/admin',
  '/dashboard',
  '/complete-profile',
  '/paths',
  '/assessment',
  '/assignments',
  '/projects',
  '/achievements',
  '/lab-setup',
  '/profile',
  '/ai-lab',
];

function isProtectedLessonRoute(pathname: string): boolean {
  return /^\/courses\/[^/]+\/lessons\/[^/]+/.test(pathname);
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const requiresAuth =
    PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
    isProtectedLessonRoute(pathname);

  const hasSession = Boolean(request.cookies.get('__session')?.value);

  if (requiresAuth && !hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|wasm/|workers/|videos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm)$).*)',
  ],
};
