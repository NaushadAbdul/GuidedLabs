import { NextResponse } from 'next/server';
import { getPublishedAnnouncementsLive } from '@/lib/admin/announcements';
import { paginateArray, parsePaginationParams } from '@/lib/cache/redis-cache';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';

export async function GET(request: Request) {
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({
      announcements: [],
      pagination: { page: 1, pageSize: 25, total: 0, totalPages: 1, hasMore: false },
    });
  }

  const { searchParams } = new URL(request.url);
  const { page, pageSize } = parsePaginationParams(searchParams, {
    pageSize: 25,
    maxPageSize: 100,
  });

  const user = await getAuthenticatedUser(request);
  let branch = '';
  let year = 0;

  if (user) {
    const profileSnap = await db.collection('profiles').doc(user.uid).get();
    if (profileSnap.exists) {
      branch = String(profileSnap.data()?.branch ?? '');
      year = Number(profileSnap.data()?.year_of_study ?? 0);
    }
  }

  const published = await getPublishedAnnouncementsLive();
  const items = published.filter((a) => {
    if (a.audience === 'branch' && a.target_branch && branch) {
      return a.target_branch === branch;
    }
    if (a.audience === 'year' && a.target_year && year) {
      return a.target_year === year;
    }
    return true;
  });

  const paged = paginateArray(items, page, pageSize);
  return NextResponse.json(
    { announcements: paged.items, pagination: paged.pagination },
    {
      headers: {
        'Cache-Control': 'private, max-age=15, stale-while-revalidate=30',
      },
    }
  );
}
