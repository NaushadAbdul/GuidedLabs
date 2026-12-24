import type { MultiLangTopicSpec } from './exercises-shared';
import { DSA_PDF_TOPICS_PART1 } from './dsa-pdf-part1';
import { DSA_PDF_TOPICS_PART2 } from './dsa-pdf-part2';
import { DSA_PDF_TOPICS_PART3 } from './dsa-pdf-part3';
import type { PracticeProblem, PracticeTopic } from './practice-types';

export const DSA_PDF_TOPICS: MultiLangTopicSpec[] = [
  ...DSA_PDF_TOPICS_PART1,
  ...DSA_PDF_TOPICS_PART2,
  ...DSA_PDF_TOPICS_PART3,
];

const LANG_META: Record<
  'python' | 'c' | 'java',
  { courseSlug: string; courseTitle: string }
> = {
  python: { courseSlug: 'python-programming', courseTitle: 'Python Programming' },
  c: { courseSlug: 'c-programming', courseTitle: 'C Programming' },
  java: { courseSlug: 'java-programming', courseTitle: 'Java Programming' },
};

export function buildDsaPdfTopicsForLanguage(params: {
  language: 'python' | 'c' | 'java';
  idPrefix: string;
  startOrder: number;
  startNumber: number;
}): PracticeTopic[] {
  const { language, idPrefix, startOrder, startNumber } = params;
  const meta = LANG_META[language];
  let problemCounter = startNumber;

  return DSA_PDF_TOPICS.map((topic, tIdx) => {
    const order = startOrder + tIdx;
    const topicId = `${idPrefix}-${language}-${topic.slug}`;
    const problems: PracticeProblem[] = topic.exercises.map((spec) => {
      const impl = spec[language];
      const num = problemCounter++;
      return {
        id: `${idPrefix}-${language}-${spec.idSuffix}`,
        courseSlug: meta.courseSlug,
        courseTitle: meta.courseTitle,
        topicId,
        topicTitle: topic.title,
        topicOrder: order,
        number: num,
        title: spec.title,
        difficulty: spec.difficulty,
        language,
        prompt: `${spec.prompt}\n\n_Source reference: ${spec.pdfRef}_`,
        inputFormat: spec.inputFormat,
        outputFormat: spec.outputFormat,
        constraints: spec.constraints,
        errorHandlingFocus: impl.errorHandlingFocus,
        examples: [
          {
            input: spec.sampleIn,
            output: spec.sampleOut,
            explanation: spec.sampleExp,
          },
        ],
        hints: spec.hints,
        starterCode: impl.starterCode,
        solutionCode: impl.solutionCode,
        solutionExplanation: impl.solutionExplanation,
        testCases: spec.tests.map((tc, idx) => ({
          id: `${idPrefix}-${language}-${spec.idSuffix}-tc-${idx + 1}`,
          label: tc[2] ?? `Test Case ${idx + 1}`,
          input: tc[0],
          expectedOutput: tc[1],
        })),
      };
    });

    return {
      id: topicId,
      courseSlug: meta.courseSlug,
      courseTitle: meta.courseTitle,
      order,
      title: topic.title,
      description: topic.description,
      language,
      problems,
    };
  });
}
