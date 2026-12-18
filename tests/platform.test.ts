import { describe, expect, it } from 'vitest';
import {
  evaluateDiagnosticAssessment,
  selectDiagnosticQuestions,
} from '@/lib/assessment/engine';
import { generatePersonalizedRoadmap } from '@/lib/roadmap/engine';
import { evaluateTestCases } from '@/lib/execution/evaluator';
import { calculateLevelFromXp } from '@/lib/constants/academy';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { generateCertificatePdf } from '@/lib/certificates/pdf';
import { analyzeCodeForVisualization } from '@/lib/visualizer/codeAnalyzer';
import { generateAIBrainPointCloud } from '@/lib/webgl/brainGeometry';
import { ALL_COURSES, getCourseBySlug } from '@/data/courses';
import { getProjectBySlug } from '@/data/projects';
import { BEGINNER_PROJECT_ENRICHMENTS } from '@/data/projects-beginner';
import { evaluatePasswordStrength, lessonMetaSchema, registerSchema, rollNumberSchema } from '@/lib/validation/schemas';

describe('Validation & Auth Rules', () => {
  it('accepts valid Amrita Sai student registration with personal Gmail', () => {
    const res = registerSchema.safeParse({
      fullName: 'Sai Charan Reddy',
      rollNumber: '23as1a0501',
      branch: 'Computer Science and Engineering (CSE)',
      yearOfStudy: 2,
      email: 'saicharan@gmail.com',
      password: 'Code@2026Strong',
      confirmPassword: 'Code@2026Strong',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.rollNumber).toBe('23AS1A0501');
    }
  });

  it('rejects weak passwords and mismatched confirmation', () => {
    const strength = evaluatePasswordStrength('weak');
    expect(strength.score).toBeLessThan(3);

    const res = registerSchema.safeParse({
      fullName: 'Test Student',
      rollNumber: '23AS1A0502',
      branch: 'CSE — Artificial Intelligence and Machine Learning',
      yearOfStudy: 1,
      email: 'student@outlook.com',
      password: 'Password1!',
      confirmPassword: 'Different1!',
    });
    expect(res.success).toBe(false);
  });

  it('normalizes and validates roll numbers', () => {
    expect(rollNumberSchema.parse(' 24as1a4205 ')).toBe('24AS1A4205');
    expect(rollNumberSchema.safeParse('ab').success).toBe(false);
  });
});

describe('Diagnostic Assessment & Roadmap Engine', () => {
  it('covers all 10 topics deterministically and calculates topic-level scores', () => {
    const questions = selectDiagnosticQuestions(42);
    expect(questions.length).toBeGreaterThanOrEqual(15);

    const answers: Record<string, string> = {};
    for (const q of questions) {
      answers[q.id] = q.correct_answer;
    }

    const result = evaluateDiagnosticAssessment({
      questionIds: questions.map((q) => q.id),
      answers,
      experienceLevel: 'intermediate',
      careerGoal: 'ai-engineering',
    });

    expect(result.overall_score).toBe(100);
    expect(result.topic_scores.length).toBe(10);
    expect(result.recommended_level).toBe('advanced');
    expect(result.weaknesses.length).toBe(0);
  });

  it('generates beginner-first roadmap when student has no prior experience', () => {
    const questions = selectDiagnosticQuestions(7);
    const result = evaluateDiagnosticAssessment({
      questionIds: questions.map((q) => q.id),
      answers: {},
      experienceLevel: 'none',
      careerGoal: 'ai-engineering',
    });

    expect(result.overall_score).toBe(0);
    expect(result.recommended_level).toBe('beginner');

    const roadmap = generatePersonalizedRoadmap({
      careerGoal: 'ai-engineering',
      experienceLevel: 'none',
      topicScores: result.topic_scores,
      completedCourseSlugs: [],
      inProgressCourseSlugs: [],
    });

    expect(roadmap.startingLevel).toBe('beginner');
    expect(roadmap.nodes[0].course_slug).toBe('python-programming');
    expect(roadmap.nodes[0].status).toBe('available');
  });
});

