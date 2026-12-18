import { ASSESSMENT_QUESTION_BANK, ASSESSMENT_TOPICS } from '@/data/assessments';
import type {
  AssessmentQuestion,
  AssessmentResultSummary,
  AssessmentTopic,
  AssessmentTopicScore,
  DifficultyLevel,
} from '@/types/database';

/**
 * Selects a balanced set of questions covering all 10 assessment topics,
 * shuffling within each topic so retakes stay fresh without omitting core topics.
 */
export function selectDiagnosticQuestions(seed?: number): AssessmentQuestion[] {
  const selected: AssessmentQuestion[] = [];
  const rng = createDeterministicRng(seed ?? Date.now());

  for (const topic of ASSESSMENT_TOPICS) {
    const pool = ASSESSMENT_QUESTION_BANK.filter((q) => q.topic === topic);
    if (pool.length === 0) continue;

    // Shuffle copy of topic pool
    const shuffled = [...pool].sort(() => rng() - 0.5);
    // Pick up to 2 questions per topic (total ~20, or 1 if pool has 1)
    selected.push(...shuffled.slice(0, 2));
  }

  return selected;
}

function createDeterministicRng(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export function gradeAssessmentQuestion(
  question: AssessmentQuestion,
  submittedRaw: string
): boolean {
  const submitted = (submittedRaw ?? '').trim();
  if (!submitted) return false;

  if (question.question_type !== 'short_coding') {
    return submitted.toLowerCase() === question.correct_answer.trim().toLowerCase();
  }

  // Deterministic structural check for short coding responses
  const normalizedSubmitted = submitted.toLowerCase().replace(/\s+/g, ' ');
  const normalizedExact = question.correct_answer.toLowerCase().replace(/\s+/g, ' ');

  if (normalizedSubmitted === normalizedExact) {
    return true;
  }

  if (question.acceptable_patterns && question.acceptable_patterns.length > 0) {
    return question.acceptable_patterns.every((pattern) =>
      normalizedSubmitted.includes(pattern.toLowerCase())
    );
  }

  return false;
}

export function evaluateDiagnosticAssessment(params: {
  questionIds: string[];
  answers: Record<string, string>;
  experienceLevel: 'none' | 'beginner' | 'intermediate' | 'advanced';
  careerGoal: string;
}): AssessmentResultSummary {
  const questionMap = new Map(ASSESSMENT_QUESTION_BANK.map((q) => [q.id, q]));
  const topicTotals = new Map<AssessmentTopic, { earned: number; possible: number }>();

  for (const topic of ASSESSMENT_TOPICS) {
    topicTotals.set(topic, { earned: 0, possible: 0 });
  }

  const questionFeedback: AssessmentResultSummary['question_feedback'] = [];
  let totalEarned = 0;
  let totalPossible = 0;

  for (const qId of params.questionIds) {
    const question = questionMap.get(qId);
    if (!question) continue;

    const submitted = params.answers[qId] ?? '';
    const isCorrect = gradeAssessmentQuestion(question, submitted);
    const points = isCorrect ? question.weight : 0;

    totalEarned += points;
    totalPossible += question.weight;

    const bucket = topicTotals.get(question.topic) ?? { earned: 0, possible: 0 };
    bucket.earned += points;
    bucket.possible += question.weight;
    topicTotals.set(question.topic, bucket);

    questionFeedback.push({
      question_id: question.id,
      topic: question.topic,
      is_correct: isCorrect,
      submitted_answer: submitted || '(No answer)',
      correct_answer: question.correct_answer,
      explanation: question.explanation,
    });
  }

  const topicScores: AssessmentTopicScore[] = ASSESSMENT_TOPICS.filter(
    (t) => (topicTotals.get(t)?.possible ?? 0) > 0
  ).map((topic) => {
    const { earned, possible } = topicTotals.get(topic)!;
    const percentage = possible > 0 ? Math.round((earned / possible) * 100) : 0;
    const level: DifficultyLevel =
      percentage >= 80 ? 'advanced' : percentage >= 50 ? 'intermediate' : 'beginner';
    return { topic, earned, possible, percentage, level };
  });

  const overallScore =
    totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

  const strengths = topicScores
    .filter((t) => t.percentage >= 70)
    .map((t) => t.topic);

  const weaknesses = topicScores
    .filter((t) => t.percentage < 55)
    .map((t) => t.topic);

  let recommendedLevel: DifficultyLevel = 'beginner';
  if (overallScore >= 75 && params.experienceLevel !== 'none') {
    recommendedLevel = 'advanced';
  } else if (overallScore >= 45 && params.experienceLevel !== 'none') {
    recommendedLevel = 'intermediate';
  }

  const recommendedTrack = deriveRecommendedTrack(params.careerGoal, recommendedLevel);

  return {
    overall_score: overallScore,
    topic_scores: topicScores,
    strengths,
    weaknesses,
    recommended_level: recommendedLevel,
    recommended_track: recommendedTrack,
    question_feedback: questionFeedback,
  };
}

function deriveRecommendedTrack(careerGoal: string, level: DifficultyLevel): string {
  switch (careerGoal) {
    case 'web-development':
      return level === 'beginner' ? 'Web Foundations (HTML, CSS & JS)' : 'Full-Stack Web Engineering';
    case 'ai-engineering':
      return 'Python -> Data Foundations -> Generative AI & RAG';
    case 'data-science':
      return 'Python -> Statistics -> Machine Learning';
    case 'competitive-programming':
      return 'Problem Solving -> Data Structures & Algorithms';
    default:
      return level === 'beginner'
        ? 'Programming Logic -> Python -> Problem Solving -> Projects'
        : 'Data Structures -> SQL -> Full-Stack & AI Projects';
  }
}
