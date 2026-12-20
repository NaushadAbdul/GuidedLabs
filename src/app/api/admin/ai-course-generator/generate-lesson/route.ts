import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/auth';
import {
  chunkAnalysisResultSchema,
  plannedLessonSchema,
  SUPPORTED_LANGUAGES,
  validateGeneratedCourse,
} from '@/lib/ai/course-generator-schemas';
import { generateSingleLesson } from '@/lib/ai/lesson-generator';

const generateLessonRequestSchema = z.object({
  courseSlug: z.string().trim().min(2).max(100),
  courseTitle: z.string().trim().min(2).max(160),
  language: z.enum(SUPPORTED_LANGUAGES),
  lessonPlan: plannedLessonSchema,
  sortOrder: z.coerce.number().int().min(1),
  sourceExcerpts: z.string().max(30000).default(''),
  relevantAnalyses: z.array(chunkAnalysisResultSchema).max(15).default([]),
});

export async function POST(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = generateLessonRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid lesson generation payload.' },
      { status: 400 }
    );
  }

  try {
    const lesson = await generateSingleLesson(parsed.data);
    const validation = validateGeneratedCourse({
      modules: [
        {
          slug: lesson.module_slug,
          title: lesson.module_slug,
          description: '',
          sort_order: 1,
        },
      ],
      lessons: [lesson],
    });

    if (!validation.valid) {
      return NextResponse.json(
        {
          error:
            validation.issues.find((i) => i.severity === 'error')?.message ||
            'Generated lesson failed quality validation.',
          issues: validation.issues,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      lesson,
      warnings: validation.issues.filter((i) => i.severity === 'warning'),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate lesson content.' },
      { status: 502 }
    );
  }
}
