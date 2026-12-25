import { ALL_COURSES, CATALOG_COURSE_SLUGS } from '@/data/courses';
import { deleteCacheKey, getCachedJson, setCachedJson } from '@/lib/cache/redis-cache';
import { getAdminDb } from '@/lib/firebase/admin';
import type {
  CourseDefinition,
  CourseModuleDefinition,
  LessonDefinition,
} from '@/types/database';

export interface StoredCourseMeta extends CourseDefinition {
  source?: 'static' | 'firestore';
  storage_mode?: 'embedded' | 'subcollections';
  updated_at?: string;
}

const STATIC_CATALOG_SET = new Set<string>(CATALOG_COURSE_SLUGS);

/**
 * Only C, C++, Java, and Python courses are shown across Admin Course Management
 * and Student Course Catalog.
 */
export const ALLOWED_COURSE_LANGUAGES = new Set<string>(['c', 'cpp', 'java', 'python']);

export function isAllowedCourseLanguage(course: Pick<CourseDefinition, 'primary_language'>): boolean {
  return ALLOWED_COURSE_LANGUAGES.has(String(course.primary_language ?? '').toLowerCase());
}

const COURSES_CACHE_KEY = 'courses:all:v1';
const COURSES_CACHE_TTL_SEC = 60;
let coursesCache: { data: StoredCourseMeta[]; expiresAt: number } | null = null;

export function invalidateCoursesCache(): void {
  coursesCache = null;
  void deleteCacheKey(COURSES_CACHE_KEY);
}

function normalizeCourseDoc(
  slug: string,
  raw: Record<string, unknown>,
  base?: CourseDefinition,
  subcollectionModules?: CourseModuleDefinition[],
  subcollectionLessons?: LessonDefinition[]
): CourseDefinition {
  const modules =
    subcollectionModules && subcollectionModules.length > 0
      ? subcollectionModules
      : Array.isArray(raw.modules) && raw.modules.length > 0
        ? (raw.modules as CourseModuleDefinition[])
        : base?.modules ?? [
            {
              slug: 'module-1',
              title: 'Module 1: Core Foundations',
              description: 'Core lessons and coding exercises.',
              sort_order: 1,
            },
          ];

  const lessons =
    subcollectionLessons !== undefined
      ? subcollectionLessons
      : Array.isArray(raw.lessons)
        ? (raw.lessons as LessonDefinition[])
        : base?.lessons ?? [];

  const merged: CourseDefinition = {
    slug,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : base?.title ?? slug,
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : base?.subtitle ?? '',
    description: typeof raw.description === 'string' ? raw.description : base?.description ?? '',
    category: (typeof raw.category === 'string'
      ? raw.category
      : base?.category ?? 'Programming Fundamentals') as CourseDefinition['category'],
    difficulty: (typeof raw.difficulty === 'string'
      ? raw.difficulty
      : base?.difficulty ?? 'beginner') as CourseDefinition['difficulty'],
    status: (typeof raw.status === 'string'
      ? raw.status
      : base?.status ?? 'draft') as CourseDefinition['status'],
    estimated_hours:
      typeof raw.estimated_hours === 'number' ? raw.estimated_hours : base?.estimated_hours ?? 6,
    xp_reward: typeof raw.xp_reward === 'number' ? raw.xp_reward : base?.xp_reward ?? 250,
    prerequisites: Array.isArray(raw.prerequisites)
      ? (raw.prerequisites as string[])
      : base?.prerequisites ?? [],
    learning_objectives: Array.isArray(raw.learning_objectives)
      ? (raw.learning_objectives as string[])
      : base?.learning_objectives ?? [],
    completion_criteria:
      typeof raw.completion_criteria === 'string' && raw.completion_criteria.trim()
        ? raw.completion_criteria
        : base?.completion_criteria ?? 'Complete all interactive lessons and automated exercises.',
    primary_language: (typeof raw.primary_language === 'string'
      ? raw.primary_language
      : base?.primary_language ?? 'python') as CourseDefinition['primary_language'],
    theory_topics: Array.isArray(raw.theory_topics)
      ? (raw.theory_topics as CourseDefinition['theory_topics'])
      : base?.theory_topics,
    included_projects: Array.isArray(raw.included_projects)
      ? (raw.included_projects as string[])
      : base?.included_projects,
    modules,
    lessons,
  };

  return merged;
}

