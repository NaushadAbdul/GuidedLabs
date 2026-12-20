import { z } from 'zod';
import type {
  CourseDefinition,
  CourseModuleDefinition,
  LessonDefinition,
} from '@/types/database';

export const COURSE_CATEGORIES = [
  'Programming Fundamentals',
  'Web Development',
  'Databases & Developer Tools',
  'Data Science & Machine Learning',
  'Generative AI & AI Engineering',
  'Advanced & Career Tracks',
] as const;

export const SUPPORTED_LANGUAGES = [
  'python',
  'javascript',
  'html',
  'css',
  'sql',
  'c',
  'cpp',
  'java',
] as const;

export function slugifyIdentifier(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return cleaned || fallback;
}

export const courseGenerationConfigSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.enum(COURSE_CATEGORIES).default('Programming Fundamentals'),
  primary_language: z.enum(SUPPORTED_LANGUAGES).default('java'),
  description: z.string().trim().max(2000).optional().default(''),
  targetModules: z.coerce.number().int().min(2).max(20).default(10),
  targetLessons: z.coerce.number().int().min(3).max(40).default(20),
  targetStudentLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  status: z.enum(['draft', 'published']).default('draft'),
  allowAdaptiveStructure: z.boolean().default(true),
});

export type CourseGenerationConfig = z.infer<typeof courseGenerationConfigSchema>;

export const chunkAnalysisResultSchema = z.object({
  chunkIndex: z.coerce.number().int().min(0),
  startPage: z.coerce.number().int().min(1),
  endPage: z.coerce.number().int().min(1),
  mainTopics: z.array(z.string().trim().min(1)).min(1).max(15),
  subtopics: z.array(z.string().trim().min(1)).max(25).default([]),
  importantConcepts: z.array(z.string().trim().min(1)).max(20).default([]),
  definitions: z
    .array(
      z.object({
        term: z.string().trim().min(1),
        definition: z.string().trim().min(1),
      })
    )
    .max(15)
    .default([]),
  formulas: z.array(z.string().trim().min(1)).max(12).default([]),
  practicalExamples: z.array(z.string().trim().min(1)).max(12).default([]),
  codeSnippets: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        code: z.string().trim().min(1),
      })
    )
    .max(10)
    .default([]),
  prerequisites: z.array(z.string().trim().min(1)).max(10).default([]),
  difficultyLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  learningOutcomes: z.array(z.string().trim().min(1)).max(12).default([]),
  summary: z.string().trim().min(10).max(2500),
});

export type ChunkAnalysisResult = z.infer<typeof chunkAnalysisResultSchema>;

export const plannedModuleSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .transform((v) => slugifyIdentifier(v, 'module')),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(4).max(600),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  levelTier: z.enum(['basic', 'intermediate', 'advanced']),
  estimated_hours: z.coerce.number().min(0.5).max(40).default(2),
  sort_order: z.coerce.number().int().min(1),
});

export type PlannedModuleSpec = z.infer<typeof plannedModuleSchema>;

export const plannedLessonSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(90)
    .transform((v) => slugifyIdentifier(v, 'lesson')),
  module_slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .transform((v) => slugifyIdentifier(v, 'module')),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(4).max(500),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  levelTier: z.enum(['basic', 'intermediate', 'advanced']),
  estimated_minutes: z.coerce.number().int().min(5).max(120).default(20),
  source_pages: z.array(z.coerce.number().int().min(1)).min(1).max(60),
  key_topics: z.array(z.string().trim().min(1)).min(1).max(10),
});

export type PlannedLessonSpec = z.infer<typeof plannedLessonSchema>;

