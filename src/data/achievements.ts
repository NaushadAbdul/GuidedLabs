import type { AchievementDefinition } from '@/types/database';

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    slug: 'first-diagnostic',
    title: 'Pathfinder Initiated',
    description: 'Completed the initial skill assessment and generated a personalized roadmap.',
    category: 'milestone',
    xp_bonus: 50,
    badge_icon: 'compass',
    criteria_key: 'assessment_completed',
  },
  {
    slug: 'first-lesson',
    title: 'First Passing Build',
    description: 'Passed all automated tests on your first interactive coding lesson.',
    category: 'milestone',
    xp_bonus: 50,
    badge_icon: 'rocket',
    criteria_key: 'lessons_completed >= 1',
  },
  {
    slug: 'five-lessons',
    title: 'Momentum Builder',
    description: 'Completed 5 interactive coding lessons across the academy.',
    category: 'mastery',
    xp_bonus: 100,
    badge_icon: 'zap',
    criteria_key: 'lessons_completed >= 5',
  },
  {
    slug: 'streak-3',
    title: 'Three-Day Spark',
    description: 'Maintained a 3-day coding learning streak.',
    category: 'streak',
    xp_bonus: 75,
    badge_icon: 'flame',
    criteria_key: 'streak >= 3',
  },
  {
    slug: 'streak-7',
    title: 'Weekly Consistency',
    description: 'Maintained a 7-day learning streak.',
    category: 'streak',
    xp_bonus: 150,
    badge_icon: 'calendar',
    criteria_key: 'streak >= 7',
  },
  {
    slug: 'course-graduate',
    title: 'Course Graduate',
    description: 'Satisfied 100% completion criteria for a published course and earned a certificate.',
    category: 'mastery',
    xp_bonus: 150,
    badge_icon: 'award',
    criteria_key: 'courses_completed >= 1',
  },
  {
    slug: 'project-shipper',
    title: 'Project Crafter',
    description: 'Completed all milestones and reflection notes for a Project Studio build.',
    category: 'project',
    xp_bonus: 120,
    badge_icon: 'folder',
    criteria_key: 'projects_completed >= 1',
  },
  {
    slug: 'daily-solver',
    title: 'Daily Mission Solver',
    description: 'Solved a Daily Coding Challenge.',
    category: 'milestone',
    xp_bonus: 60,
    badge_icon: 'target',
    criteria_key: 'daily_challenges >= 1',
  },
];

export interface DailyChallenge {
  id: string;
  dateKey: string;
  title: string;
  prompt: string;
  language: 'python' | 'javascript';
  starterCode: string;
  expectedStdout: string;
  xpReward: number;
}

const DAILY_CHALLENGE_POOL: Omit<DailyChallenge, 'dateKey'>[] = [
  {
    id: 'dc-sum-digits',
    title: 'Sum of Digits',
    prompt: 'Write Python code that computes and prints the sum of digits of `2026` (which is `10`).',
    language: 'python',
    starterCode: `num = 2026\n# Print the sum of digits of num\n`,
    expectedStdout: '10',
    xpReward: 40,
  },
  {
    id: 'dc-reverse-words',
    title: 'Reverse Word Order',
    prompt: 'Write Python code that reverses the words in `"Amrita Sai CodeQuest"` and prints `"CodeQuest Sai Amrita"`.',
    language: 'python',
    starterCode: `text = "Amrita Sai CodeQuest"\n# Reverse word order and print\n`,
    expectedStdout: 'CodeQuest Sai Amrita',
    xpReward: 40,
  },
  {
    id: 'dc-count-vowels',
    title: 'Count Vowels',
    prompt: 'Count and print the total number of vowels (`a,e,i,o,u`, case-insensitive) in `"Artificial Intelligence"` (`10`).',
    language: 'python',
    starterCode: `phrase = "Artificial Intelligence"\n# Count vowels and print total\n`,
    expectedStdout: '10',
    xpReward: 40,
  },
];

export function getTodaysDailyChallenge(now = new Date()): DailyChallenge {
  const dateKey = now.toISOString().slice(0, 10);
  const daySeed = Number(dateKey.replace(/-/g, '')) % DAILY_CHALLENGE_POOL.length;
  return {
    ...DAILY_CHALLENGE_POOL[daySeed],
    dateKey,
  };
}