async function loadSubcollectionCourseTree(
  courseSlug: string
): Promise<{ modules: CourseModuleDefinition[]; lessons: LessonDefinition[] }> {
  const db = getAdminDb();
  if (!db) return { modules: [], lessons: [] };

  const modulesSnap = await db
    .collection('courses')
    .doc(courseSlug)
    .collection('modules')
    .get()
    .catch(() => null);

  if (!modulesSnap || modulesSnap.empty) {
    return { modules: [], lessons: [] };
  }

  const modules = modulesSnap.docs
    .map((d) => ({ slug: d.id, ...(d.data() as Omit<CourseModuleDefinition, 'slug'>) }))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const lessonSnaps = await Promise.all(
    modulesSnap.docs.map((mDoc) =>
      mDoc.ref
        .collection('lessons')
        .get()
        .catch(() => null)
    )
  );

  const lessons: LessonDefinition[] = [];
  for (const snap of lessonSnaps) {
    if (!snap) continue;
    for (const lDoc of snap.docs) {
      lessons.push({
        slug: lDoc.id,
        ...(lDoc.data() as Omit<LessonDefinition, 'slug'>),
      });
    }
  }
  lessons.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return { modules, lessons };
}

export async function saveCourseWithSubcollections(params: {
  course: Omit<CourseDefinition, 'modules' | 'lessons'>;
  modules: CourseModuleDefinition[];
  lessons: LessonDefinition[];
  actorUid: string;
  sourcePdfName?: string;
  sourcePageCount?: number;
  unreadablePages?: number[];
}): Promise<void> {
  const db = getAdminDb();
  if (!db) {
    throw new Error('Firebase Admin Firestore is not configured.');
  }

  const {
    course,
    modules,
    lessons,
    actorUid,
    sourcePdfName,
    sourcePageCount,
    unreadablePages = [],
  } = params;

  const courseRef = db.collection('courses').doc(course.slug);
  const existingSnap = await courseRef.get();
  const now = new Date().toISOString();

  // Clear previous subcollection docs if overwriting an existing generated course
  if (existingSnap.exists) {
    const oldModulesSnap = await courseRef.collection('modules').get();
    const deleteOps: FirebaseFirestore.DocumentReference[] = [];
    for (const modDoc of oldModulesSnap.docs) {
      const oldLessonsSnap = await modDoc.ref.collection('lessons').get();
      for (const lDoc of oldLessonsSnap.docs) {
        deleteOps.push(lDoc.ref);
      }
      deleteOps.push(modDoc.ref);
    }
    for (let i = 0; i < deleteOps.length; i += 400) {
      const batch = db.batch();
      for (const ref of deleteOps.slice(i, i + 400)) {
        batch.delete(ref);
      }
      await batch.commit();
    }
  }

  // Write lightweight course metadata document (never embedding large lessons array)
  await courseRef.set({
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    category: course.category,
    difficulty: course.difficulty,
    status: course.status,
    estimated_hours: course.estimated_hours,
    xp_reward: course.xp_reward,
    prerequisites: course.prerequisites,
    learning_objectives: course.learning_objectives,
    completion_criteria: course.completion_criteria,
    primary_language: course.primary_language,
    storage_mode: 'subcollections',
    module_count: modules.length,
    lesson_count: lessons.length,
    deleted: false,
    ...(sourcePdfName ? { source_pdf_name: sourcePdfName } : {}),
    ...(typeof sourcePageCount === 'number' ? { source_page_count: sourcePageCount } : {}),
    ...(unreadablePages.length > 0 ? { unreadable_pages: unreadablePages } : {}),
    created_by: existingSnap.exists ? existingSnap.data()?.created_by ?? actorUid : actorUid,
    created_at: existingSnap.exists ? existingSnap.data()?.created_at ?? now : now,
    updated_by: actorUid,
    updated_at: now,
  });

  // Batch write modules and lessons under courses/{slug}/modules/{modSlug}/lessons/{lessonSlug}
  const writeOps: { ref: FirebaseFirestore.DocumentReference; data: Record<string, unknown> }[] = [];

  modules.forEach((mod, idx) => {
    writeOps.push({
      ref: courseRef.collection('modules').doc(mod.slug),
      data: {
        ...mod,
        sort_order: mod.sort_order ?? idx + 1,
        updated_at: now,
      },
    });
  });

  lessons.forEach((lesson, idx) => {
    writeOps.push({
      ref: courseRef
        .collection('modules')
        .doc(lesson.module_slug)
        .collection('lessons')
        .doc(lesson.slug),
      data: {
        ...lesson,
        sort_order: lesson.sort_order ?? idx + 1,
        updated_at: now,
      },
    });
  });

    for (let i = 0; i < writeOps.length; i += 400) {
    const batch = db.batch();
    for (const item of writeOps.slice(i, i + 400)) {
      batch.set(item.ref, item.data);
    }
    await batch.commit();
  }
  invalidateCoursesCache();
}

