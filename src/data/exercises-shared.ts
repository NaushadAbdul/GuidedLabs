import type {
  PracticeCourseSheet,
  PracticeDifficulty,
  PracticeProblem,
  PracticeTopic,
} from './practice-types';

export interface LangImplementation {
  starterCode: string;
  solutionCode: string;
  solutionExplanation: string;
  errorHandlingFocus: string;
}

export interface MultiLangExerciseSpec {
  idSuffix: string;
  number: number;
  title: string;
  pdfRef: string;
  difficulty: PracticeDifficulty;
  prompt: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  sampleIn: string;
  sampleOut: string;
  sampleExp: string;
  hints: string[];
  tests: Array<[string, string, string?]>;
  python: LangImplementation;
  c: LangImplementation;
  java: LangImplementation;
}

export interface MultiLangTopicSpec {
  slug: string;
  order: number;
  title: string;
  description: string;
  exercises: MultiLangExerciseSpec[];
}

const COURSE_META: Record<
  'python' | 'c' | 'java',
  { courseSlug: string; courseTitle: string; prefix: string; subtitle: string }
> = {
  python: {
    courseSlug: 'python-programming',
    courseTitle: 'Python Programming',
    prefix: 'ex-py',
    subtitle: '60 interactive exercises from python_400_exercises_.pdf solved with Python 3.',
  },
  c: {
    courseSlug: 'c-programming',
    courseTitle: 'C Programming',
    prefix: 'ex-c',
    subtitle: '60 interactive exercises from python_400_exercises_.pdf adapted for C11.',
  },
  java: {
    courseSlug: 'java-programming',
    courseTitle: 'Java Programming',
    prefix: 'ex-java',
    subtitle: '60 interactive exercises from python_400_exercises_.pdf adapted for Java.',
  },
};

export function buildMultiLangExerciseSheets(
  topics: MultiLangTopicSpec[]
): PracticeCourseSheet[] {
  const languages: Array<'python' | 'c' | 'java'> = ['python', 'c', 'java'];

  return languages.map((lang) => {
    const meta = COURSE_META[lang];
    const builtTopics: PracticeTopic[] = topics.map((topic) => {
      const topicId = `${meta.prefix}-${topic.slug}`;
      const problems: PracticeProblem[] = topic.exercises.map((spec) => {
        const impl = spec[lang];
        return {
          id: `${meta.prefix}-${spec.idSuffix}`,
          courseSlug: meta.courseSlug,
          courseTitle: meta.courseTitle,
          topicId,
          topicTitle: topic.title,
          topicOrder: topic.order,
          number: spec.number,
          title: spec.title,
          difficulty: spec.difficulty,
          language: lang,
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
            id: `${meta.prefix}-${spec.idSuffix}-tc-${idx + 1}`,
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
        order: topic.order,
        title: topic.title,
        description: topic.description,
        language: lang,
        problems,
      };
    });

    return {
      courseSlug: meta.courseSlug,
      courseTitle: meta.courseTitle,
      language: lang,
      subtitle: meta.subtitle,
      topics: builtTopics,
    };
  });
}
