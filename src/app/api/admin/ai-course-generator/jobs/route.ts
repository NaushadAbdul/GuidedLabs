import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { enqueueBackgroundJob } from '@/lib/queue/job-queue';

const jobUpsertSchema = z.object({
  jobId: z.string().trim().min(4).max(120),
  fileName: z.string().trim().min(1).max(260),
  totalPages: z.coerce.number().int().min(0),
  pagesProcessed: z.coerce.number().int().min(0).default(0),
  modulesGenerated: z.coerce.number().int().min(0).default(0),
  lessonsGenerated: z.coerce.number().int().min(0).default(0),
  failedOperations: z.coerce.number().int().min(0).default(0),
  status: z.enum(['processing', 'completed', 'partial', 'failed', 'cancelled']),
  stage: z.string().trim().min(1).max(80),
  errorMessage: z.string().max(600).optional(),
  courseSlug: z.string().max(100).optional(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ jobs: [] });
  }

  const [snap, coursesSnap] = await Promise.all([
    db
      .collection('ai_course_jobs')
      .orderBy('updated_at', 'desc')
      .limit(15)
      .get()
      .catch(() => null),
    db.collection('courses').get().catch(() => null),
  ]);

  const courseBySlug = new Map<string, { slug: string; title: string; status: string; deleted: boolean }>();
  const courseByPdfName = new Map<string, { slug: string; title: string; status: string; deleted: boolean }>();

  for (const cDoc of coursesSnap?.docs ?? []) {
    const cData = cDoc.data();
    const entry = {
      slug: cDoc.id,
      title: String(cData.title ?? cDoc.id),
      status: String(cData.status ?? 'draft'),
      deleted: Boolean(cData.deleted),
    };
    courseBySlug.set(cDoc.id, entry);
    const pdfName = typeof cData.source_pdf_name === 'string' ? cData.source_pdf_name : '';
    if (pdfName && !entry.deleted) {
      courseByPdfName.set(pdfName, entry);
    }
  }

  const jobs = (snap?.docs ?? []).map((d) => {
    const data = d.data();
    const rawSlug = typeof data.course_slug === 'string' ? data.course_slug : '';
    const fileName = String(data.file_name ?? '');
    const matched =
      (rawSlug ? courseBySlug.get(rawSlug) : undefined) ??
      (fileName ? courseByPdfName.get(fileName) : undefined);

    return {
      id: d.id,
      ...data,
      course_slug: rawSlug || matched?.slug || undefined,
      course_title: matched?.title,
      course_status: matched?.status,
      course_exists: Boolean(matched && !matched.deleted),
    };
  });

  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  if (body && typeof body === 'object' && (body as { mode?: string }).mode === 'enqueue') {
    const raw = body as { type?: string; payload?: Record<string, unknown> };
    const jobType =
      raw.type === 'analytics_rollup' || raw.type === 'nightly_backup'
        ? raw.type
        : 'pdf_course_generation';
    const queued = await enqueueBackgroundJob({
      type: jobType,
      payload: raw.payload ?? {},
      requestedBy: admin.email,
    });
    return NextResponse.json({ ok: true, ...queued }, { status: 202 });
  }

  const parsed = jobUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid job payload.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date().toISOString();
  const ref = db.collection('ai_course_jobs').doc(d.jobId);
  const existing = await ref.get();

  await ref.set(
    {
      file_name: d.fileName,
      total_pages: d.totalPages,
      pages_processed: d.pagesProcessed,
      modules_generated: d.modulesGenerated,
      lessons_generated: d.lessonsGenerated,
      failed_operations: d.failedOperations,
      status: d.status,
      stage: d.stage,
      ...(d.errorMessage ? { error_message: d.errorMessage } : {}),
      ...(d.courseSlug ? { course_slug: d.courseSlug } : {}),
      created_by: existing.exists ? existing.data()?.created_by ?? admin.email : admin.email,
      created_at: existing.exists ? existing.data()?.created_at ?? now : now,
      updated_at: now,
    },
    { merge: true }
  );

  return NextResponse.json({ ok: true, jobId: d.jobId });
}

export async function DELETE(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId')?.trim();
  const courseSlugParam = searchParams.get('courseSlug')?.trim();
  const deleteCourse = searchParams.get('deleteCourse') === 'true';

  if (!jobId) {
    return NextResponse.json({ error: 'Missing jobId parameter.' }, { status: 400 });
  }

  const jobRef = db.collection('ai_course_jobs').doc(jobId);
  const jobSnap = await jobRef.get();
  const jobCourseSlug =
    courseSlugParam ||
    (jobSnap.exists && typeof jobSnap.data()?.course_slug === 'string'
      ? String(jobSnap.data()!.course_slug)
      : '');

  let deletedCourseSlug: string | null = null;

  if (deleteCourse && jobCourseSlug) {
    const courseRef = db.collection('courses').doc(jobCourseSlug);
    const courseSnap = await courseRef.get();
    if (courseSnap.exists) {
      const modulesSnap = await courseRef.collection('modules').get();
      const deleteRefs: FirebaseFirestore.DocumentReference[] = [];
      for (const mDoc of modulesSnap.docs) {
        const lessonsSnap = await mDoc.ref.collection('lessons').get();
        for (const lDoc of lessonsSnap.docs) {
          deleteRefs.push(lDoc.ref);
        }
        deleteRefs.push(mDoc.ref);
      }
      for (let i = 0; i < deleteRefs.length; i += 400) {
        const batch = db.batch();
        for (const r of deleteRefs.slice(i, i + 400)) {
          batch.delete(r);
        }
        await batch.commit();
      }

      const courseTitle = String(courseSnap.data()?.title ?? jobCourseSlug);
      await courseRef.set(
        {
          deleted: true,
          status: 'archived',
          updated_at: new Date().toISOString(),
          updated_by: admin.uid,
        },
        { merge: true }
      );
      deletedCourseSlug = jobCourseSlug;

      await recordAdminAuditLog({
        actor: admin,
        action: 'course.delete',
        resourceType: 'course',
        resourceId: jobCourseSlug,
        summary: `Deleted AI-generated course "${courseTitle}" (${jobCourseSlug}) from AI Control Centre`,
      });
    }
  }

  await jobRef.delete().catch(() => {});

  return NextResponse.json({
    ok: true,
    deletedJobId: jobId,
    deletedCourseSlug,
  });
}