export async function getAllCoursesLive(): Promise<StoredCourseMeta[]> {
  if (coursesCache && Date.now() < coursesCache.expiresAt) {
    return coursesCache.data;
  }

  const distributedCached = await getCachedJson<StoredCourseMeta[]>(COURSES_CACHE_KEY);
  if (distributedCached && distributedCached.length > 0) {
    coursesCache = { data: distributedCached, expiresAt: Date.now() + COURSES_CACHE_TTL_SEC * 1000 };
    return distributedCached;
  }

  const staticBySlug = new Map<string, CourseDefinition>(
    ALL_COURSES.map((c) => [c.slug, c])
  );

  const db = getAdminDb();
  if (!db) {
    return ALL_COURSES.filter(isAllowedCourseLanguage).map((c) => ({ ...c, source: 'static' as const }));
  }

  try {
    const snap = await db.collection('courses').get();
    const result = new Map<string, StoredCourseMeta>();

    for (const course of ALL_COURSES) {
      result.set(course.slug, { ...course, source: 'static', storage_mode: 'embedded' });
    }

    const subcollectionDocs: FirebaseFirestore.QueryDocumentSnapshot[] = [];

    for (const doc of snap.docs) {
      const data = doc.data();
      if (data?.deleted === true) {
        result.delete(doc.id);
        continue;
      }
      if (data?.storage_mode === 'subcollections') {
        subcollectionDocs.push(doc);
        continue;
      }
      const base = staticBySlug.get(doc.id);
      const normalized = normalizeCourseDoc(doc.id, data, base);
      result.set(doc.id, {
        ...normalized,
        source: base ? 'static' : 'firestore',
        storage_mode: 'embedded',
        updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
      });
    }

    if (subcollectionDocs.length > 0) {
      // Batch-fetch all course modules and subcollection lessons in 2 queries instead of N * (1 + M) queries.
      const [allModulesSnap, allLessonsSnap] = await Promise.all([
        db.collectionGroup('modules').get().catch(() => null),
        db.collectionGroup('course_lessons').get().catch(() => null),
      ]);

      const modulesByCourse = new Map<string, CourseModuleDefinition[]>();
      for (const mDoc of allModulesSnap?.docs ?? []) {
        const segments = mDoc.ref.path.split('/');
        if (segments[0] !== 'courses' || segments.length < 4) continue;
        const cSlug = segments[1];
        if (!modulesByCourse.has(cSlug)) modulesByCourse.set(cSlug, []);
        modulesByCourse.get(cSlug)!.push({
          slug: mDoc.id,
          ...(mDoc.data() as Omit<CourseModuleDefinition, 'slug'>),
        });
      }

      const lessonsByCourse = new Map<string, LessonDefinition[]>();
      for (const lDoc of allLessonsSnap?.docs ?? []) {
        const segments = lDoc.ref.path.split('/');
        if (segments[0] !== 'courses' || segments.length < 6) continue;
        const cSlug = segments[1];
        if (!lessonsByCourse.has(cSlug)) lessonsByCourse.set(cSlug, []);
        lessonsByCourse.get(cSlug)!.push({
          slug: lDoc.id,
          ...(lDoc.data() as Omit<LessonDefinition, 'slug'>),
        });
      }

      for (const doc of subcollectionDocs) {
        const data = doc.data();
        const base = staticBySlug.get(doc.id);
        let modules = modulesByCourse.get(doc.id);
        let lessons = lessonsByCourse.get(doc.id);

        if (!modules || !lessons) {
          const fallbackTree = await loadSubcollectionCourseTree(doc.id);
          modules = fallbackTree.modules;
          lessons = fallbackTree.lessons;
        } else {
          modules.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
          lessons.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        }

        const normalized = normalizeCourseDoc(doc.id, data, base, modules, lessons);
        result.set(doc.id, {
          ...normalized,
          source: base ? 'static' : 'firestore',
          storage_mode: 'subcollections',
          updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
        });
      }
    }

    const list = Array.from(result.values()).filter(isAllowedCourseLanguage);
    coursesCache = { data: list, expiresAt: Date.now() + COURSES_CACHE_TTL_SEC * 1000 };
    void setCachedJson(COURSES_CACHE_KEY, list, COURSES_CACHE_TTL_SEC);
    return list;
  } catch {
    if (coursesCache) return coursesCache.data;
    return ALL_COURSES.filter(isAllowedCourseLanguage).map((c) => ({ ...c, source: 'static' as const }));
  }
}