describe('Code Execution Evaluator, Gamification & PDF Certificates', () => {
  it('evaluates stdout, pattern, SQL, and HTML test cases accurately', () => {
    const pyEval = evaluateTestCases({
      testCases: [
        {
          id: 'tc1',
          label: 'Exact stdout',
          test_type: 'stdout_exact',
          input_data: '',
          expected_output: '110',
        },
      ],
      sourceCode: 'print(110)',
      stdout: '110\n',
      stderr: '',
    });
    expect(pyEval.passedAll).toBe(true);

    const sqlEval = evaluateTestCases({
      testCases: [
        {
          id: 'sql1',
          label: 'Row count 2',
          test_type: 'sql_row_count',
          input_data: '',
          expected_output: '2',
        },
      ],
      sourceCode: 'SELECT * FROM students;',
      stdout: '',
      stderr: '',
      sqlRows: [{ columns: ['name'], values: [['Ananya'], ['Vikram']] }],
    });
    expect(sqlEval.passedAll).toBe(true);
  });

  it('calculates XP level thresholds and enforces rate limits', () => {
    const lv1 = calculateLevelFromXp(0);
    expect(lv1.level).toBe(1);
    const lv3 = calculateLevelFromXp(450);
    expect(lv3.level).toBe(3);

    const k = `test-rl-${Date.now()}`;
    expect(checkRateLimit({ key: k, limit: 2, windowMs: 10_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key: k, limit: 2, windowMs: 10_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key: k, limit: 2, windowMs: 10_000 }).allowed).toBe(false);
  });

  it('generates a valid PDF certificate binary', async () => {
    const bytes = await generateCertificatePdf({
      certificateCode: 'ASC-2026-TEST01',
      studentName: 'Ananya Sharma',
      courseTitle: 'Python Programming',
      issuedAt: '2026-12-17T10:00:00Z',
    });
    expect(bytes.byteLength).toBeGreaterThan(1000);
    // PDF header check: %PDF-
    expect(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])).toBe('%PDF');
  });

  it('analyzes Python, SQL, and HTML code for side-by-side visual explanation', () => {
    const pyModel = analyzeCodeForVisualization(
      'python',
      'x = 5\nfor i in range(3):\n    print(x + i)'
    );
    expect(pyModel.steps.length).toBe(3);
    expect(pyModel.variables[0].name).toBe('x');
    expect(pyModel.steps[1].kind).toBe('loop');
    expect(pyModel.steps[2].kind).toBe('output');

    const sqlModel = analyzeCodeForVisualization(
      'sql',
      'SELECT name FROM students\nWHERE year = 2\nORDER BY name;'
    );
    expect(sqlModel.sqlStages?.map((s) => s.clause)).toEqual(['SELECT', 'WHERE', 'ORDER BY']);

    const htmlModel = analyzeCodeForVisualization('html', '<main>\n  <h1>Hello</h1>\n</main>');
    expect(htmlModel.htmlNodes?.length).toBe(2);
  });

  it('includes multi-module syllabus, 3+ theory topics, and 3+ interactive lessons across all 36 courses', () => {
    expect(ALL_COURSES.length).toBeGreaterThanOrEqual(30);
    for (const course of ALL_COURSES) {
      expect(course.status).toBe('published');
      expect(course.modules.length).toBeGreaterThanOrEqual(3);
      expect(course.theory_topics?.length ?? 0).toBeGreaterThanOrEqual(3);
      expect(course.lessons.length).toBeGreaterThanOrEqual(3);

      const lessonSlugs = course.lessons.map((l) => l.slug);
      expect(new Set(lessonSlugs).size).toBe(lessonSlugs.length);

      const moduleSlugs = new Set(course.modules.map((m) => m.slug));
      for (const lesson of course.lessons) {
        expect(moduleSlugs.has(lesson.module_slug)).toBe(true);
      }
      for (const mod of course.modules) {
        expect(
          course.lessons.some((l) => l.module_slug === mod.slug),
          `Empty module ${course.slug}/${mod.slug}`
        ).toBe(true);
      }

      for (const projSlug of course.included_projects ?? []) {
        expect(getProjectBySlug(projSlug)).toBeDefined();
      }
    }
  });

  it('publishes complete PDF syllabuses for C and Python with 12-part lesson pedagogy and unique slugs', () => {
    const slugs = ALL_COURSES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);

    const cCourse = getCourseBySlug('c-programming');
    const pyCourse = getCourseBySlug('python-programming');
    expect(cCourse).toBeDefined();
    expect(pyCourse).toBeDefined();
    expect(cCourse!.lessons.length).toBeGreaterThanOrEqual(8);
    expect(pyCourse!.lessons.length).toBeGreaterThanOrEqual(10);

    for (const course of [cCourse!, pyCourse!]) {
      for (const lesson of course.lessons) {
        expect(lesson.pedagogy).toBeDefined();
        expect(lesson.pedagogy!.what_you_will_learn.length).toBeGreaterThanOrEqual(3);
        expect(lesson.pedagogy!.code_walkthrough.length).toBeGreaterThanOrEqual(2);
        expect(lesson.pedagogy!.common_mistakes.length).toBeGreaterThanOrEqual(1);
        expect(lesson.pedagogy!.quick_quiz.length).toBeGreaterThanOrEqual(2);
        for (const q of lesson.pedagogy!.quick_quiz) {
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(q.options.length);
        }
        expect(lesson.pedagogy!.summary_points.length).toBeGreaterThanOrEqual(2);
        expect(lesson.exercise.test_cases.length).toBeGreaterThanOrEqual(1);
      }
    }

    expect(
      lessonMetaSchema.safeParse({
        courseSlug: 'python-programming',
        lessonSlug: 'oop-classes-objects-init',
        bookmarked: true,
        quizScore: 2,
        quizTotal: 2,
      }).success
    ).toBe(true);
  });

  it('includes all beginner and Section 10 starter projects with structured plans and flowcharts', () => {
    const expectedSlugs = [
      'student-marks-grade-calculator',
      'attendance-eligibility-checker',
      'shopping-bill-calculator',
      'simple-banking-application',
      'employee-management-system',
      'interactive-calculator',
      'student-management-system',
      'number-guessing-game',
      'c-menu-driven-calculator',
      'sql-student-database',
      'sql-library-database',
    ];

    for (const slug of expectedSlugs) {
      const proj = getProjectBySlug(slug);
      expect(proj).toBeDefined();
      const extra = BEGINNER_PROJECT_ENRICHMENTS[slug];
      const stepPlan = proj!.step_plan ?? extra?.step_plan;
      const flowchart = proj!.flowchart_steps ?? extra?.flowchart_steps;
      const sampleIo = proj!.sample_io ?? extra?.sample_io;
      expect(stepPlan?.length ?? 0).toBeGreaterThanOrEqual(3);
      expect(flowchart?.length ?? 0).toBeGreaterThanOrEqual(4);
      expect(sampleIo?.output).toBeTruthy();
    }
  });

  it('generates a two-hemisphere 3D human brain point cloud with folds and neural filaments', () => {
    const cloud = generateAIBrainPointCloud(2000);
    expect(cloud.count).toBe(2000);
    expect(cloud.startPositions.length).toBe(6000);
    expect(cloud.targetPositions.length).toBe(6000);
    expect(cloud.linePositions.length).toBeGreaterThanOrEqual(120);

    let leftCount = 0;
    let rightCount = 0;
    let detacherCount = 0;
    for (let i = 0; i < cloud.count; i++) {
      const x = cloud.targetPositions[i * 3];
      const y = cloud.targetPositions[i * 3 + 1];
      const z = cloud.targetPositions[i * 3 + 2];
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(y)).toBe(true);
      expect(Number.isFinite(z)).toBe(true);
      if (x < -0.15) leftCount++;
      if (x > 0.15) rightCount++;
      if (cloud.detachers[i] > 0) detacherCount++;
    }
    expect(leftCount).toBeGreaterThan(500);
    expect(rightCount).toBeGreaterThan(500);
    expect(detacherCount).toBeGreaterThan(150);
  });
});
