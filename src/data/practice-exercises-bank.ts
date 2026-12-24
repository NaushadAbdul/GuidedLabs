import { buildMultiLangExerciseSheets } from './exercises-shared';
import { TOPIC_1_SPEC } from './exercises-topic1';
import { TOPIC_2_SPEC } from './exercises-topic2';
import { TOPIC_3_SPEC } from './exercises-topic3';
import { TOPIC_4_SPEC } from './exercises-topic4';
import type { PracticeCourseSheet, PracticeProblem } from './practice-types';

export const EXERCISE_SHEETS: PracticeCourseSheet[] = buildMultiLangExerciseSheets([
  TOPIC_1_SPEC,
  TOPIC_2_SPEC,
  TOPIC_3_SPEC,
  TOPIC_4_SPEC,
]);

export const ALL_PRACTICE_EXERCISES: PracticeProblem[] = EXERCISE_SHEETS.flatMap((sheet) =>
  sheet.topics.flatMap((topic) => topic.problems)
);

export function getPracticeExerciseById(id: string): PracticeProblem | undefined {
  return ALL_PRACTICE_EXERCISES.find((p) => p.id === id);
}

export function getPracticeExerciseVariants(
  id: string
): Partial<Record<'python' | 'c' | 'java', PracticeProblem>> {
  const current = getPracticeExerciseById(id);
  if (!current) return {};
  const suffix = current.id.replace(/^ex-(?:py|c|java)-/, '');
  return {
    python: getPracticeExerciseById(`ex-py-${suffix}`),
    c: getPracticeExerciseById(`ex-c-${suffix}`),
    java: getPracticeExerciseById(`ex-java-${suffix}`),
  };
}

export function getAdjacentPracticeExercises(id: string): {
  prev: PracticeProblem | null;
  next: PracticeProblem | null;
} {
  const current = getPracticeExerciseById(id);
  if (!current) return { prev: null, next: null };

  const sheet = EXERCISE_SHEETS.find((s) => s.courseSlug === current.courseSlug);
  const pool = sheet
    ? sheet.topics.flatMap((t) => t.problems)
    : ALL_PRACTICE_EXERCISES;
  const idx = pool.findIndex((p) => p.id === id);
  if (idx === -1) return { prev: null, next: null };

  return {
    prev: idx > 0 ? pool[idx - 1] : null,
    next: idx + 1 < pool.length ? pool[idx + 1] : null,
  };
}
