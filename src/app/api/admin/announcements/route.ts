import { NextResponse } from 'next/server';
import { z } from 'zod';
import { invalidateAnnouncementsCache } from '@/lib/admin/announcements';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { paginateArray, parsePaginationParams } from '@/lib/cache/redis-cache';
import { getAdminDb } from '@/lib/firebase/admin';

const announcementCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(4).max(2000),
  priority: z.enum(['info', 'important', 'urgent']).default('info'),
  audience: z.enum(['all', 'branch', 'year']).default('all'),
  target_branch: z.string().optional().default(''),
  target_year: z.coerce.number().int().min(1).max(4).nullable().optional().default(null),
  pinned: z.boolean().default(false),
  published: z.boolean().default(true),
});

const announcementPatchSchema = announcementCreateSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const { page, pageSize } = parsePaginationParams(searchParams, {
    pageSize: 50,
    maxPageSize: 100,
  });

  const db = getAdminDb()!;
  const snap = await db.collection('announcements').get();
  const announcements = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
      String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
    );

  const paged = paginateArray(announcements, page, pageSize);
  return NextResponse.json({
    announcements: paged.items,
    pagination: paged.pagination,
  });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const body = await request.json().catch(() => null);
  const parsed = announcementCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid announcement payload.' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const added = await db.collection('announcements').add({
    ...parsed.data,
    author_uid: admin.uid,
    author_name: admin.displayName,
    created_at: now,
    updated_at: now,
  });

  invalidateAnnouncementsCache();
  await recordAdminAuditLog({
    actor: admin,
    action: 'announcement.create',
    resourceType: 'announcement',
    resourceId: added.id,
    summary: `Published announcement "${parsed.data.title}" (${parsed.data.audience})`,
  });

  return NextResponse.json({ ok: true, id: added.id });
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const body = await request.json().catch(() => null);
  const parsed = announcementPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid announcement update.' },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  await db
    .collection('announcements')
    .doc(id)
    .set({ ...updates, updated_at: new Date().toISOString() }, { merge: true });

  invalidateAnnouncementsCache();
  await recordAdminAuditLog({
    actor: admin,
    action: 'announcement.update',
    resourceType: 'announcement',
    resourceId: id,
    summary: `Updated announcement ${id}`,
    metadata: updates,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing announcement id.' }, { status: 400 });
  }

  await db.collection('announcements').doc(id).delete();
  invalidateAnnouncementsCache();
  await recordAdminAuditLog({
    actor: admin,
    action: 'announcement.delete',
    resourceType: 'announcement',
    resourceId: id,
    summary: `Deleted announcement ${id}`,
  });

  return NextResponse.json({ ok: true });
}
