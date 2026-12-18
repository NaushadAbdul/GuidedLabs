import { ALL_COURSES } from '@/data/courses';
import type {
  AssessmentTopicScore,
  DifficultyLevel,
  RoadmapItemStatus,
  RoadmapNode,
} from '@/types/database';

interface RoadmapInput {
  careerGoal: string;
  experienceLevel: 'none' | 'beginner' | 'intermediate' | 'advanced';
  topicScores: AssessmentTopicScore[];
  completedCourseSlugs: string[];
  inProgressCourseSlugs: string[];
}

const GOAL_PATHS: Record<string, string[]> = {
  'software-development': [
    'python-programming',
    'problem-solving-fundamentals',
    'sql-fundamentals',
    'data-structures-algorithms',
    'javascript-programming',
    'software-testing',
    'system-design-interviews',
  ],
  'web-development': [
    'html-css-web',
    'javascript-programming',
    'sql-fundamentals',
    'typescript-essentials',
    'react-fundamentals',
    'nextjs-fullstack',
    'fullstack-web-development',
  ],
  'ai-engineering': [
    'python-programming',
    'data-science-python',
    'sql-fundamentals',
    'generative-ai-fundamentals',
    'prompt-engineering-mastery',
    'vector-databases-rag',
    'ai-agents-tool-calling',
  ],
  'data-science': [
    'python-programming',
    'sql-fundamentals',
    'data-science-python',
    'mathematics-for-ml',
    'numpy-and-pandas',
    'supervised-unsupervised-ml',
    'deep-learning-cv-nlp',
  ],
  'competitive-programming': [
    'python-programming',
    'problem-solving-fundamentals',
    'data-structures-algorithms',
    'cpp-programming',
    'competitive-programming',
    'interview-internship-prep',
  ],
};

function getScoreMap(topicScores: AssessmentTopicScore[]) {
  const map = new Map<string, number>();
  for (const item of topicScores) {
    map.set(item.topic, item.percentage);
  }
  return map;
}

export function generatePersonalizedRoadmap(input: RoadmapInput): {
  title: string;
  startingLevel: DifficultyLevel;
  nodes: RoadmapNode[];
} {
  const scoreMap = getScoreMap(input.topicScores);
  const completedSet = new Set(input.completedCourseSlugs);
  const inProgressSet = new Set(input.inProgressCourseSlugs);
  const courseMap = new Map(ALL_COURSES.map((c) => [c.slug, c]));

  const baseOrder = [...(GOAL_PATHS[input.careerGoal] ?? GOAL_PATHS['software-development'])];

  // Ensure prerequisite gap remediation appears upfront when foundational scores are low
  const fundamentalsScore =
    ((scoreMap.get('Variables & Data Types') ?? 50) +
      (scoreMap.get('Conditions & Loops') ?? 50) +
      (scoreMap.get('Functions') ?? 50)) /
    3;

  const webScore = scoreMap.get('Web Development') ?? 50;
  const dbScore = scoreMap.get('Database Fundamentals') ?? 50;

  if (
    (input.experienceLevel === 'none' || fundamentalsScore < 55) &&
    !baseOrder.includes('python-programming')
  ) {
    baseOrder.unshift('python-programming');
  }

  if (fundamentalsScore < 55 && !baseOrder.includes('problem-solving-fundamentals')) {
    const pyIdx = baseOrder.indexOf('python-programming');
    baseOrder.splice(pyIdx + 1, 0, 'problem-solving-fundamentals');
  }

  if (dbScore < 50 && !baseOrder.includes('sql-fundamentals')) {
    baseOrder.push('sql-fundamentals');
  }

  // Deduplicate while preserving order
  const uniqueSlugs = Array.from(new Set(baseOrder)).filter((slug) => courseMap.has(slug));

  const nodes: RoadmapNode[] = uniqueSlugs.map((slug, idx) => {
    const course = courseMap.get(slug)!;
    const prereqsMet = course.prerequisites.every(
      (pre) => completedSet.has(pre) || !uniqueSlugs.includes(pre)
    );

    let status: RoadmapItemStatus = 'available';
    if (completedSet.has(slug)) {
      status = 'completed';
    } else if (inProgressSet.has(slug)) {
      status = 'in_progress';
    } else if (!prereqsMet && course.status === 'published') {
      status = 'locked';
    } else if (course.status !== 'published') {
      status = 'locked';
    }

    const reason = buildRecommendationReason({
      slug,
      courseTitle: course.title,
      isPublished: course.status === 'published',
      fundamentalsScore,
      webScore,
      dbScore,
      experienceLevel: input.experienceLevel,
      careerGoal: input.careerGoal,
      prereqs: course.prerequisites,
      prereqsMet,
    });

    return {
      course_slug: slug,
      title: course.title,
      level: course.difficulty,
      status,
      recommendation_reason: reason,
      prerequisite_slugs: course.prerequisites,
      sort_order: idx + 1,
      is_published: course.status === 'published',
    };
  });

  const avgScore =
    input.topicScores.length > 0
      ? input.topicScores.reduce((acc, s) => acc + s.percentage, 0) / input.topicScores.length
      : 0;

  const startingLevel: DifficultyLevel =
    input.experienceLevel === 'none' || avgScore < 45
      ? 'beginner'
      : avgScore >= 75
        ? 'advanced'
        : 'intermediate';

  const goalLabelMap: Record<string, string> = {
    'software-development': 'Software Engineering Path',
    'web-development': 'Full-Stack Web Path',
    'ai-engineering': 'AI & GenAI Engineering Path',
    'data-science': 'Data Science & ML Path',
    'competitive-programming': 'DSA & Competitive Coding Path',
  };

  return {
    title: goalLabelMap[input.careerGoal] ?? 'Personalized Coding Roadmap',
    startingLevel,
    nodes,
  };
}

function buildRecommendationReason(params: {
  slug: string;
  courseTitle: string;
  isPublished: boolean;
  fundamentalsScore: number;
  webScore: number;
  dbScore: number;
  experienceLevel: string;
  careerGoal: string;
  prereqs: string[];
  prereqsMet: boolean;
}): string {
  if (!params.isPublished) {
    return 'Planned curriculum module for your selected career track (currently in authoring).';
  }
  if (!params.prereqsMet && params.prereqs.length > 0) {
    return `Unlocks after completing prerequisites: ${params.prereqs.join(', ')}.`;
  }
  if (params.slug === 'python-programming') {
    if (params.experienceLevel === 'none' || params.fundamentalsScore < 60) {
      return `Recommended starting foundation based on your ${Math.round(params.fundamentalsScore)}% fundamentals score.`;
    }
    return 'Quick Python refresher to power your downstream AI and DSA modules.';
  }
  if (params.slug === 'problem-solving-fundamentals') {
    return 'Strengthens edge-case reasoning and algorithmic pattern recognition.';
  }
  if (params.slug === 'html-css-web' && params.webScore < 65) {
    return 'Builds core semantic layout skills needed for responsive web projects.';
  }
  if (params.slug === 'sql-fundamentals' && params.dbScore < 65) {
    return `Addresses your Database Fundamentals score (${Math.round(params.dbScore)}%) with real SQL practice.`;
  }
  if (params.slug === 'generative-ai-fundamentals') {
    return `Directly aligned with your ${params.careerGoal.replace('-', ' ')} goal.`;
  }
  return `Next milestone in your ${params.careerGoal.replace('-', ' ')} progression.`;
}
