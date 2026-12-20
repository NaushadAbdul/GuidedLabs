import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { isPrivilegedRole, requireAdminApi } from '@/lib/admin/auth';
import { DEFAULT_AI_SETTINGS, DEFAULT_GENERAL_SETTINGS } from '@/lib/admin/settings';
import {
  computePerformanceTier,
  computeStudentXpAnalytics,
} from '@/lib/admin/student-analytics';
import {
  courseGenerationConfigSchema,
  validateGeneratedCourse,
} from '@/lib/ai/course-generator-schemas';
import { extractJsonText } from '@/lib/ai/gemini-client';
import { isCollegeEmail } from '@/lib/constants/academy';
import { chunkPdfPages, reconstructPageTextAndHeadings } from '@/lib/pdf/extractor';
import type { LessonDefinition } from '@/types/database';

describe('Admin RBAC & Settings Defaults', () => {
  it('allows only admin and faculty roles', () => {
    expect(isPrivilegedRole('admin')).toBe(true);
    expect(isPrivilegedRole('faculty')).toBe(true);
    expect(isPrivilegedRole('student')).toBe(false);
    expect(isPrivilegedRole(undefined)).toBe(false);
    expect(isPrivilegedRole(null)).toBe(false);
  });

  it('provides safe default general & AI platform settings', () => {
    expect(DEFAULT_GENERAL_SETTINGS.registration_open).toBe(true);
    expect(DEFAULT_GENERAL_SETTINGS.auto_issue_certificates).toBe(true);
    expect(DEFAULT_AI_SETTINGS.ai_enabled).toBe(true);
    expect(DEFAULT_AI_SETTINGS.rate_limit_per_10min).toBe(15);
    expect(DEFAULT_AI_SETTINGS.allowed_actions).toContain('debug');
  });
});

describe('Individual Student XP Trend & Domain Policy', () => {
  const fixedNow = Date.UTC(2026, 11, 20, 12, 0, 0);
  const isoDaysAgo = (daysAgo: number) =>
    new Date(fixedNow - daysAgo * 86_400_000).toISOString();

  it('detects increasing XP trend when recent 7d exceeds previous 7d', () => {
    const res = computeStudentXpAnalytics(
      [
        { id: '1', amount: 100, source_type: 'lesson', source_ref: 'intro', created_at: isoDaysAgo(20) },
        { id: '2', amount: 40, source_type: 'exercise', source_ref: 'ex1', created_at: isoDaysAgo(9) },
        { id: '3', amount: 120, source_type: 'module_exam', source_ref: 'm1', created_at: isoDaysAgo(2) },
      ],
      fixedNow
    );
    expect(res.totalXp).toBe(260);
    expect(res.xpPrev7d).toBe(40);
    expect(res.xpLast7d).toBe(120);
    expect(res.xpDelta7d).toBe(80);
    expect(res.xpTrend).toBe('increasing');
    expect(res.xpTimeline14d).toHaveLength(14);
    expect(res.xpTimeline14d[13].cumulativeXp).toBe(260);
  });

  it('detects decreasing XP trend when recent 7d drops below previous 7d', () => {
    const res = computeStudentXpAnalytics(
      [
        { id: '1', amount: 150, source_type: 'lesson', source_ref: 'l1', created_at: isoDaysAgo(10) },
        { id: '2', amount: 30, source_type: 'daily_challenge', source_ref: 'd1', created_at: isoDaysAgo(1) },
      ],
      fixedNow
    );
    expect(res.xpPrev7d).toBe(150);
    expect(res.xpLast7d).toBe(30);
    expect(res.xpDelta7d).toBe(-120);
    expect(res.xpTrend).toBe('decreasing');
  });

  it('classifies student performance tiers accurately', () => {
    expect(
      computePerformanceTier({
        overallCourseProgressPercent: 75,
        exercisePassRate: 85,
        exercisesAttempted: 10,
        xpTrend: 'increasing',
        totalXp: 400,
      })
    ).toBe('excellent');

    expect(
      computePerformanceTier({
        overallCourseProgressPercent: 0,
        exercisePassRate: 0,
        exercisesAttempted: 0,
        xpTrend: 'inactive',
        totalXp: 0,
      })
    ).toBe('at_risk');
  });

  it('permits only @amritasai.org.in emails', () => {
    expect(isCollegeEmail('23as1a0501@amritasai.org.in')).toBe(true);
    expect(isCollegeEmail('student@gmail.com')).toBe(false);
    expect(isCollegeEmail('student@amritasai.edu.in')).toBe(false);
  });
});

