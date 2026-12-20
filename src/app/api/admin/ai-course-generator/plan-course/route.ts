import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/auth';
import {
  chunkAnalysisResultSchema,
  courseGenerationConfigSchema,
} from '@/lib/ai/course-generator-schemas';
import { planCourseFromAnalyses } from '@/lib/ai/course-planner';
import { getCourseBySlugLive } from '@/lib/courses/repository';

const planCourseRequestSchema = z.object({
  config: courseGenerationConfigSchema,
  analyses: z.array(chunkAnalysisResultSchema).min(1).max(200),
  totalPages: z.coerce.number().int().min(1).max(5000),
  pdfFileName: z.string().trim().min(1).max(260),
});

export async function POST(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = planCourseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid course planning payload.' },
      { status: 400 }
    );
  }

  try {
    const blueprint = await planCourseFromAnalyses(parsed.data);

    // Ensure suggested course slug won't accidentally collide with an existing course
    let candidateSlug = blueprint.slug;
    let suffix = 2;
    while (await getCourseBySlugLive(candidateSlug)) {
      candidateSlug = `${blueprint.slug}-${suffix}`;
      suffix += 1;
      if (suffix > 20) break;
    }

    return NextResponse.json({
      ok: true,
      blueprint: {
        ...blueprint,
        slug: candidateSlug,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to plan course syllabus.' },
      { status: 502 }
    );
  }
}
