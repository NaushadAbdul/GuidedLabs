import type { CourseDefinition, LessonDefinition } from '@/types/database';

export const PASSING_SCORE_PERCENT = 60;
export const GRAND_TEST_ID = 'grand-test';

export interface CourseExamQuestion {
  id: string;
  moduleSlug: string;
  moduleTitle: string;
  lessonTitle: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctIndex: number;
  explanation: string;
}

export interface ClientExamQuestion {
  id: string;
  moduleSlug: string;
  moduleTitle: string;
  lessonTitle: string;
  prompt: string;
  options: { id: string; label: string }[];
}

export interface ExamFeedbackItem {
  questionId: string;
  moduleTitle: string;
  prompt: string;
  selectedOptionId: string | null;
  selectedLabel: string | null;
  correctOptionId: string;
  correctLabel: string;
  isCorrect: boolean;
  explanation: string;
}

export interface GradedCourseExam {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  passingScore: number;
  feedback: ExamFeedbackItem[];
}

const OPTION_IDS = ['a', 'b', 'c', 'd', 'e', 'f'];

function extractQuestionsForModule(
  course: CourseDefinition,
  moduleSlug: string,
  moduleTitle: string
): CourseExamQuestion[] {
  const lessons: LessonDefinition[] = course.lessons
    .filter((l) => l.module_slug === moduleSlug)
    .sort((a, b) => a.sort_order - b.sort_order);

  const questions: CourseExamQuestion[] = [];
  for (const lesson of lessons) {
    const quizzes = lesson.pedagogy?.quick_quiz ?? [];
    quizzes.forEach((q, idx) => {
      if (q.options.length >= 2 && q.correctIndex >= 0 && q.correctIndex < q.options.length) {
        questions.push({
          id: `${moduleSlug}__${lesson.slug}__q${idx}`,
          moduleSlug,
          moduleTitle,
          lessonTitle: lesson.title,
          prompt: q.prompt,
          options: q.options.map((label, optIdx) => ({
            id: OPTION_IDS[optIdx] ?? String(optIdx),
            label,
          })),
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        });
      }
    });
  }

  return questions;
}

export function buildModuleExamQuestions(
  course: CourseDefinition,
  moduleSlug: string
): CourseExamQuestion[] {
  const mod = course.modules.find((m) => m.slug === moduleSlug);
  if (!mod) return [];
  return extractQuestionsForModule(course, mod.slug, mod.title);
}

export function buildGrandTestQuestions(
  course: CourseDefinition,
  maxQuestions = 20
): CourseExamQuestion[] {
  const perModule = course.modules.map((mod) =>
    extractQuestionsForModule(course, mod.slug, mod.title)
  );

  // Interleave questions evenly across all modules so the Grand Test covers the full course
  const picked: CourseExamQuestion[] = [];
  let round = 0;
  let added = true;
  while (added && picked.length < maxQuestions) {
    added = false;
    for (const modQuestions of perModule) {
      if (round < modQuestions.length && picked.length < maxQuestions) {
        picked.push(modQuestions[round]);
        added = true;
      }
    }
    round++;
  }
  return picked;
}

export function toClientExamQuestions(questions: CourseExamQuestion[]): ClientExamQuestion[] {
  return questions.map(({ id, moduleSlug, moduleTitle, lessonTitle, prompt, options }) => ({
    id,
    moduleSlug,
    moduleTitle,
    lessonTitle,
    prompt,
    options,
  }));
}

export function gradeCourseExam(
  questions: CourseExamQuestion[],
  answers: Record<string, string>
): GradedCourseExam {
  const feedback: ExamFeedbackItem[] = [];
  let correctCount = 0;

  for (const q of questions) {
    const selectedOptionId =
      typeof answers[q.id] === 'string' && answers[q.id].trim() ? answers[q.id].trim() : null;
    const correctOption = q.options[q.correctIndex];
    const selectedOption = selectedOptionId
      ? q.options.find((o) => o.id === selectedOptionId) ?? null
      : null;
    const isCorrect = Boolean(correctOption && selectedOptionId === correctOption.id);
    if (isCorrect) correctCount++;

    feedback.push({
      questionId: q.id,
      moduleTitle: q.moduleTitle,
      prompt: q.prompt,
      selectedOptionId,
      selectedLabel: selectedOption?.label ?? null,
      correctOptionId: correctOption?.id ?? '',
      correctLabel: correctOption?.label ?? '',
      isCorrect,
      explanation: q.explanation,
    });
  }

  const totalCount = questions.length;
  const scorePercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return {
    scorePercent,
    correctCount,
    totalCount,
    passed: totalCount > 0 && scorePercent >= PASSING_SCORE_PERCENT,
    passingScore: PASSING_SCORE_PERCENT,
    feedback,
  };
}

export interface ModuleProgressState {
  moduleSlug: string;
  lessonsUnlocked: boolean;
  allLessonsCompleted: boolean;
  completedLessons: number;
  totalLessons: number;
  examUnlocked: boolean;
  examPassed: boolean;
  examBestScore: number | null;
  examQuestionCount: number;
  previousModuleTitle: string | null;
}

export function computeCourseExamProgress(params: {
  course: CourseDefinition;
  completedLessonSlugs: Set<string>;
  moduleExamRecords: Map<string, { passed: boolean; bestScore: number }>;
  grandTestRecord: { passed: boolean; bestScore: number } | null;
}): {
  modules: ModuleProgressState[];
  allModuleExamsPassed: boolean;
  grandTestUnlocked: boolean;
  grandTestPassed: boolean;
  grandTestBestScore: number | null;
  grandTestQuestionCount: number;
} {
  const { course, completedLessonSlugs, moduleExamRecords, grandTestRecord } = params;
  const sortedLessons = [...course.lessons].sort((a, b) => a.sort_order - b.sort_order);

  const modules: ModuleProgressState[] = [];
  for (let i = 0; i < course.modules.length; i++) {
    const mod = course.modules[i];
    const modLessons = sortedLessons.filter((l) => l.module_slug === mod.slug);
    const completedLessons = modLessons.filter((l) => completedLessonSlugs.has(l.slug)).length;
    const totalLessons = modLessons.length;
    const allLessonsCompleted = totalLessons > 0 && completedLessons >= totalLessons;

    const prevMod = i > 0 ? modules[i - 1] : null;
    const lessonsUnlocked = i === 0 ? true : Boolean(prevMod?.examPassed);
    const examRecord = moduleExamRecords.get(mod.slug);
    const examPassed = Boolean(examRecord?.passed);
    const examBestScore = examRecord ? examRecord.bestScore : null;
    const examUnlocked = lessonsUnlocked && allLessonsCompleted;
    const examQuestionCount = buildModuleExamQuestions(course, mod.slug).length;

    modules.push({
      moduleSlug: mod.slug,
      lessonsUnlocked,
      allLessonsCompleted,
      completedLessons,
      totalLessons,
      examUnlocked,
      examPassed,
      examBestScore,
      examQuestionCount,
      previousModuleTitle: prevMod ? course.modules[i - 1].title : null,
    });
  }

  const allModuleExamsPassed = modules.length > 0 && modules.every((m) => m.examPassed);
  const grandTestUnlocked = allModuleExamsPassed;
  const grandTestPassed = Boolean(grandTestRecord?.passed);
  const grandTestBestScore = grandTestRecord ? grandTestRecord.bestScore : null;
  const grandTestQuestionCount = buildGrandTestQuestions(course).length;

  return {
    modules,
    allModuleExamsPassed,
    grandTestUnlocked,
    grandTestPassed,
    grandTestBestScore,
    grandTestQuestionCount,
  };
}