describe('AI PDF-to-Course Generator Pipeline & Validation', () => {
  it('uses Draft, 10 modules, and 20 lessons as default course config', () => {
    const cfg = courseGenerationConfigSchema.parse({
      title: 'Java Programming',
    });
    expect(cfg.status).toBe('draft');
    expect(cfg.targetModules).toBe(10);
    expect(cfg.targetLessons).toBe(20);
    expect(cfg.allowAdaptiveStructure).toBe(true);
  });

  it('extracts headings, preserves page numbers, and chunks large PDFs cleanly', () => {
    const reconstructed = reconstructPageTextAndHeadings([
      { str: '1. Introduction to Java', transform: [18, 0, 0, 18, 40, 720], height: 18 },
      { str: 'Java is a class-based object-oriented language.', transform: [11, 0, 0, 11, 40, 690], height: 11 },
    ]);
    expect(reconstructed.headings).toContain('1. Introduction to Java');
    expect(reconstructed.text).toContain('Java is a class-based');

    const pages = Array.from({ length: 35 }, (_, idx) => ({
      pageNumber: idx + 1,
      text: `Page ${idx + 1} content explaining Java concepts.`,
      headings: [`Topic ${idx + 1}`],
      charCount: 50,
      needsOcr: false,
    }));

    const chunks = chunkPdfPages(pages, 15, 25000);
    expect(chunks.length).toBe(3);
    expect(chunks[0].startPage).toBe(1);
    expect(chunks[0].endPage).toBe(15);
    expect(chunks[2].startPage).toBe(31);
    expect(chunks[2].endPage).toBe(35);
    expect(chunks[1].text).toContain('--- PAGE 20 ---');
  });

  it('validates generated modules, lessons, quiz bounds, and exercise completeness', () => {
    const ok = validateGeneratedCourse({
      modules: [
        {
          slug: 'module-1',
          title: 'Module 1: Basics',
          description: 'Core basics',
          sort_order: 1,
        },
      ],
      lessons: [
        {
          slug: 'java-variables',
          module_slug: 'module-1',
          title: 'Java Variables',
          concept_summary: 'Learn primitive variables in Java.',
          content_markdown:
            '## Variables in Java\nVariables store typed data in memory such as int, double, and boolean.',
          example_code: 'public class Main { public static void main(String[] args) { int x = 5; System.out.println(x); } }',
          example_explanation: 'Declares an integer variable x and prints it.',
          difficulty: 'beginner',
          estimated_minutes: 15,
          xp_reward: 50,
          sort_order: 1,
          source_pages: [1, 2],
          exercise: {
            id: 'java-variables-ex',
            title: 'Print Variable',
            prompt_markdown: 'Declare int age = 20 and print it.',
            language: 'java',
            starter_code: 'public class Main {\n  public static void main(String[] args) {\n  }\n}',
            solution_code: 'public class Main {\n  public static void main(String[] args) {\n    int age = 20;\n    System.out.println(age);\n  }\n}',
            solution_explanation: 'Assigns 20 to age and prints it.',
            hints: ['Use int age = 20;'],
            xp_reward: 40,
            test_cases: [
              {
                id: 'tc1',
                label: 'Prints 20',
                test_type: 'stdout_contains',
                input_data: '',
                expected_output: '20',
              },
            ],
          },
          pedagogy: {
            what_you_will_learn: ['Declare variables', 'Print output'],
            simple_explanation: 'Variables are labeled boxes.',
            real_life_example: {
              scenario: 'Scoreboard',
              story: 'A scoreboard stores numbers.',
              code_connection: 'int score = 10;',
            },
            code_walkthrough: [{ line: 'int x = 5;', explanation: 'Stores 5' }],
            expected_output: '5',
            suggested_modifications: ['Change 5 to 10'],
            common_mistakes: [{ wrong: 'x = 5;', why: 'Missing type', fix: 'int x = 5;' }],
            quick_quiz: [
              {
                id: 'q1',
                prompt: 'Which type stores whole numbers?',
                options: ['int', 'String'],
                correctIndex: 0,
                explanation: 'int stores integers.',
              },
            ],
            challenge_problem: {
              title: 'Age Print',
              prompt: 'Print your age',
              starter_code: '// code',
              expected_hint: 'Use System.out.println',
            },
            summary_points: ['Variables need types', 'Use int for integers'],
          },
        },
      ],
    });
    expect(ok.valid).toBe(true);

    const broken = validateGeneratedCourse({
      modules: [
        { slug: 'module-1', title: 'Module 1', description: 'Basics', sort_order: 1 },
      ],
      lessons: [
        {
          slug: 'bad-lesson',
          module_slug: 'missing-module',
          title: 'Bad Lesson',
          concept_summary: '',
          content_markdown: 'short',
          example_code: '',
          example_explanation: '',
          difficulty: 'beginner',
          estimated_minutes: 10,
          xp_reward: 50,
          sort_order: 1,
          source_pages: [],
          exercise: {
            id: 'ex',
            title: 'Ex',
            prompt_markdown: 'Prompt',
            language: 'java',
            starter_code: '',
            solution_code: '',
            solution_explanation: '',
            hints: [],
            xp_reward: 40,
            test_cases: [],
          },
          pedagogy: {
            what_you_will_learn: [],
            simple_explanation: '',
            real_life_example: { scenario: '', story: '', code_connection: '' },
            code_walkthrough: [],
            expected_output: '',
            suggested_modifications: [],
            common_mistakes: [],
            quick_quiz: [
              { id: 'q', prompt: 'Q', options: ['A', 'B'], correctIndex: 5, explanation: 'Bad' },
            ],
            challenge_problem: { title: '', prompt: '', starter_code: '', expected_hint: '' },
            summary_points: [],
          },
        } as LessonDefinition,
      ],
    });
    expect(broken.valid).toBe(false);
    expect(broken.issues.some((i) => i.code === 'ORPHAN_LESSON')).toBe(true);
    expect(broken.issues.some((i) => i.code === 'INVALID_QUIZ_INDEX')).toBe(true);
  });

  it('rejects unauthenticated callers from admin AI generator APIs', async () => {
    const req = new Request('http://localhost/api/admin/ai-course-generator/publish', {
      method: 'POST',
    });
    const res = await requireAdminApi(req);
    expect(res.admin).toBeNull();
    expect(res.errorResponse).not.toBeNull();
  });

  it('parses a real multi-page educational PDF binary and preserves page numbers', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pageTexts = [
      '1. Java Fundamentals: Variables store typed data such as int, double, and boolean.',
      '2. Control Flow: Conditional statements and loops control execution order in Java.',
      '3. Object-Oriented Programming: Classes, objects, inheritance, and polymorphism.',
    ];
    for (const txt of pageTexts) {
      const page = doc.addPage([600, 800]);
      page.drawText(txt, { x: 40, y: 720, size: 14, font });
    }
    const bytes = await doc.save();

    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loaded = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
    expect(loaded.numPages).toBe(3);

    const extractedPages = [];
    for (let p = 1; p <= loaded.numPages; p++) {
      const page = await loaded.getPage(p);
      const tc = await page.getTextContent();
      const { text, headings } = reconstructPageTextAndHeadings(
        tc.items as { str?: string; transform?: number[]; height?: number }[]
      );
      extractedPages.push({
        pageNumber: p,
        text,
        headings,
        charCount: text.replace(/\s+/g, '').length,
        needsOcr: false,
      });
    }

    const chunks = chunkPdfPages(extractedPages, 2, 25000);
    expect(chunks.length).toBe(2);
    expect(chunks[0].text).toContain('--- PAGE 1 ---');
    expect(chunks[0].text).toContain('Java Fundamentals');
    expect(chunks[1].text).toContain('--- PAGE 3 ---');
    expect(chunks[1].text).toContain('Object-Oriented Programming');
  });

  it('extracts outer JSON cleanly even when content_markdown embeds ```sql code blocks', () => {
    const raw = JSON.stringify({
      title: 'SQL Joins',
      content_markdown: 'Example:\n```sql\nSELECT * FROM users;\n```\nEnd.',
    });
    const extracted = extractJsonText(raw);
    expect(JSON.parse(extracted).title).toBe('SQL Joins');

    const fencedOuter = '```json\n' + raw + '\n```';
    expect(JSON.parse(extractJsonText(fencedOuter)).title).toBe('SQL Joins');
  });
});
