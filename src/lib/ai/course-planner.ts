import {
  plannedCourseBlueprintSchema,
  slugifyIdentifier,
  type ChunkAnalysisResult,
  type CourseGenerationConfig,
  type PlannedCourseBlueprint,
} from '@/lib/ai/course-generator-schemas';
import { generateStructuredJson } from '@/lib/ai/gemini-client';

export async function planCourseFromAnalyses(params: {
  config: CourseGenerationConfig;
  analyses: ChunkAnalysisResult[];
  totalPages: number;
  pdfFileName: string;
}): Promise<PlannedCourseBlueprint> {
  const { config, analyses, totalPages, pdfFileName } = params;

  const digest = analyses
    .map((a) => {
      const defs = a.definitions
        .slice(0, 4)
        .map((d) => `${d.term}: ${d.definition}`)
        .join('; ');
      return [
        `Pages ${a.startPage}-${a.endPage} [${a.difficultyLevel}]:`,
        `Topics: ${a.mainTopics.join(', ')}`,
        a.subtopics.length ? `Subtopics: ${a.subtopics.slice(0, 8).join(', ')}` : '',
        a.importantConcepts.length ? `Concepts: ${a.importantConcepts.slice(0, 8).join(', ')}` : '',
        defs ? `Definitions: ${defs}` : '',
        a.codeSnippets.length
          ? `Code snippets: ${a.codeSnippets.map((c) => c.title).join(', ')}`
          : '',
        `Summary: ${a.summary}`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  const systemInstruction = `You are a Master Curriculum Architect designing a complete Basic-to-Advanced coding & technology course from an analyzed educational PDF.
Rules:
1. Organize the course progressively into 3 clear tiers across modules:
   - Level 1 – Basic (fundamentals, terminology, introduction, prerequisites)
   - Level 2 – Intermediate (core concepts, practical applications, problem-solving, examples)
   - Level 3 – Advanced (complex concepts, real-world applications, advanced implementation, projects/challenges)
2. Every module slug and lesson slug must be unique lowercase kebab-case (a-z, 0-9, hyphens only).
3. Every lesson's module_slug MUST match one of the modules[].slug values.
4. Every lesson MUST cite accurate source_pages (integers between 1 and ${totalPages}) from the analyzed chunks where that topic appears.
5. ${
    config.allowAdaptiveStructure
      ? `Target around ${config.targetModules} modules and ${config.targetLessons} lessons, adjusting sensibly to fit the actual depth and breadth of the PDF content.`
      : `Create ${config.targetModules} modules and approximately ${config.targetLessons} lessons.`
  }
6. Never invent topics that have zero basis in the PDF summaries.`;

  const suggestedSlug = slugifyIdentifier(config.title, 'ai-generated-course');

  const prompt = `PDF File: ${pdfFileName} (${totalPages} pages)
Course Configuration:
- Requested Title: ${config.title}
- Suggested Course Slug: ${suggestedSlug}
- Category: ${config.category}
- Primary Language: ${config.primary_language}
- Target Student Starting Level: ${config.targetStudentLevel}
- Admin Description Hint: ${config.description || '(derive a clear, accurate description from the PDF)'}
- Target Modules: ~${config.targetModules}
- Target Lessons: ~${config.targetLessons}

Return ONE JSON object with this exact shape:
{
  "slug": "${suggestedSlug}",
  "title": "${config.title}",
  "subtitle": "concise 6-14 word tagline",
  "description": "2-3 sentence overview of what the student will master from Basic to Advanced",
  "category": "${config.category}",
  "difficulty": "${config.targetStudentLevel}",
  "primary_language": "${config.primary_language}",
  "estimated_hours": 12,
  "xp_reward": 500,
  "prerequisites": ["string"],
  "learning_objectives": ["string"],
  "modules": [
    {
      "slug": "module-1-foundations",
      "title": "Module 1: ...",
      "description": "string",
      "difficulty": "beginner" | "intermediate" | "advanced",
      "levelTier": "basic" | "intermediate" | "advanced",
      "estimated_hours": 2,
      "sort_order": 1
    }
  ],
  "lessons": [
    {
      "slug": "unique-lesson-slug",
      "module_slug": "module-1-foundations",
      "title": "Lesson Title",
      "description": "1-2 sentence lesson scope",
      "difficulty": "beginner" | "intermediate" | "advanced",
      "levelTier": "basic" | "intermediate" | "advanced",
      "estimated_minutes": 20,
      "source_pages": [1, 2, 3],
      "key_topics": ["topic1", "topic2"]
    }
  ]
}

<chunk_analyses>
${digest.slice(0, 60000)}
</chunk_analyses>`;

  const plan = await generateStructuredJson({
    prompt,
    systemInstruction,
    schema: plannedCourseBlueprintSchema,
    maxOutputTokens: 7500,
    temperature: 0.25,
    retries: 2,
  });

  // Deduplicate module & lesson slugs and guarantee valid module_slug references
  const seenModuleSlugs = new Set<string>();
  const cleanModules = plan.modules.map((m, idx) => {
    let s = m.slug;
    if (seenModuleSlugs.has(s)) s = `${s}-${idx + 1}`;
    seenModuleSlugs.add(s);
    return { ...m, slug: s, sort_order: idx + 1 };
  });

  const validModuleSlugSet = new Set(cleanModules.map((m) => m.slug));
  const fallbackModuleSlug = cleanModules[0]?.slug ?? 'module-1';
  const seenLessonSlugs = new Set<string>();

  const cleanLessons = plan.lessons.map((l, idx) => {
    let s = l.slug;
    if (seenLessonSlugs.has(s)) s = `${s}-${idx + 1}`;
    seenLessonSlugs.add(s);
    const modSlug = validModuleSlugSet.has(l.module_slug) ? l.module_slug : fallbackModuleSlug;
    const clampedPages = Array.from(
      new Set(l.source_pages.filter((p) => p >= 1 && p <= totalPages))
    );
    return {
      ...l,
      slug: s,
      module_slug: modSlug,
      source_pages: clampedPages.length > 0 ? clampedPages : [1],
    };
  });

  return {
    ...plan,
    modules: cleanModules,
    lessons: cleanLessons,
  };
}
