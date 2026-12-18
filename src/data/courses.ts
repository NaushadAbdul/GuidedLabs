import { PUBLISHED_COURSES } from './courses-published';
import { PLANNED_COURSES } from './courses-catalog';
import type { CourseDefinition, LessonDefinition } from '@/types/database';

export const ALL_COURSES: CourseDefinition[] = (() => {
  const publishedSlugs = new Set(PUBLISHED_COURSES.map((c) => c.slug));
  return [
    ...PUBLISHED_COURSES,
    ...PLANNED_COURSES.filter((c) => !publishedSlugs.has(c.slug)),
  ];
})();

export const COURSE_CATEGORIES = [
  'All Tracks',
  'Programming Fundamentals',
  'Web Development',
  'Databases & Developer Tools',
  'Data Science & Machine Learning',
  'Generative AI & AI Engineering',
  'Advanced & Career Tracks',
] as const;

export function getCourseBySlug(slug: string): CourseDefinition | undefined {
  return ALL_COURSES.find((c) => c.slug === slug);
}

export function getPublishedCourses(): CourseDefinition[] {
  return ALL_COURSES.filter((c) => c.status === 'published');
}

export function getLessonFromCourse(
  courseSlug: string,
  lessonSlug: string
): { course: CourseDefinition; lesson: LessonDefinition; nextLesson: LessonDefinition | null } | null {
  const course = getCourseBySlug(courseSlug);
  if (!course || course.status !== 'published') return null;

  const sorted = [...course.lessons].sort((a, b) => a.sort_order - b.sort_order);
  const idx = sorted.findIndex((l) => l.slug === lessonSlug);
  if (idx === -1) return null;

  return {
    course,
    lesson: sorted[idx],
    nextLesson: idx + 1 < sorted.length ? sorted[idx + 1] : null,
  };
}
