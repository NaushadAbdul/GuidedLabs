import { getAdminDb } from '@/lib/firebase/admin';
import type { AdminAnnouncement } from '@/types/database';

const ANNOUNCEMENTS_CACHE_TTL_MS = 30_000;
let announcementsCache: { data: AdminAnnouncement[]; expiresAt: number } | null = null;

export function invalidateAnnouncementsCache(): void {
  announcementsCache = null;
}

export async function getPublishedAnnouncementsLive(): Promise<AdminAnnouncement[]> {
  if (announcementsCache && Date.now() < announcementsCache.expiresAt) {
    return announcementsCache.data;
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
    announcementsCache = { data: list, expiresAt: Date.now() + ANNOUNCEMENTS_CACHE_TTL_MS };
    return list;
  } catch {
    return announcementsCache?.data ?? [];
  }
}
