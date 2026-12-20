import { NextResponse } from 'next/server';
import { getAdminPlatformMetrics } from '@/lib/admin/analytics';
import { requireAdminApi } from '@/lib/admin/auth';
import { getAllCoursesLive } from '@/lib/courses/repository';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  if (query) {
    const db = getAdminDb();
    const [courses, profilesSnap, assignmentsSnap, announcementsSnap] = await Promise.all([
      getAllCoursesLive(),
      db ? db.collection('profiles').get() : Promise.resolve(null),
      db ? db.collection('assignments').get() : Promise.resolve(null),
      db ? db.collection('announcements').get() : Promise.resolve(null),
    ]);

    const users = (profilesSnap?.docs ?? [])
      .map((d): Record<string, unknown> & { id: string } => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      }))
      .filter(
        (u) =>
          String(u.full_name ?? '').toLowerCase().includes(query) ||
          String(u.roll_number ?? '').toLowerCase().includes(query) ||
          String(u.branch ?? '').toLowerCase().includes(query)
      )
      .slice(0, 6)
      .map((u) => ({
        id: u.id,
        label: String(u.full_name || 'User'),
        sub: `${String(u.roll_number || '')} • ${String(u.role || 'student')}`,
        href: '/admin/users',
      }));

    const matchedCourses = courses
      .filter(
        (c) =>
          c.title.toLowerCase().includes(query) ||
          c.slug.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query)
      )
      .slice(0, 6)
      .map((c) => ({
        id: c.slug,
        label: c.title,
        sub: `${c.status} • ${c.lessons.length} lessons`,
        href: '/admin/courses',
      }));

    const matchedAssignments = (assignmentsSnap?.docs ?? [])
      .map((d): Record<string, unknown> & { id: string } => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      }))
      .filter((a) => String(a.title ?? '').toLowerCase().includes(query))
      .slice(0, 4)
      .map((a) => ({
        id: a.id,
        label: String(a.title || 'Assignment'),
        sub: `${String(a.language ?? '')} • ${a.published ? 'Published' : 'Draft'}`,
        href: '/admin/assignments',
      }));

    const matchedAnnouncements = (announcementsSnap?.docs ?? [])
      .map((d): Record<string, unknown> & { id: string } => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      }))
      .filter((a) => String(a.title ?? '').toLowerCase().includes(query))
      .slice(0, 4)
      .map((a) => ({
        id: a.id,
        label: String(a.title || 'Announcement'),
        sub: a.published ? 'Published' : 'Draft',
        href: '/admin/announcements',
      }));

    return NextResponse.json({
      results: {
        users,
        courses: matchedCourses,
        assignments: matchedAssignments,
        announcements: matchedAnnouncements,
      },
    });
  }

  const metrics = await getAdminPlatformMetrics();
  if (!metrics) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  return NextResponse.json(metrics);
}
