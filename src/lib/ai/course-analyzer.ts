import {
  chunkAnalysisResultSchema,
  type ChunkAnalysisResult,
} from '@/lib/ai/course-generator-schemas';
import { generateStructuredJson } from '@/lib/ai/gemini-client';

export async function analyzePdfChunk(params: {
  chunkIndex: number;
  startPage: number;
  endPage: number;
  text: string;
  headings: string[];
  subjectHint?: string;
}): Promise<ChunkAnalysisResult> {
  const systemInstruction = `You are a Principal Curriculum Analyst and Technical Educator.
Analyze the provided educational PDF chunk (pages ${params.startPage} to ${params.endPage}).
Extract structured syllabus intelligence strictly grounded in the provided pages.
Never invent formulas, syntax, or facts that contradict the source text.
Return valid JSON matching the exact requested shape.`;

  const prompt = `Subject / Language Context: ${params.subjectHint || 'Programming / Computer Science'}
Chunk Index: ${params.chunkIndex}
Page Range: ${params.startPage} - ${params.endPage}
Detected Headings: ${params.headings.length ? params.headings.join(' | ') : 'None detected'}

Return a single JSON object with these exact keys:
{
  "chunkIndex": ${params.chunkIndex},
  "startPage": ${params.startPage},
  "endPage": ${params.endPage},
  "mainTopics": ["string"],
  "subtopics": ["string"],
  "importantConcepts": ["string"],
  "definitions": [{ "term": "string", "definition": "string" }],
  "formulas": ["string"],
  "practicalExamples": ["string"],
  "codeSnippets": [{ "title": "string", "code": "string" }],
  "prerequisites": ["string"],
  "difficultyLevel": "beginner" | "intermediate" | "advanced",
  "learningOutcomes": ["string"],
  "summary": "string (concise 100-300 word technical summary preserving key concepts from pages ${params.startPage}-${params.endPage})"
}

<pdf_chunk_pages_${params.startPage}_to_${params.endPage}>
${params.text.slice(0, 28000)}
</pdf_chunk_pages_${params.startPage}_to_${params.endPage}>`;

  return await generateStructuredJson({
    prompt,
    systemInstruction,
    schema: chunkAnalysisResultSchema,
    maxOutputTokens: 4500,
    temperature: 0.2,
    retries: 2,
  });
}
