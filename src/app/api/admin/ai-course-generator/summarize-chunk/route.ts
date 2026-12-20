import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/auth';
import { analyzePdfChunk } from '@/lib/ai/course-analyzer';

const summarizeChunkSchema = z.object({
  chunkIndex: z.coerce.number().int().min(0),
  startPage: z.coerce.number().int().min(1),
  endPage: z.coerce.number().int().min(1),
  text: z.string().trim().min(1).max(40000),
  headings: z.array(z.string()).max(30).default([]),
  subjectHint: z.string().trim().max(160).optional(),
});

export async function POST(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = summarizeChunkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid PDF chunk payload.' },
      { status: 400 }
    );
  }

  try {
    const analysis = await analyzePdfChunk(parsed.data);
    return NextResponse.json({ ok: true, analysis });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Chunk analysis failed.' },
      { status: 502 }
    );
  }
}
