import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { isRemoteRunnerConfigured } from '@/lib/firebase/config';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const db = getAdminDb()!;
  const [execSnap, subsSnap, snippetsSnap, profilesSnap] = await Promise.all([
    db.collection('code_execution_logs').orderBy('created_at', 'desc').limit(150).get().catch(() => null),
    db.collection('exercise_submissions').orderBy('created_at', 'desc').limit(100).get().catch(() => null),
    db.collection('saved_code').orderBy('updated_at', 'desc').limit(30).get().catch(() => null),
    db.collection('profiles').get(),
  ]);

  const profileMap = new Map<string, Record<string, unknown>>(
    profilesSnap.docs.map((d) => [d.id, d.data() as Record<string, unknown>])
  );

  const execLogs = (execSnap?.docs ?? []).map((d) => {
    const data = d.data();
    const prof = profileMap.get(String(data.user_id ?? ''));
    return {
      id: d.id,
      user_id: String(data.user_id ?? 'guest'),
      user_name: data.user_id === 'guest' ? 'Guest' : String(prof?.full_name ?? 'Student'),
      language: String(data.language ?? ''),
      runner: String(data.runner ?? ''),
      duration_ms: Number(data.duration_ms ?? 0),
      status: String(data.status ?? 'ok'),
      created_at: String(data.created_at ?? ''),
    };
  });

  const subs = (subsSnap?.docs ?? []).map((d) => {
    const data = d.data();
    const prof = profileMap.get(String(data.user_id ?? ''));
    return {
      id: d.id,
      user_name: String(prof?.full_name ?? 'Student'),
      course_slug: String(data.course_slug ?? ''),
      lesson_slug: String(data.lesson_slug ?? ''),
      language: String(data.language ?? ''),
      passed: Boolean(data.passed),
      tests_passed: Number(data.tests_passed ?? 0),
      tests_total: Number(data.tests_total ?? 0),
      execution_ms: Number(data.execution_ms ?? 0),
      created_at: String(data.created_at ?? ''),
    };
  });

  const langCounts = new Map<string, number>();
  for (const l of execLogs) {
    langCounts.set(l.language, (langCounts.get(l.language) ?? 0) + 1);
  }
  for (const s of subs) {
    langCounts.set(s.language, (langCounts.get(s.language) ?? 0) + 1);
  }

  let remoteRunnerReachable: boolean | null = null;
  if (isRemoteRunnerConfigured()) {
    const endpoint = process.env.ONLINECOMPILER_API_URL?.trim() || 'https://api.onlinecompiler.io';
    try {
      const origin = new URL(endpoint).origin;
      const probe = await fetch(origin, { signal: AbortSignal.timeout(2500) });
      remoteRunnerReachable = probe.status < 500;
    } catch {
      remoteRunnerReachable = false;
    }
  }

  return NextResponse.json({
    remoteRunnerConfigured: isRemoteRunnerConfigured(),
    remoteRunnerProvider: 'onlinecompiler.io',
    remoteRunnerReachable,
    totalExecutions: execLogs.length + subs.length,
    savedSnippetsCount: snippetsSnap?.size ?? 0,
    byLanguage: Array.from(langCounts.entries()).map(([language, count]) => ({ language, count })),
    recentExecutions: execLogs.slice(0, 40),
    recentSubmissions: subs.slice(0, 40),
  });
}
