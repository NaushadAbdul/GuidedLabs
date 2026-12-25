import { NextResponse } from 'next/server';

export function getClientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get('x-forwarded-proto');
  return (
    forwardedProto === 'https' ||
    (forwardedProto == null && request.url.startsWith('https://'))
  );
}

/**
 * Validates that browser-initiated mutating requests match the expected Host origin.
 * Non-browser server/test calls without an `Origin` header are allowed through cleanly.
 */
export function verifySameOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;

  const expectedHost =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host')?.trim();

  if (!expectedHost) return null;

  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host !== expectedHost) {
      return NextResponse.json(
        { error: 'Cross-origin state mutation blocked.' },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  return null;
}