export const plannedCourseBlueprintSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .transform((v) => slugifyIdentifier(v, 'generated-course')),
  title: z.string().trim().min(3).max(140),
  subtitle: z.string().trim().min(4).max(220),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(COURSE_CATEGORIES),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  primary_language: z.enum(SUPPORTED_LANGUAGES),
  estimated_hours: z.coerce.number().min(1).max(250).default(12),
  xp_reward: z.coerce.number().int().min(100).max(5000).default(500),
  prerequisites: z.array(z.string().trim().min(1)).max(12).default([]),
  learning_objectives: z.array(z.string().trim().min(2)).min(2).max(15),
  modules: z.array(plannedModuleSchema).min(1).max(24),
  lessons: z.array(plannedLessonSchema).min(1).max(50),
});

export type PlannedCourseBlueprint = z.infer<typeof plannedCourseBlueprintSchema>;

export const generatedQuizQuestionSchema = z.object({
  id: z.string().trim().min(1),
  prompt: z.string().trim().min(4),
  options: z.array(z.string().trim().min(1)).min(2).max(5),
  correctIndex: z.coerce.number().int().min(0).max(4),
  explanation: z.string().trim().min(4),
});

export const generatedLessonPayloadSchema = z.object({
  title: z.string().trim().min(2).max(160),
  concept_summary: z.string().trim().min(10).max(600),
  content_markdown: z.string().trim().min(40).max(25000),
  example_code: z.string().max(12000).default(''),
  example_explanation: z.string().trim().min(5).max(4000),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  estimated_minutes: z.coerce.number().int().min(5).max(120).default(20),
  xp_reward: z.coerce.number().int().min(10).max(500).default(50),
  source_pages: z.array(z.coerce.number().int().min(1)).min(1),
  what_you_will_learn: z.array(z.string().trim().min(2)).min(2).max(8),
  simple_explanation: z.string().trim().min(10).max(2500),
  real_life_example: z.object({
    scenario: z.string().trim().min(2).max(200),
    story: z.string().trim().min(10).max(1500),
    code_connection: z.string().trim().min(4).max(800),
  }),
  real_world_applications: z.array(z.string().trim().min(2)).min(1).max(6).default([]),
  code_walkthrough: z
    .array(
      z.object({
        line: z.string().trim().min(1),
        explanation: z.string().trim().min(2),
      })
    )
    .min(1)
    .max(12),
  common_mistakes: z
    .array(
      z.object({
        wrong: z.string().trim().min(1),
        why: z.string().trim().min(2),
        fix: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(6),
  practice_questions: z.array(z.string().trim().min(4)).min(1).max(6),
  quick_quiz: z.array(generatedQuizQuestionSchema).min(2).max(6),
  summary_points: z.array(z.string().trim().min(2)).min(2).max(8),
  exercise_title: z.string().trim().min(2).max(160),
  exercise_prompt: z.string().trim().min(10).max(8000),
  starter_code: z.string().min(1).max(15000),
  solution_code: z.string().min(1).max(15000),
  solution_explanation: z.string().trim().min(4).max(4000),
  hints: z.array(z.string().trim().min(2)).min(1).max(5),
  expected_stdout: z.string().max(2000).default(''),
  exercise_xp: z.coerce.number().int().min(10).max(500).default(40),
});

export type GeneratedLessonPayload = z.infer<typeof generatedLessonPayloadSchema>;

export interface CourseValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  lessonSlug?: string;
  moduleSlug?: string;
}

export function validateGeneratedCourse(params: {
  modules: CourseModuleDefinition[];
  lessons: LessonDefinition[];
}): { valid: boolean; issues: CourseValidationIssue[] } {
  const issues: CourseValidationIssue[] = [];
  const moduleSlugs = new Set(params.modules.map((m) => m.slug));
  const seenLessonSlugs = new Set<string>();
  const seenLessonTitles = new Set<string>();

  if (params.modules.length === 0) {
    issues.push({
      severity: 'error',
      code: 'NO_MODULES',
      message: 'Course must contain at least one module.',
    });
  }

  if (params.lessons.length === 0) {
    issues.push({
      severity: 'error',
      code: 'NO_LESSONS',
      message: 'Course must contain at least one lesson.',
    });
  }

  for (const lesson of params.lessons) {
    if (!moduleSlugs.has(lesson.module_slug)) {
      issues.push({
        severity: 'error',
        code: 'ORPHAN_LESSON',
        message: `Lesson "${lesson.title}" references missing module "${lesson.module_slug}".`,
        lessonSlug: lesson.slug,
        moduleSlug: lesson.module_slug,
      });
    }

    if (seenLessonSlugs.has(lesson.slug)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_SLUG',
        message: `Duplicate lesson slug "${lesson.slug}".`,
        lessonSlug: lesson.slug,
      });
    }
    seenLessonSlugs.add(lesson.slug);

    const normalizedTitle = lesson.title.trim().toLowerCase();
    if (seenLessonTitles.has(normalizedTitle)) {
      issues.push({
        severity: 'warning',
        code: 'DUPLICATE_TITLE',
        message: `Duplicate lesson title "${lesson.title}".`,
        lessonSlug: lesson.slug,
      });
    }
    seenLessonTitles.add(normalizedTitle);

    if (!lesson.source_pages || lesson.source_pages.length === 0) {
      issues.push({
        severity: 'warning',
        code: 'MISSING_SOURCE_PAGES',
        message: `Lesson "${lesson.title}" has no source PDF page references.`,
        lessonSlug: lesson.slug,
      });
    }

    if (!lesson.content_markdown || lesson.content_markdown.trim().length < 40) {
      issues.push({
        severity: 'error',
        code: 'INCOMPLETE_CONTENT',
        message: `Lesson "${lesson.title}" content is too short or incomplete.`,
        lessonSlug: lesson.slug,
      });
    }

    const quizzes = lesson.pedagogy?.quick_quiz ?? [];
    for (const q of quizzes) {
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        issues.push({
          severity: 'error',
          code: 'INVALID_QUIZ_INDEX',
          message: `Quiz "${q.prompt.slice(0, 40)}..." in "${lesson.title}" has out-of-range answer index.`,
          lessonSlug: lesson.slug,
        });
      }
    }

    if (
      !lesson.exercise.starter_code.trim() ||
      !lesson.exercise.solution_code.trim() ||
      lesson.exercise.test_cases.length === 0
    ) {
      issues.push({
        severity: 'error',
        code: 'INCOMPLETE_EXERCISE',
        message: `Lesson "${lesson.title}" is missing starter code, solution code, or test cases.`,
        lessonSlug: lesson.slug,
      });
    }
  }

  for (const mod of params.modules) {
    const hasLessons = params.lessons.some((l) => l.module_slug === mod.slug);
    if (!hasLessons) {
      issues.push({
        severity: 'warning',
        code: 'EMPTY_MODULE',
        message: `Module "${mod.title}" currently has 0 lessons.`,
        moduleSlug: mod.slug,
      });
    }
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
  };
}

export const publishGeneratedCourseSchema = z.object({
  jobId: z.string().trim().optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  title: z.string().trim().min(3).max(140),
  subtitle: z.string().trim().max(220).default(''),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(COURSE_CATEGORIES),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  status: z.enum(['draft', 'published']),
  estimated_hours: z.coerce.number().min(1).max(250).default(10),
  xp_reward: z.coerce.number().int().min(50).max(5000).default(400),
  primary_language: z.enum(SUPPORTED_LANGUAGES),
  prerequisites: z.array(z.string().trim()).default([]),
  learning_objectives: z.array(z.string().trim()).default([]),
  source_pdf_name: z.string().trim().max(260).optional(),
  source_page_count: z.coerce.number().int().min(0).optional(),
  unreadable_pages: z.array(z.coerce.number().int().min(1)).optional().default([]),
  modules: z.array(z.custom<CourseModuleDefinition>()).min(1),
  lessons: z.array(z.custom<LessonDefinition>()).min(1),
});

export type PublishGeneratedCoursePayload = z.infer<typeof publishGeneratedCourseSchema> & {
  coursePreview?: CourseDefinition;
};
