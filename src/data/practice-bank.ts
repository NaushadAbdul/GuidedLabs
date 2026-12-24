import { C_PRACTICE_SHEET } from './practice-c';
import { JAVA_PRACTICE_SHEET } from './practice-java';
import { PYTHON_PRACTICE_SHEET } from './practice-python';
import { buildDsaPdfTopicsForLanguage } from './dsa-pdf-bank';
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

const PYTHON_DSA_PDF_TOPICS = buildDsaPdfTopicsForLanguage({
  language: 'python',
  idPrefix: 'dsa',
  startOrder: PYTHON_PRACTICE_SHEET.topics.length + 1,
  startNumber: 81,
});

const C_DSA_PDF_TOPICS = buildDsaPdfTopicsForLanguage({
  language: 'c',
  idPrefix: 'dsa',
  startOrder: C_PRACTICE_SHEET.topics.length + 1,
  startNumber: 81,
});

const JAVA_DSA_PDF_TOPICS = buildDsaPdfTopicsForLanguage({
  language: 'java',
  idPrefix: 'dsa',
  startOrder: JAVA_PRACTICE_SHEET.topics.length + 1,
  startNumber: 41,
});

export const PRACTICE_SHEETS: PracticeCourseSheet[] = [
  {
    ...PYTHON_PRACTICE_SHEET,
    topics: [...PYTHON_PRACTICE_SHEET.topics, ...PYTHON_DSA_PDF_TOPICS],
  },
  {
    ...C_PRACTICE_SHEET,
    topics: [...C_PRACTICE_SHEET.topics, ...C_DSA_PDF_TOPICS],
  },
  {
    ...JAVA_PRACTICE_SHEET,
    topics: [...JAVA_PRACTICE_SHEET.topics, ...JAVA_DSA_PDF_TOPICS],
  },
];

export const ALL_PRACTICE_PROBLEMS: PracticeProblem[] = PRACTICE_SHEETS.flatMap((sheet) =>
  sheet.topics.flatMap((topic) => topic.problems)
);

export function getPracticeProblemById(id: string): PracticeProblem | undefined {
  return ALL_PRACTICE_PROBLEMS.find((p) => p.id === id);
}

export function getPracticeProblemVariants(
  id: string
): Partial<Record<'python' | 'c' | 'java', PracticeProblem>> {
  const m = id.match(/^dsa-(?:python|c|java)-(dsa-\d+)$/);
  if (!m) return {};
  const suffix = m[1];
  return {
    python: getPracticeProblemById(`dsa-python-${suffix}`),
    c: getPracticeProblemById(`dsa-c-${suffix}`),
    java: getPracticeProblemById(`dsa-java-${suffix}`),
  };
}

export function getAdjacentPracticeProblems(id: string): {
  prev: PracticeProblem | null;
  next: PracticeProblem | null;
} {
  const current = getPracticeProblemById(id);
  if (!current) return { prev: null, next: null };

  const sheet = PRACTICE_SHEETS.find((s) => s.courseSlug === current.courseSlug);
  const pool = sheet ? sheet.topics.flatMap((t) => t.problems) : ALL_PRACTICE_PROBLEMS;
  const idx = pool.findIndex((p) => p.id === id);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? pool[idx - 1] : null,
    next: idx + 1 < pool.length ? pool[idx + 1] : null,
  };
}
