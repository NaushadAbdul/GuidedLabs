import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { paginateArray, parsePaginationParams } from '@/lib/cache/redis-cache';
import {
  getAllCoursesLive,
  getCourseBySlugLive,
  invalidateCoursesCache,
} from '@/lib/courses/repository';
import { getAdminDb } from '@/lib/firebase/admin';

const courseCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  title: z.string().trim().min(3).max(140),
  subtitle: z.string().trim().max(220).default(''),
  description: z.string().trim().min(10).max(2000),
  category: z.enum([
    'Programming Fundamentals',
    'Web Development',
    'Databases & Developer Tools',
    'Data Science & Machine Learning',
    'Generative AI & AI Engineering',
    'Advanced & Career Tracks',
  ]),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  status: z.enum(['draft', 'published', 'coming_soon', 'archived']).default('draft'),
  estimated_hours: z.coerce.number().min(1).max(200).default(8),
  xp_reward: z.coerce.number().int().min(50).max(5000).default(300),
  primary_language: z.enum(['python', 'javascript', 'html', 'css', 'sql', 'c', 'cpp', 'java']),
  learning_objectives: z.array(z.string().trim().min(2)).default([]),
  prerequisites: z.array(z.string().trim()).default([]),
});

const coursePatchSchema = courseCreateSchema.partial().extend({
  slug: z.string().min(2),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const db = getAdminDb();
  const courses = await getAllCoursesLive();
  const lessonSnap = db ? await db.collectionGroup('lessons').get().catch(() => null) : null;

  const enrolledByCourse = new Map<string, Set<string>>();
  const completedByCourse = new Map<string, Map<string, number>>();

  for (const d of lessonSnap?.docs ?? []) {
    const data = d.data();
    const cSlug = String(data.course_slug ?? '');
    const uid = String(data.user_id ?? '');
    if (!cSlug || !uid) continue;
    if (!enrolledByCourse.has(cSlug)) enrolledByCourse.set(cSlug, new Set());
    enrolledByCourse.get(cSlug)!.add(uid);
    if (data.status === 'completed') {
      if (!completedByCourse.has(cSlug)) completedByCourse.set(cSlug, new Map());
      const m = completedByCourse.get(cSlug)!;
      m.set(uid, (m.get(uid) ?? 0) + 1);
    }
  }

  const enriched = courses.map((c) => {
    const enrolled = enrolledByCourse.get(c.slug)?.size ?? 0;
    const completedCounts = completedByCourse.get(c.slug);
    let completedAll = 0;
    if (completedCounts && c.lessons.length > 0) {
      for (const cnt of completedCounts.values()) {
        if (cnt >= c.lessons.length) completedAll += 1;
      }
    }
    return {
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      category: c.category,
      difficulty: c.difficulty,
      status: c.status,
      estimated_hours: c.estimated_hours,
      xp_reward: c.xp_reward,
      primary_language: c.primary_language,
      learning_objectives: c.learning_objectives,
      prerequisites: c.prerequisites,
      moduleCount: c.modules.length,
      lessonCount: c.lessons.length,
      modules: c.modules,
      source: c.source ?? 'static',
      enrolledStudents: enrolled,
      completedStudents: completedAll,
      updated_at: c.updated_at ?? null,
    };
  });

  const { searchParams } = new URL(request.url);
  const { page, pageSize } = parsePaginationParams(searchParams, {
    pageSize: 50,
    maxPageSize: 100,
  });

  const paged = paginateArray(enriched, page, pageSize);
  return NextResponse.json({
    courses: paged.items,
    pagination: paged.pagination,
  });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const body = await request.json().catch(() => null);
  const parsed = courseCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid course payload.' },
      { status: 400 }
    );
  }

  const existing = await getCourseBySlugLive(parsed.data.slug);
  if (existing) {
    return NextResponse.json(
      { error: `A course with slug "${parsed.data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const payload = {
    ...parsed.data,
    deleted: false,
    completion_criteria: 'Complete all interactive lessons and automated exercises.',
    modules: [
      {
        slug: 'module-1',
        title: 'Module 1: Core Foundations',
        description: `Foundational lessons for ${parsed.data.title}`,
        sort_order: 1,
      },
    ],
    lessons: [],
    created_by: admin.uid,
    created_at: now,
    updated_at: now,
  };

  await db.collection('courses').doc(parsed.data.slug).set(payload);
  invalidateCoursesCache();

  await recordAdminAuditLog({
    actor: admin,
    action: 'course.create',
    resourceType: 'course',
    resourceId: parsed.data.slug,
    summary: `Created course "${parsed.data.title}" (${parsed.data.status})`,
    metadata: { status: parsed.data.status, category: parsed.data.category },
  });

  return NextResponse.json({ ok: true, slug: parsed.data.slug });
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const body = await request.json().catch(() => null);
  const parsed = coursePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid course update payload.' },
      { status: 400 }
    );
  }

  const existing = await getCourseBySlugLive(parsed.data.slug);
  if (!existing) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { slug, ...rest } = parsed.data;
  const docPayload =
    existing.storage_mode === 'subcollections'
      ? {
          ...rest,
          deleted: false,
          updated_at: now,
          updated_by: admin.uid,
        }
      : {
          ...existing,
          ...rest,
          deleted: false,
          updated_at: now,
          updated_by: admin.uid,
        };

  await db.collection('courses').doc(slug).set(docPayload, { merge: true });
  invalidateCoursesCache();

  await recordAdminAuditLog({
    actor: admin,
    action: 'course.update',
    resourceType: 'course',
    resourceId: slug,
    summary: `Updated course "${rest.title ?? existing.title}"${rest.status ? ` → ${rest.status}` : ''}`,
    metadata: rest,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');
  if (!slug) {
    return NextResponse.json({ error: 'Missing course slug.' }, { status: 400 });
  }

  const existing = await getCourseBySlugLive(slug);
  if (!existing) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  await db.collection('courses').doc(slug).set(
    {
      deleted: true,
      status: 'archived',
      updated_at: new Date().toISOString(),
      updated_by: admin.uid,
    },
    { merge: true }
  );
  invalidateCoursesCache();

  await recordAdminAuditLog({
    actor: admin,
    action: 'course.delete',
    resourceType: 'course',
    resourceId: slug,
    summary: `Removed/archived course "${existing.title}" (${slug})`,
  });

  return NextResponse.json({ ok: true });
}
