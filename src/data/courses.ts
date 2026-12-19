import { PUBLISHED_COURSES } from './courses-published';
import { PLANNED_COURSES } from './courses-catalog';
import { COURSE_SYLLABI_A, type CourseSyllabusSupplement } from './course-syllabi-a';
import { COURSE_SYLLABI_B } from './course-syllabi-b';
import type { CourseDefinition, LessonDefinition } from '@/types/database';

const ALL_SYLLABI: Record<string, CourseSyllabusSupplement> = {
  ...COURSE_SYLLABI_A,
  ...COURSE_SYLLABI_B,
};

function enrichCourseSyllabus(course: CourseDefinition): CourseDefinition {
  const supplement = ALL_SYLLABI[course.slug];
  if (!supplement) {
    return course;
  }

  const firstModuleSlug = supplement.modules[0].slug;
  const existingSlugs = new Set(course.lessons.map((l) => l.slug));

  const baseLessons: LessonDefinition[] = course.lessons.map((lesson, idx) => ({
    ...lesson,
    module_slug: firstModuleSlug,
    sort_order: idx + 1,
  }));

  const extraLessons: LessonDefinition[] = supplement.additional_lessons
    .filter((l) => !existingSlugs.has(l.slug))
    .map((lesson, idx) => ({
      ...lesson,
      sort_order: baseLessons.length + idx + 1,
    }));

  const lessons = [...baseLessons, ...extraLessons];

  return {
    ...course,
    theory_topics: supplement.theory_topics,
    modules: supplement.modules,
    lessons,
    completion_criteria: `Complete all ${lessons.length} interactive lessons across ${supplement.modules.length} modules and pass automated test cases.`,
  };
}

export const ALL_COURSES: CourseDefinition[] = (() => {
  const publishedSlugs = new Set(PUBLISHED_COURSES.map((c) => c.slug));
  const raw = [
    ...PUBLISHED_COURSES,
    ...PLANNED_COURSES.filter((c) => !publishedSlugs.has(c.slug)),
  ];
  return raw.map(enrichCourseSyllabus);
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

export const CATALOG_COURSE_SLUGS = ['c-programming', 'python-programming'] as const;

export function getCatalogCourses(): CourseDefinition[] {
  return CATALOG_COURSE_SLUGS.map((slug) => getCourseBySlug(slug)).filter(
    (c): c is CourseDefinition => Boolean(c)
  );
}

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
