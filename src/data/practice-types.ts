import type { SupportedLanguage } from '@/types/database';

export type PracticeDifficulty = 'easy' | 'medium' | 'hard';
export type PracticeStatus = 'not_started' | 'attempted' | 'solved';

export interface PracticeExample {
  input: string;
  output: string;
  explanation: string;
}

export interface PracticeTestCase {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
}

export interface PracticeProblem {
  id: string;
  courseSlug: string;
  courseTitle: string;
  topicId: string;
  topicTitle: string;
  topicOrder: number;
  number: number;
  title: string;
  difficulty: PracticeDifficulty;
  language: SupportedLanguage;
  prompt: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  errorHandlingFocus: string;
  examples: PracticeExample[];
  hints: string[];
  starterCode: string;
  solutionCode: string;
  solutionExplanation: string;
  testCases: PracticeTestCase[];
}

export interface PracticeTopic {
  id: string;
  courseSlug: string;
  courseTitle: string;
  order: number;
  title: string;
  description: string;
  language: SupportedLanguage;
  problems: PracticeProblem[];
}

export interface PracticeCourseSheet {
  courseSlug: string;
  courseTitle: string;
  language: SupportedLanguage;
  subtitle: string;
  topics: PracticeTopic[];
}

export interface RawPracticeSpec {
  id: string;
  title: string;
  difficulty: PracticeDifficulty;
  prompt: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  errorHandlingFocus: string;
  sampleIn: string;
  sampleOut: string;
  sampleExp: string;
  hints: string[];
  starterCode: string;
  solutionCode: string;
  solutionExplanation: string;
  tests: [string, string, string?][];
}

export function buildPracticeTopic(params: {
  id: string;
  courseSlug: string;
  courseTitle: string;
  order: number;
  title: string;
  description: string;
  language: SupportedLanguage;
  specs: RawPracticeSpec[];
}): PracticeTopic {
  return {
    id: params.id,
    courseSlug: params.courseSlug,
    courseTitle: params.courseTitle,
    order: params.order,
    title: params.title,
    description: params.description,
    language: params.language,
    problems: params.specs.map((s, idx) => ({
      id: s.id,
      courseSlug: params.courseSlug,
      courseTitle: params.courseTitle,
      topicId: params.id,
      topicTitle: params.title,
      topicOrder: params.order,
      number: idx + 1,
      title: s.title,
      difficulty: s.difficulty,
      language: params.language,
      prompt: s.prompt,
      inputFormat: s.inputFormat,
      outputFormat: s.outputFormat,
      constraints: s.constraints,
      errorHandlingFocus: s.errorHandlingFocus,
      examples: [
        { input: s.sampleIn, output: s.sampleOut, explanation: s.sampleExp },
      ],
      hints: s.hints,
      starterCode: s.starterCode,
      solutionCode: s.solutionCode,
      solutionExplanation: s.solutionExplanation,
      testCases: s.tests.map(([input, expectedOutput, label], tIdx) => ({
        id: `${s.id}-t${tIdx + 1}`,
        label: label || `Test Case ${tIdx + 1}`,
        input,
        expectedOutput,
      })),
    })),
  };
}