export async function getPublishedCoursesLive(): Promise<CourseDefinition[]> {
  const all = await getAllCoursesLive();
  return all.filter((c) => c.status === 'published');
}

export async function getCatalogCoursesLive(): Promise<CourseDefinition[]> {
  const all = await getAllCoursesLive();
  return all.filter((c) => {
    if (c.source === 'firestore') {
      return c.status === 'published';
    }
    if (STATIC_CATALOG_SET.has(c.slug)) {
      return c.status === 'published';
    }
    // Also surface any planned static course if an admin explicitly published it in Firestore
    return c.status === 'published' && Boolean(c.updated_at);
  });
}

export async function getCourseBySlugLive(slug: string): Promise<StoredCourseMeta | undefined> {
  const db = getAdminDb();
  const staticCourse = ALL_COURSES.find((c) => c.slug === slug);

  if (!db) {
    return staticCourse ? { ...staticCourse, source: 'static' } : undefined;
  }

  try {
    const doc = await db.collection('courses').doc(slug).get();
    if (!doc.exists) {
      return staticCourse ? { ...staticCourse, source: 'static', storage_mode: 'embedded' } : undefined;
    }
    const data = doc.data()!;
    if (data.deleted === true) return undefined;

    if (data.storage_mode === 'subcollections') {
      const tree = await loadSubcollectionCourseTree(slug);
      const normalized = normalizeCourseDoc(slug, data, staticCourse, tree.modules, tree.lessons);
      return {
        ...normalized,
        source: staticCourse ? 'static' : 'firestore',
        storage_mode: 'subcollections',
        updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
      };
    }

    const normalized = normalizeCourseDoc(slug, data, staticCourse);
    return {
      ...normalized,
      source: staticCourse ? 'static' : 'firestore',
      storage_mode: 'embedded',
      updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
    };
  } catch {
    return staticCourse ? { ...staticCourse, source: 'static' } : undefined;
  }
}

export async function getLessonFromCourseLive(
  courseSlug: string,
  lessonSlug: string
): Promise<{ course: CourseDefinition; lesson: LessonDefinition; nextLesson: LessonDefinition | null } | null> {
  const course = await getCourseBySlugLive(courseSlug);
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
