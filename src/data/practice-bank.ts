import { C_PRACTICE_SHEET } from './practice-c';
import { JAVA_PRACTICE_SHEET } from './practice-java';
import { PYTHON_PRACTICE_SHEET } from './practice-python';
import type {
  PracticeCourseSheet,
  PracticeDifficulty,
  PracticeProblem,
  PracticeStatus,
} from './practice-types';

export type {
  PracticeCourseSheet,
  PracticeDifficulty,
  PracticeProblem,
  PracticeStatus,
};

export const PRACTICE_SHEETS: PracticeCourseSheet[] = [
  PYTHON_PRACTICE_SHEET,
  C_PRACTICE_SHEET,
  JAVA_PRACTICE_SHEET,
];

export const ALL_PRACTICE_PROBLEMS: PracticeProblem[] = PRACTICE_SHEETS.flatMap((sheet) =>
  sheet.topics.flatMap((topic) => topic.problems)
);

export function getPracticeProblemById(id: string): PracticeProblem | undefined {
  return ALL_PRACTICE_PROBLEMS.find((p) => p.id === id);
}

export function getAdjacentPracticeProblems(id: string): {
  prev: PracticeProblem | null;
  next: PracticeProblem | null;
} {
  const idx = ALL_PRACTICE_PROBLEMS.findIndex((p) => p.id === id);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? ALL_PRACTICE_PROBLEMS[idx - 1] : null,
    next: idx + 1 < ALL_PRACTICE_PROBLEMS.length ? ALL_PRACTICE_PROBLEMS[idx + 1] : null,
  };
}
