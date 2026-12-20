import {
  generatedLessonPayloadSchema,
  type ChunkAnalysisResult,
  type PlannedLessonSpec,
} from '@/lib/ai/course-generator-schemas';
import { generateStructuredJson } from '@/lib/ai/gemini-client';
import type { LessonDefinition, SupportedLanguage } from '@/types/database';

export async function generateSingleLesson(params: {
  courseSlug: string;
  courseTitle: string;
  language: SupportedLanguage;
  lessonPlan: PlannedLessonSpec;
  sortOrder: number;
  sourceExcerpts: string;
  relevantAnalyses: ChunkAnalysisResult[];
}): Promise<LessonDefinition> {
  const {
    courseSlug,
    courseTitle,
    language,
    lessonPlan,
    sortOrder,
    sourceExcerpts,
    relevantAnalyses,
  } = params;

  const analysisContext = relevantAnalyses
    .map(
      (a) =>
        `Pages ${a.startPage}-${a.endPage}: ${a.summary}\nDefinitions: ${a.definitions
          .map((d) => `${d.term}: ${d.definition}`)
          .join('; ')}\nFormulas: ${a.formulas.join('; ')}\nExamples: ${a.practicalExamples.join('; ')}`
    )
    .join('\n\n');

  const systemInstruction = `You are an expert Computer Science & Programming Instructor creating a complete, beginner-accessible yet deeply rigorous interactive lesson for Amrita Sai CodeQuest.
Rules:
1. Transform the PDF source material into structured teaching content — do NOT merely paste a raw summary.
2. Explain every concept starting from first principles so a beginner can follow effortlessly, while staying technically accurate.
3. Never invent facts, formulas, or syntax that contradict the PDF source. When you add clarifying examples or real-world analogies beyond the source text, clearly label them in your explanation (e.g., "[Clarifying Example]").
4. All code examples, starter_code, and solution_code must be valid, runnable ${language} code (for Java, always use "public class Main" with "public static void main(String[] args)"; for Python, avoid blocking input() inside graded solution_code unless necessary, so automated stdout checks work cleanly).
5. Ensure quick_quiz has 3–4 multiple-choice questions where every correctIndex (0-based) strictly points to the right option in options[].
6. Ensure expected_stdout matches what solution_code actually prints to stdout.
7. Output strictly valid RFC-8259 JSON with properly escaped quotes and newlines. Keep content_markdown clear and focused (350–800 words) so the JSON never truncates.`;

  const prompt = `Course: ${courseTitle} (${language})
Module: ${lessonPlan.module_slug}
Lesson Title: ${lessonPlan.title}
Level Tier: ${lessonPlan.levelTier} (${lessonPlan.difficulty})
Target Topics: ${lessonPlan.key_topics.join(', ')}
Source Pages: ${lessonPlan.source_pages.join(', ')}

Return ONE JSON object with these exact keys:
{
  "title": "${lessonPlan.title}",
  "concept_summary": "1-2 clear sentences introducing the lesson",
  "content_markdown": "Rich structured markdown lesson covering: short introduction, beginner-level conceptual breakdown, technical details/formulas from the PDF, practical examples, and a crisp recap",
  "example_code": "Complete runnable ${language} worked example",
  "example_explanation": "Clear explanation of what the worked example demonstrates",
  "difficulty": "${lessonPlan.difficulty}",
  "estimated_minutes": ${lessonPlan.estimated_minutes},
  "xp_reward": 50,
  "source_pages": ${JSON.stringify(lessonPlan.source_pages)},
  "what_you_will_learn": ["3-5 measurable learning objectives"],
  "simple_explanation": "Plain-English beginner explanation from scratch",
  "real_life_example": {
    "scenario": "Short relatable scenario title",
    "story": "How this concept works in a real-world system or everyday analogy",
    "code_connection": "How that scenario maps directly to the ${language} code"
  },
  "real_world_applications": ["2-4 practical real-world engineering uses"],
  "code_walkthrough": [
    { "line": "exact code line from example_code", "explanation": "what this line does step-by-step" }
  ],
  "common_mistakes": [
    { "wrong": "common beginner mistake", "why": "why it fails", "fix": "corrected code or rule" }
  ],
  "practice_questions": ["2-3 short practice prompts for self-study"],
  "quick_quiz": [
    {
      "id": "q1",
      "prompt": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this option is correct"
    }
  ],
  "summary_points": ["3-5 key takeaways"],
  "exercise_title": "Hands-On Lab Title",
  "exercise_prompt": "Clear step-by-step coding task prompt telling the student what to print/implement",
  "starter_code": "Starter code template in ${language}",
  "solution_code": "Complete working ${language} solution code",
  "solution_explanation": "Why the solution works",
  "hints": ["Hint 1", "Hint 2"],
  "expected_stdout": "Exact key output string printed by solution_code",
  "exercise_xp": 40
}

<source_analysis>
${analysisContext.slice(0, 12000)}
</source_analysis>

<source_pdf_pages>
${sourceExcerpts.slice(0, 18000)}
</source_pdf_pages>`;

  const payload = await generateStructuredJson({
    prompt,
    systemInstruction,
    schema: generatedLessonPayloadSchema,
    maxOutputTokens: 7000,
    temperature: 0.25,
    retries: 2,
  });

  const normalizedQuizzes = payload.quick_quiz.map((q, idx) => ({
    ...q,
    id: q.id || `${lessonPlan.slug}-q-${idx + 1}`,
    correctIndex: Math.min(Math.max(0, q.correctIndex), Math.max(0, q.options.length - 1)),
  }));

  const expectedOut = payload.expected_stdout.trim();

  return {
    slug: lessonPlan.slug,
    module_slug: lessonPlan.module_slug,
    title: payload.title,
    concept_summary: payload.concept_summary,
    content_markdown: payload.content_markdown,
    example_code: payload.example_code,
    example_explanation: payload.example_explanation,
    difficulty: payload.difficulty,
    estimated_minutes: payload.estimated_minutes,
    xp_reward: payload.xp_reward,
    sort_order: sortOrder,
    source_pages:
      payload.source_pages.length > 0 ? payload.source_pages : lessonPlan.source_pages,
    level_tier: lessonPlan.levelTier,
    exercise: {
      id: `${courseSlug}-${lessonPlan.slug}-ex`,
      title: payload.exercise_title,
      prompt_markdown: payload.exercise_prompt,
      language,
      starter_code: payload.starter_code,
      solution_code: payload.solution_code,
      solution_explanation: payload.solution_explanation,
      hints: payload.hints,
      xp_reward: payload.exercise_xp,
      test_cases: expectedOut
        ? [
            {
              id: `${lessonPlan.slug}-tc-1`,
              label: `Output includes "${expectedOut.slice(0, 60)}"`,
              test_type: 'stdout_contains',
              input_data: '',
              expected_output: expectedOut,
            },
          ]
        : [
            {
              id: `${lessonPlan.slug}-tc-1`,
              label: 'Program runs and produces output',
              test_type: 'stdout_contains',
              input_data: '',
              expected_output: '',
            },
          ],
    },
    pedagogy: {
      source_reference: `PDF Pages ${lessonPlan.source_pages.join(', ')}`,
      what_you_will_learn: payload.what_you_will_learn,
      simple_explanation: payload.simple_explanation,
      real_life_example: payload.real_life_example,
      real_world_applications: payload.real_world_applications,
      code_walkthrough: payload.code_walkthrough,
      expected_output: expectedOut || '(Run code to view output)',
      suggested_modifications: payload.practice_questions,
      common_mistakes: payload.common_mistakes,
      quick_quiz: normalizedQuizzes,
      practice_questions: payload.practice_questions,
      challenge_problem: {
        title: `Apply ${payload.title}`,
        prompt: payload.practice_questions[0] || payload.exercise_prompt,
        starter_code: payload.starter_code,
        expected_hint: payload.hints[0] || 'Break the problem into small steps.',
      },
      summary_points: payload.summary_points,
    },
  };
}
