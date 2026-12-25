export const COLLEGE_NAME = 'Amrita Sai';
export const PLATFORM_NAME = 'Amrita Sai — Coding & Technology Learning';
export const COLLEGE_CODE = 'amrita-sai';
export const ALLOWED_EMAIL_DOMAIN = 'amritasai.org.in';
export const COLLEGE_EMAIL_ERROR = `Only official Amrita Sai college email addresses (@${ALLOWED_EMAIL_DOMAIN}) are allowed. Personal emails cannot be used.`;

export function isCollegeEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const parts = normalized.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domain] = parts;
  return localPart.length > 0 && domain === ALLOWED_EMAIL_DOMAIN;
}

export const COLLEGE_BRANCHES = [
  'Computer Science and Engineering (CSE)',
  'CSE — Artificial Intelligence and Machine Learning',
  'CSE — Data Science',
  'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering',
  'Other',
] as const;

export const STUDY_YEARS = [
  { value: 1, label: '1st Year' },
  { value: 2, label: '2nd Year' },
  { value: 3, label: '3rd Year' },
  { value: 4, label: '4th Year' },
] as const;

export const EXPERIENCE_LEVELS = [
  { value: 'none', label: 'No prior coding experience', description: 'Starting fresh from step one' },
  { value: 'beginner', label: 'Basic familiarity', description: 'Know variables, loops, or basic HTML' },
  { value: 'intermediate', label: 'Intermediate builder', description: 'Can write functions and small projects' },
  { value: 'advanced', label: 'Advanced problem solver', description: 'Comfortable with DSA, APIs, or ML' },
] as const;

export const CAREER_GOALS = [
  { value: 'software-development', label: 'Software Development' },
  { value: 'web-development', label: 'Full-Stack Web Development' },
  { value: 'ai-engineering', label: 'AI & Generative AI Engineering' },
  { value: 'data-science', label: 'Data Science & Machine Learning' },
  { value: 'competitive-programming', label: 'Competitive Programming & DSA' },
] as const;

export const AVATAR_SEEDS = [
  { id: 'pixel-cadet', label: 'Forest Green', color: '#2D6BA3' },
  { id: 'neural-spark', label: 'Sage Green', color: '#6AA6DA' },
  { id: 'byte-knight', label: 'Academic Blue', color: '#245FA6' },
  { id: 'logic-owl', label: 'Deep Pine', color: '#215382' },
  { id: 'algo-fox', label: 'Muted Gold', color: '#9A6700' },
  { id: 'quantum-jay', label: 'Emerald Leaf', color: '#2D6BA3' },
] as const;

export const LEVEL_TITLES = [
  { level: 1, minXp: 0, title: 'Syntax Explorer' },
  { level: 2, minXp: 150, title: 'Logic Apprentice' },
  { level: 3, minXp: 400, title: 'Code Crafter' },
  { level: 4, minXp: 800, title: 'Algorithm Builder' },
  { level: 5, minXp: 1400, title: 'Systems Architect' },
  { level: 6, minXp: 2200, title: 'AI Pathfinder' },
  { level: 7, minXp: 3200, title: 'Amrita Sai Fellow' },
] as const;

export function calculateLevelFromXp(totalXp: number) {
  let current = LEVEL_TITLES[0] as (typeof LEVEL_TITLES)[number];
  for (const tier of LEVEL_TITLES) {
    if (totalXp >= tier.minXp) {
      current = tier;
    }
  }
  const nextTier = LEVEL_TITLES.find((t) => t.level === current.level + 1) ?? null;
  const xpIntoLevel = totalXp - current.minXp;
  const xpNeededForNext = nextTier ? nextTier.minXp - current.minXp : 1000;
  const progressPercent = nextTier
    ? Math.min(100, Math.round((xpIntoLevel / xpNeededForNext) * 100))
    : 100;

  return {
    level: current.level,
    title: current.title,
    currentXp: totalXp,
    nextLevelXp: nextTier?.minXp ?? current.minXp,
    xpToNextLevel: nextTier ? Math.max(0, nextTier.minXp - totalXp) : 0,
    progressPercent,
  };
}

export interface MainNavSubItem {
  href: string;
  label: string;
  icon: 'GitBranch' | 'ListChecks';
}

export interface MainNavItem {
  href: string;
  label: string;
  icon: 'Route' | 'BookOpen' | 'ClipboardCheck' | 'Code2' | 'Terminal' | 'Wrench' | 'User';
  children?: readonly MainNavSubItem[];
}

export const MAIN_NAV_ITEMS: readonly MainNavItem[] = [
  { href: '/paths', label: 'My Learning', icon: 'Route' },
  { href: '/courses', label: 'Course Catalog', icon: 'BookOpen' },
  { href: '/assignments', label: 'Assignments', icon: 'ClipboardCheck' },
  {
    href: '/practice/dsa',
    label: 'Practice Session',
    icon: 'Code2',
    children: [
      { href: '/practice/dsa', label: 'DSA Practice', icon: 'GitBranch' },
      { href: '/practice/exercises', label: 'Practice Exercises', icon: 'ListChecks' },
    ],
  },
  { href: '/playground', label: 'Coding Playground', icon: 'Terminal' },
  { href: '/lab-setup', label: 'Lab Setup', icon: 'Wrench' },
  { href: '/profile', label: 'My Profile', icon: 'User' },
];
