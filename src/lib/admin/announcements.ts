import { deleteCacheKey, getCachedJson, setCachedJson } from '@/lib/cache/redis-cache';
import { getAdminDb } from '@/lib/firebase/admin';
import type { AdminAnnouncement } from '@/types/database';

const ANNOUNCEMENTS_CACHE_KEY = 'announcements:published:v1';
const ANNOUNCEMENTS_CACHE_TTL_SEC = 30;
let announcementsCache: { data: AdminAnnouncement[]; expiresAt: number } | null = null;

export function invalidateAnnouncementsCache(): void {
  announcementsCache = null;
  void deleteCacheKey(ANNOUNCEMENTS_CACHE_KEY);
}

export async function getPublishedAnnouncementsLive(): Promise<AdminAnnouncement[]> {
  if (announcementsCache && Date.now() < announcementsCache.expiresAt) {
    return announcementsCache.data;
  }

  const distributedCached = await getCachedJson<AdminAnnouncement[]>(ANNOUNCEMENTS_CACHE_KEY);
  if (distributedCached) {
    announcementsCache = {
      data: distributedCached,
      expiresAt: Date.now() + ANNOUNCEMENTS_CACHE_TTL_SEC * 1000,
    };
    return distributedCached;
  }

  const db = getAdminDb();
  if (!db) return [];

  try {
    const snap = await db
      .collection('announcements')
      .where('published', '==', true)
      .get();
    const list = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAnnouncement, 'id'>) }))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.created_at.localeCompare(a.created_at);
      });
    announcementsCache = {
      data: list,
      expiresAt: Date.now() + ANNOUNCEMENTS_CACHE_TTL_SEC * 1000,
    };
    void setCachedJson(ANNOUNCEMENTS_CACHE_KEY, list, ANNOUNCEMENTS_CACHE_TTL_SEC);
    return list;
  } catch {
    return announcementsCache?.data ?? [];
  }
}
