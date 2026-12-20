import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import {
  publishGeneratedCourseSchema,
  validateGeneratedCourse,
} from '@/lib/ai/course-generator-schemas';
import {
  getCourseBySlugLive,
  saveCourseWithSubcollections,
} from '@/lib/courses/repository';
import { getAdminDb } from '@/lib/firebase/admin';

const publishRequestSchema = publishGeneratedCourseSchema.extend({
  overwriteExisting: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = publishRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid publish payload.' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const validation = validateGeneratedCourse({
    modules: data.modules,
    lessons: data.lessons,
  });

  if (!validation.valid) {
    return NextResponse.json(
      {
        error:
          validation.issues.find((i) => i.severity === 'error')?.message ||
          'Course failed pre-publish validation.',
        issues: validation.issues,
      },
      { status: 400 }
    );
  }

  const existing = await getCourseBySlugLive(data.slug);
  if (existing && !data.overwriteExisting) {
    return NextResponse.json(
      {
        error: `A course with slug "${data.slug}" already exists. Change the slug or enable overwrite.`,
        duplicate: true,
      },
      { status: 409 }
    );
  }

  try {
    await saveCourseWithSubcollections({
      course: {
        slug: data.slug,
        title: data.title,
        subtitle: data.subtitle,
        description: data.description,
        category: data.category,
        difficulty: data.difficulty,
        status: data.status,
        estimated_hours: data.estimated_hours,
        xp_reward: data.xp_reward,
        prerequisites: data.prerequisites,
        learning_objectives: data.learning_objectives,
        completion_criteria: 'Complete all interactive lessons and automated exercises.',
        primary_language: data.primary_language,
      },
      modules: data.modules.map((m, idx) => ({ ...m, sort_order: m.sort_order || idx + 1 })),
      lessons: data.lessons.map((l, idx) => ({ ...l, sort_order: l.sort_order || idx + 1 })),
      actorUid: admin.uid,
      sourcePdfName: data.source_pdf_name,
      sourcePageCount: data.source_page_count,
      unreadablePages: data.unreadable_pages,
    });

    if (data.jobId) {
      await db
        .collection('ai_course_jobs')
        .doc(data.jobId)
        .set(
          {
            status: 'completed',
            stage: 'complete',
            course_slug: data.slug,
            course_status: data.status,
            modules_generated: data.modules.length,
            lessons_generated: data.lessons.length,
            updated_at: new Date().toISOString(),
          },
          { merge: true }
        )
        .catch(() => {});
    }

    await recordAdminAuditLog({
      actor: admin,
      action: 'ai.course_generate_save',
      resourceType: 'course',
      resourceId: data.slug,
      summary: `AI-generated course "${data.title}" saved as ${data.status} (${data.modules.length} modules, ${data.lessons.length} lessons)`,
      metadata: {
        sourcePdf: data.source_pdf_name,
        sourcePages: data.source_page_count,
        status: data.status,
      },
    });

    return NextResponse.json({
      ok: true,
      slug: data.slug,
      status: data.status,
      warnings: validation.issues.filter((i) => i.severity === 'warning'),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save generated course.' },
      { status: 500 }
    );
  }
}
