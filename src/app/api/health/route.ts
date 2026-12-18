import { NextResponse } from 'next/server';
import { getPlatformConfigStatus } from '@/lib/firebase/config';

export async function GET() {
  const status = getPlatformConfigStatus();
  return NextResponse.json({
    ok: true,
    ...status,
  });
}
