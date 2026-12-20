import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAdminAuditLog } from '@/lib/admin/audit';
import { requireAdminApi } from '@/lib/admin/auth';
import { getCourseBySlugLive } from '@/lib/courses/repository';
import { getAdminDb } from '@/lib/firebase/admin';
import type { LessonDefinition } from '@/types/database';

const lessonUpsertSchema = z.object({
  courseSlug: z.string().min(2),
  moduleSlug: z.string().min(1).default('module-1'),
  moduleTitle: z.string().trim().optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(160),
  concept_summary: z.string().trim().min(4).max(500),
  content_markdown: z.string().trim().min(10).max(20000),
  example_code: z.string().max(10000).default(''),
  example_explanation: z.string().max(4000).default(''),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  estimated_minutes: z.coerce.number().int().min(3).max(180).default(15),
  xp_reward: z.coerce.number().int().min(10).max(500).default(50),
  exercise_title: z.string().trim().min(2).max(160),
  exercise_prompt: z.string().trim().min(5).max(8000),
  exercise_language: z.enum(['python', 'javascript', 'html', 'css', 'sql', 'c', 'cpp', 'java']),
  starter_code: z.string().max(15000).default(''),
  solution_code: z.string().max(15000).default(''),
  solution_explanation: z.string().max(4000).default(''),
  expected_stdout: z.string().max(2000).default(''),
  hints: z.array(z.string().trim()).default([]),
  exercise_xp: z.coerce.number().int().min(10).max(500).default(40),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const courseSlug = searchParams.get('courseSlug');
  if (!courseSlug) {
    return NextResponse.json({ error: 'Missing courseSlug.' }, { status: 400 });
  }

  const course = await getCourseBySlugLive(courseSlug);
  if (!course) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  return NextResponse.json({
    course: {
      slug: course.slug,
      title: course.title,
      primary_language: course.primary_language,
      modules: course.modules,
      lessons: [...course.lessons].sort((a, b) => a.sort_order - b.sort_order),
    },
  });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const body = await request.json().catch(() => null);
  const parsed = lessonUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid lesson payload.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const course = await getCourseBySlugLive(d.courseSlug);
  if (!course) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  const modules = [...course.modules];
  if (!modules.some((m) => m.slug === d.moduleSlug)) {
    modules.push({
      slug: d.moduleSlug,
      title: d.moduleTitle || d.moduleSlug,
      description: '',
      sort_order: modules.length + 1,
    });
  }

  const lessons = [...course.lessons];
  const existingIdx = lessons.findIndex((l) => l.slug === d.slug);
  const sortOrder = existingIdx >= 0 ? lessons[existingIdx].sort_order : lessons.length + 1;

  const newLesson: LessonDefinition = {
    slug: d.slug,
    module_slug: d.moduleSlug,
    title: d.title,
    concept_summary: d.concept_summary,
    content_markdown: d.content_markdown,
    example_code: d.example_code,
    example_explanation: d.example_explanation,
    difficulty: d.difficulty,
    estimated_minutes: d.estimated_minutes,
    xp_reward: d.xp_reward,
    sort_order: sortOrder,
    exercise: {
      id: `${d.courseSlug}-${d.slug}-ex`,
      title: d.exercise_title,
      prompt_markdown: d.exercise_prompt,
      language: d.exercise_language,
      starter_code: d.starter_code,
      solution_code: d.solution_code,
      solution_explanation: d.solution_explanation,
      hints: d.hints,
      xp_reward: d.exercise_xp,
      test_cases: d.expected_stdout.trim()
        ? [
            {
              id: `${d.slug}-tc-1`,
              label: `Output contains "${d.expected_stdout.trim()}"`,
              test_type: 'stdout_contains',
              input_data: '',
              expected_output: d.expected_stdout.trim(),
            },
          ]
        : [
            {
              id: `${d.slug}-tc-1`,
              label: 'Program produces output without errors',
              test_type: 'stdout_contains',
              input_data: '',
              expected_output: '',
            },
          ],
    },
  };

  if (existingIdx >= 0) {
    lessons[existingIdx] = { ...lessons[existingIdx], ...newLesson };
  } else {
    lessons.push(newLesson);
  }

  const now = new Date().toISOString();
  if (course.storage_mode === 'subcollections') {
    const courseRef = db.collection('courses').doc(course.slug);
    const modMeta = modules.find((m) => m.slug === d.moduleSlug)!;
    await courseRef.collection('modules').doc(d.moduleSlug).set(
      {
        ...modMeta,
        updated_at: now,
      },
      { merge: true }
    );
    await courseRef
      .collection('modules')
      .doc(d.moduleSlug)
      .collection('lessons')
      .doc(d.slug)
      .set(
        {
          ...newLesson,
          updated_at: now,
        },
        { merge: true }
      );
    await courseRef.set(
      {
        module_count: modules.length,
        lesson_count: lessons.length,
        updated_at: now,
        updated_by: admin.uid,
      },
      { merge: true }
    );
  } else {
    await db
      .collection('courses')
      .doc(course.slug)
      .set(
        {
          ...course,
          modules,
          lessons,
          updated_at: now,
          updated_by: admin.uid,
        },
        { merge: true }
      );
  }

  await recordAdminAuditLog({
    actor: admin,
    action: existingIdx >= 0 ? 'lesson.update' : 'lesson.create',
    resourceType: 'lesson',
    resourceId: `${course.slug}/${d.slug}`,
    summary: `${existingIdx >= 0 ? 'Updated' : 'Created'} lesson "${d.title}" in ${course.title}`,
  });

  return NextResponse.json({ ok: true, lesson: newLesson });
}

export async function DELETE(request: Request) {
  const { admin, errorResponse } = await requireAdminApi(request);
  if (errorResponse || !admin) return errorResponse!;

  const db = getAdminDb()!;
  const { searchParams } = new URL(request.url);
  const courseSlug = searchParams.get('courseSlug');
  const lessonSlug = searchParams.get('lessonSlug');

  if (!courseSlug || !lessonSlug) {
    return NextResponse.json({ error: 'Missing courseSlug or lessonSlug.' }, { status: 400 });
  }

  const course = await getCourseBySlugLive(courseSlug);
  if (!course) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  const nextLessons = course.lessons.filter((l) => l.slug !== lessonSlug);
  const targetLesson = course.lessons.find((l) => l.slug === lessonSlug);
  const now = new Date().toISOString();

  if (course.storage_mode === 'subcollections') {
    const courseRef = db.collection('courses').doc(course.slug);
    if (targetLesson) {
      await courseRef
        .collection('modules')
        .doc(targetLesson.module_slug)
        .collection('lessons')
        .doc(lessonSlug)
        .delete()
        .catch(() => {});
    }
    await courseRef.set(
      {
        lesson_count: nextLessons.length,
        updated_at: now,
        updated_by: admin.uid,
      },
      { merge: true }
    );
  } else {
    await db
      .collection('courses')
      .doc(course.slug)
      .set(
        {
          ...course,
          lessons: nextLessons,
          updated_at: now,
          updated_by: admin.uid,
        },
        { merge: true }
      );
  }

  await recordAdminAuditLog({
    actor: admin,
    action: 'lesson.delete',
    resourceType: 'lesson',
    resourceId: `${courseSlug}/${lessonSlug}`,
    summary: `Deleted lesson "${lessonSlug}" from ${course.title}`,
  });

  return NextResponse.json({ ok: true });
}
