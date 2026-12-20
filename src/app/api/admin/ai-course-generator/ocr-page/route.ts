import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/admin/auth';
import { extractTextWithGeminiVision } from '@/lib/ai/gemini-client';

const ocrSchema = z.object({
  pageNumber: z.coerce.number().int().min(1).max(3000),
  imageDataUrl: z.string().min(40).max(5_000_000),
});

export async function POST(request: Request) {
  const { errorResponse } = await requireAdminApi(request);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = ocrSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid OCR page payload.' },
      { status: 400 }
    );
  }

  try {
    const mimeMatch = parsed.data.imageDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,/);
    const mimeType = mimeMatch?.[1] || 'image/jpeg';
    const result = await extractTextWithGeminiVision({
      base64Png: parsed.data.imageDataUrl,
      pageNumber: parsed.data.pageNumber,
      mimeType,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Vision OCR failed for page.' },
      { status: 500 }
    );
  }
}
