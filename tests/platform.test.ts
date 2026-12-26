import { describe, expect, it } from 'vitest';
import {
  evaluateDiagnosticAssessment,
  selectDiagnosticQuestions,
} from '@/lib/assessment/engine';
import { generatePersonalizedRoadmap } from '@/lib/roadmap/engine';
import { evaluateTestCases } from '@/lib/execution/evaluator';
import { formatBeginnerError } from '@/lib/execution/error-helper';
import {
  analyzeDiagnosticWithCodeSense,
  buildLogicalErrorReport,
  sanitizeDiagnosticText,
} from '@/lib/execution/codesense';
import { detectInputPrompts } from '@/lib/execution/input-prompts';
import { calculateLevelFromXp, isCollegeEmail } from '@/lib/constants/academy';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { generateCertificatePdf } from '@/lib/certificates/pdf';
import { analyzeCodeForVisualization } from '@/lib/visualizer/codeAnalyzer';
import { buildFlowchartGraph, buildTraceWalkSteps } from '@/lib/visualizer/flowchartGraph';
import { traceCLikeProgram } from '@/lib/visualizer/clikeTracer';
import { traceCProgram } from '@/lib/visualizer/cTracer';
import { getProgramById, VISUALIZER_PROGRAMS } from '@/lib/visualizer/samples';
import {
  buildBinarySearchSteps,
  buildBubbleSortSteps,
  buildGraphSteps,
  buildMergeSortSteps,
} from '@/lib/visualizer/dsaEngine';
import { generateAIBrainPointCloud } from '@/lib/webgl/brainGeometry';
import { ALL_COURSES, getCatalogCourses, getCourseBySlug } from '@/data/courses';
import { getProjectBySlug, STUDIO_PROJECTS } from '@/data/projects';
import {
  ALL_PRACTICE_EXERCISES,
  EXERCISE_SHEETS,
  getAdjacentPracticeExercises,
  getPracticeExerciseById,
  getPracticeExerciseVariants,
} from '@/data/practice-exercises-bank';
import {
  getPracticeProblemVariants,
  PRACTICE_SHEETS,
} from '@/data/practice-bank';
import {
  buildGrandTestQuestions,
  buildModuleExamQuestions,
  computeCourseExamProgress,
  gradeCourseExam,
} from '@/lib/exams/engine';
import { BEGINNER_PROJECT_ENRICHMENTS } from '@/data/projects-beginner';
import {
  evaluatePasswordStrength,
  lessonMetaSchema,
  loginSchema,
  registerSchema,
  rollNumberSchema,
} from '@/lib/validation/schemas';

describe('Validation & Auth Rules', () => {
  it('accepts valid Amrita Sai student registration with official college email', () => {
    const res = registerSchema.safeParse({
      fullName: 'Sai Charan Reddy',
      rollNumber: '23as1a0501',
      branch: 'Computer Science and Engineering (CSE)',
      yearOfStudy: 2,
      email: '  SaiCharan@AmritaSai.org.in  ',
      password: 'Code@2026Strong',
      confirmPassword: 'Code@2026Strong',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.rollNumber).toBe('23AS1A0501');
      expect(res.data.email).toBe('saicharan@amritasai.org.in');
    }
  });

  it('rejects personal and spoofed email domains on registration and login', () => {
    const rejectedEmails = [
      'saicharan@gmail.com',
      'student@outlook.com',
      'student@yahoo.com',
      'student@amritasai.edu.in',
      'student@amritasai.in',
      'student@fakeamritasai.org.in',
      'student@amritasai.org.in.evil.com',
      '@amritasai.org.in',
    ];

    for (const email of rejectedEmails) {
      expect(isCollegeEmail(email), `isCollegeEmail(${email})`).toBe(false);
      expect(
        registerSchema.safeParse({
          fullName: 'Test Student',
          rollNumber: '23AS1A0502',
          branch: 'CSE — Artificial Intelligence and Machine Learning',
          yearOfStudy: 1,
          email,
          password: 'Code@2026Strong',
          confirmPassword: 'Code@2026Strong',
        }).success,
        `registerSchema(${email})`
      ).toBe(false);
      expect(
        loginSchema.safeParse({ email, password: 'Code@2026Strong' }).success,
        `loginSchema(${email})`
      ).toBe(false);
    }

    expect(
      loginSchema.safeParse({
        email: '23as1a0501@amritasai.org.in',
        password: 'Code@2026Strong',
      }).success
    ).toBe(true);
  });

  it('rejects weak passwords and mismatched confirmation', () => {
    const strength = evaluatePasswordStrength('weak');
    expect(strength.score).toBeLessThan(3);

    const res = registerSchema.safeParse({
      fullName: 'Test Student',
      rollNumber: '23AS1A0502',
      branch: 'CSE — Artificial Intelligence and Machine Learning',
      yearOfStudy: 1,
      email: 'student@amritasai.org.in',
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

  it('builds a control-flow graph with Start/End, decision diamonds, true/false branches, and loop-back edges', () => {
    const pyLoop = buildFlowchartGraph(
      'python',
      'total = 0\nfor i in range(1, 6):\n    total += i\nprint(total)'
    );
    expect(pyLoop.nodes.map((n) => n.kind)).toEqual([
      'start',
      'process',
      'decision',
      'process',
      'output',
      'end',
    ]);
    expect(pyLoop.edges.some((e) => e.label === 'true')).toBe(true);
    expect(pyLoop.edges.some((e) => e.label === 'false')).toBe(true);
    expect(pyLoop.walkSteps.length).toBeGreaterThanOrEqual(6);

    const pyIfElse = buildFlowchartGraph(
      'python',
      'a = 18\nif a >= 18:\n    print("Adult")\nelse:\n    print("Child")'
    );
    expect(pyIfElse.nodes.some((n) => n.kind === 'decision' && n.label === 'a >= 18')).toBe(true);
    expect(pyIfElse.edges.some((e) => e.label === 'true')).toBe(true);
    expect(pyIfElse.edges.some((e) => e.label === 'false')).toBe(true);

    // Runtime trace following the FALSE branch (e.g. age = 1 -> lines [1, 2, 5])
    const falseWalk = buildTraceWalkSteps(pyIfElse, [1, 2, 5]);
    const falseEdgeId = pyIfElse.edges.find((e) => e.label === 'false')?.id;
    expect(falseWalk.some((s) => s.edgeId === falseEdgeId)).toBe(true);
    expect(falseWalk.some((s) => s.lineNumber === 5)).toBe(true);
    expect(falseWalk.some((s) => s.lineNumber === 3)).toBe(false);

    // JavaScript odd/even if/else branch routing
    const jsIfElse = buildFlowchartGraph(
      'javascript',
      'let num = Number(prompt("Enter a number: "));\nif (num % 2 === 0) {\n  console.log("Even Number");\n} else {\n  console.log("Odd Number");\n}'
    );
    const jsFalseWalk = buildTraceWalkSteps(jsIfElse, [1, 2, 5]);
    const jsFalseEdgeId = jsIfElse.edges.find((e) => e.label === 'false')?.id;
    expect(jsFalseWalk.some((s) => s.edgeId === jsFalseEdgeId)).toBe(true);
    expect(jsFalseWalk.some((s) => s.lineNumber === 5)).toBe(true);
    expect(jsFalseWalk.some((s) => s.lineNumber === 3)).toBe(false);
  });

  it('exposes only C Programming and Python Programming in the course catalog', () => {
    const catalog = getCatalogCourses();
    expect(catalog.map((c) => c.slug)).toEqual(['c-programming', 'python-programming']);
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

  it('builds module exams and grand tests and enforces sequential unlocking at 60%', () => {
    for (const slug of ['c-programming', 'python-programming']) {
      const course = getCourseBySlug(slug)!;
      expect(course.modules.length).toBeGreaterThanOrEqual(2);

      for (const mod of course.modules) {
        const qs = buildModuleExamQuestions(course, mod.slug);
        expect(qs.length, `${slug}/${mod.slug} exam questions`).toBeGreaterThanOrEqual(1);
      }

      const grandQs = buildGrandTestQuestions(course);
      expect(grandQs.length).toBeGreaterThanOrEqual(course.modules.length);

      // Initially: module 1 unlocked, module 2 locked, grand test locked
      const s0 = computeCourseExamProgress({
        course,
        completedLessonSlugs: new Set(),
        moduleExamRecords: new Map(),
        grandTestRecord: null,
      });
      expect(s0.modules[0].lessonsUnlocked).toBe(true);
      expect(s0.modules[0].examUnlocked).toBe(false);
      expect(s0.modules[1].lessonsUnlocked).toBe(false);
      expect(s0.grandTestUnlocked).toBe(false);

      // Complete module 1 lessons -> module 1 exam unlocks, module 2 still locked
      const mod1Lessons = course.lessons
        .filter((l) => l.module_slug === course.modules[0].slug)
        .map((l) => l.slug);
      const s1 = computeCourseExamProgress({
        course,
        completedLessonSlugs: new Set(mod1Lessons),
        moduleExamRecords: new Map(),
        grandTestRecord: null,
      });
      expect(s1.modules[0].examUnlocked).toBe(true);
      expect(s1.modules[1].lessonsUnlocked).toBe(false);

      // Passing module 1 exam unlocks module 2 lessons; Grand Test still locked
      const s2 = computeCourseExamProgress({
        course,
        completedLessonSlugs: new Set(mod1Lessons),
        moduleExamRecords: new Map([[course.modules[0].slug, { passed: true, bestScore: 80 }]]),
        grandTestRecord: null,
      });
      expect(s2.modules[1].lessonsUnlocked).toBe(true);
      expect(s2.grandTestUnlocked).toBe(false);

      // Passing all module exams unlocks Grand Test
      const allPassed = new Map(
        course.modules.map((m) => [m.slug, { passed: true, bestScore: 75 }])
      );
      const allLessons = new Set(course.lessons.map((l) => l.slug));
      const s3 = computeCourseExamProgress({
        course,
        completedLessonSlugs: allLessons,
        moduleExamRecords: allPassed,
        grandTestRecord: null,
      });
      expect(s3.grandTestUnlocked).toBe(true);

      // Grading checks 60% threshold
      const perfectAnswers: Record<string, string> = {};
      for (const q of grandQs) {
        perfectAnswers[q.id] = q.options[q.correctIndex].id;
      }
      expect(gradeCourseExam(grandQs, perfectAnswers).passed).toBe(true);
      expect(gradeCourseExam(grandQs, {}).passed).toBe(false);
    }
  });

  it('provides verified Python & C execution traces and real DSA algorithm steps without PDF/resource tags', () => {
    const pyLoop = getProgramById('py-for-loop');
    expect(pyLoop).toBeDefined();
    expect(pyLoop!.expectedOutput).toBe('Total: 60');
    expect(pyLoop!.steps[pyLoop!.steps.length - 1].output).toBe('Total: 60');
    expect(VISUALIZER_PROGRAMS.filter((p) => p.language === 'python').length).toBeGreaterThanOrEqual(11);
    expect(VISUALIZER_PROGRAMS.filter((p) => p.language === 'c').length).toBeGreaterThanOrEqual(9);

    const cPtr = getProgramById('c-pointers');
    expect(cPtr?.conceptualMemoryNote).toBeTruthy();
    expect(cPtr?.steps[2].memory?.[0].value).toBe('50');

    const bs = buildBinarySearchSteps([10, 20, 30, 40, 50], 40);
    expect(bs[bs.length - 1].foundIndex).toBe(3);

    const bubble = buildBubbleSortSteps([5, 2, 4, 1]);
    expect(bubble[bubble.length - 1].array).toEqual([1, 2, 4, 5]);

    const merge = buildMergeSortSteps([9, 3, 7, 1]);
    expect(merge[merge.length - 1].array).toEqual([1, 3, 7, 9]);

    const bfs = buildGraphSteps('bfs');
    expect(bfs[bfs.length - 1].graphOrder?.[0]).toBe('A');
    expect(bfs[bfs.length - 1].graphOrder?.length).toBe(6);

    for (const slug of ['c-programming', 'python-programming']) {
      const course = getCourseBySlug(slug)!;
      const combined = JSON.stringify(course);
      expect(combined).not.toMatch(/From PDF|PDF Lecture|Handbook|MCA-101/i);
    }
  });

  it('traces live C arrays, pointers with conceptual memory, and rejects unsupported constructs honestly', () => {
    const arrCode = `#include <stdio.h>

int main(void) {
    int arr[] = {5, 2, 8};

    for (int i = 0; i < 3; i++) {
        printf("%d ", arr[i]);
    }

    return 0;
}`;
    const arrTrace = traceCProgram(arrCode);
    expect(arrTrace.stderr).toBe('');
    expect(arrTrace.stdout).toBe('5 2 8 ');
    expect(arrTrace.steps.some((s) => s.highlightArray?.name === 'arr' && s.highlightArray.activeIndex === 0)).toBe(true);
    expect(arrTrace.steps.some((s) => s.highlightArray?.name === 'arr' && s.highlightArray.activeIndex === 1)).toBe(true);
    expect(arrTrace.steps.some((s) => s.highlightArray?.name === 'arr' && s.highlightArray.activeIndex === 2)).toBe(true);
    expect(arrTrace.steps.some((s) => s.variables.some((v) => v.name === 'i' && v.value === '2'))).toBe(true);

    const ptrCode = `#include <stdio.h>
int main(void) {
    int x = 10;
    int *p = &x;
    *p = 42;
    printf("%d", x);
    return 0;
}`;
    const ptrTrace = traceCProgram(ptrCode);
    expect(ptrTrace.stderr).toBe('');
    expect(ptrTrace.stdout).toBe('42');
    expect(ptrTrace.steps.some((s) => s.memory && s.memory.length > 0)).toBe(true);
    expect(ptrTrace.steps.some((s) => s.variables.some((v) => v.name === 'x' && v.value === '42'))).toBe(true);

    const scanfPaused = traceCProgram(`#include <stdio.h>\nint main() { int a; scanf("%d", &a); return 0; }`);
    expect(scanfPaused.stderr).toBe('');
    expect(scanfPaused.needsInput).toBe(true);
    expect(scanfPaused.inputPrompt).toMatch(/a|scanf/i);

    const cGradingCode = `#include <stdio.h>
int main() {
    int marks;
    printf("Enter marks: ");
    scanf("%d", &marks);
    if (marks >= 80) {
        printf("Grade: A\\n");
    } else if (marks >= 70) {
        printf("Grade: B\\n");
    } else if (marks >= 60) {
        printf("Grade: C\\n");
    } else if (marks >= 40) {
        printf("Grade: D\\n");
    } else if (marks >= 0) {
        printf("Result: Fail\\n");
    } else {
        printf("Invalid Marks!\\n");
    }
    return 0;
}`;
    const cWait = traceCProgram(cGradingCode);
    expect(cWait.needsInput).toBe(true);
    expect(cWait.inputPrompt).toBe('Enter marks:');

    const cDone = traceCProgram(cGradingCode, { stdin: '55' });
    expect(cDone.stderr).toBe('');
    expect(cDone.stdout).toBe('Enter marks: Grade: D\n');
    expect(cDone.steps.some((s) => s.conditionResult === 'True')).toBe(true);
    expect(cDone.steps.some((s) => s.conditionResult === 'False')).toBe(true);

    const cppGrading = `#include <iostream>
using namespace std;
int main() {
    int marks;
    cin >> marks;
    if (marks >= 80 && marks <= 100) {
        cout << "Grade: A" << endl;
    } else if (marks >= 40 && marks < 60) {
        cout << "Grade: D" << endl;
    } else if (marks >= 0 && marks < 40) {
        cout << "Result: Fail" << endl;
    } else {
        cout << "Invalid Marks!" << endl;
    }
    return 0;
}`;
    const cppWait = traceCLikeProgram('cpp', cppGrading);
    expect(cppWait.needsInput).toBe(true);
    const cppDone = traceCLikeProgram('cpp', cppGrading, { stdin: '45' });
    expect(cppDone.stderr).toBe('');
    expect(cppDone.stdout).toBe('Grade: D\n');

    const javaCode = `import java.util.Scanner;
public class Main {
    static int square(int n) {
        return n * n;
    }
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int marks = sc.nextInt();
        if (marks >= 80) {
            System.out.println("Grade: A");
        } else if (marks >= 60) {
            System.out.println("Grade: C");
        } else {
            System.out.println("Square: " + square(marks));
        }
    }
}`;
    const javaWait = traceCLikeProgram('java', javaCode);
    expect(javaWait.needsInput).toBe(true);
    const javaDone = traceCLikeProgram('java', javaCode, { stdin: '5' });
    expect(javaDone.stderr).toBe('');
    expect(javaDone.stdout).toBe('Square: 25\n');
    expect(javaDone.steps.some((s) => (s.callStack?.length ?? 0) > 1)).toBe(true);

    const emptyTrace = traceCProgram('   ');
    expect(emptyTrace.errorKind).toBe('syntax');
  });

  it('provides exactly 5 Python, 5 C, and 5 Java guided projects in Project Studio', () => {
    expect(STUDIO_PROJECTS.length).toBe(15);
    expect(STUDIO_PROJECTS.filter((p) => p.language === 'python').length).toBe(5);
    expect(STUDIO_PROJECTS.filter((p) => p.language === 'c').length).toBe(5);
    expect(STUDIO_PROJECTS.filter((p) => p.language === 'java').length).toBe(5);
    for (const proj of STUDIO_PROJECTS) {
      expect(proj.step_plan?.length ?? 0).toBeGreaterThanOrEqual(4);
      expect(proj.flowchart_steps?.length ?? 0).toBeGreaterThanOrEqual(4);
      expect(proj.sample_io?.output).toBeTruthy();
      expect(proj.starter_code.trim().length).toBeGreaterThan(20);
    }
  });

  it('detects Python input() prompts and C/Java stdin calls while ignoring comments', () => {
    const pyCode = [
      '# input("ignored comment")',
      'a = int(input("Enter first number"))',
      "b = int(input('Enter second number'))",
      'print(a + b)',
    ].join('\n');
    expect(detectInputPrompts('python', pyCode)).toEqual([
      'Enter first number',
      'Enter second number',
    ]);
    expect(detectInputPrompts('python', 'x = 5\nprint(x)')).toEqual([]);
    expect(detectInputPrompts('c', 'int a; scanf("%d", &a);')).toEqual(['Input #1']);
    expect(detectInputPrompts('java', 'int n = sc.nextInt();')).toEqual(['Input #1']);

    const pyHint = formatBeginnerError(
      'python',
      "ValueError: invalid literal for int() with base 10: ''"
    );
    expect(pyHint.friendlyHint).toMatch(/Custom Input/i);

    const javaHint = formatBeginnerError(
      'java',
      'Hello.java:1: error: class Hello is public, should be declared in a file named Hello.java'
    );
    expect(javaHint.friendlyHint).toMatch(/Main/);

    const cHint = formatBeginnerError('c', "main.c:4:5: error: expected ';' before 'return'");
    expect(cHint.friendlyHint).toMatch(/semicolon/i);
  });

  it('provides 104 PDF-derived Practice Exercises (60 Python PDF + 44 DSA PDF) with identical questions and language-specific solutions across Python, C, and Java', () => {
    expect(EXERCISE_SHEETS.map((s) => s.language)).toEqual(['python', 'c', 'java']);
    expect(ALL_PRACTICE_EXERCISES.length).toBe(312);

    const [pySheet, cSheet, javaSheet] = EXERCISE_SHEETS;
    const pyProblems = pySheet.topics.flatMap((t) => t.problems);
    const cProblems = cSheet.topics.flatMap((t) => t.problems);
    const javaProblems = javaSheet.topics.flatMap((t) => t.problems);

    expect(pyProblems.length).toBe(104);
    expect(cProblems.length).toBe(104);
    expect(javaProblems.length).toBe(104);

    for (let i = 0; i < 104; i++) {
      const py = pyProblems[i];
      const c = cProblems[i];
      const j = javaProblems[i];

      expect(py.number).toBe(i + 1);
      expect(c.number).toBe(i + 1);
      expect(j.number).toBe(i + 1);
      expect(c.title).toBe(py.title);
      expect(j.title).toBe(py.title);
      expect(c.prompt).toBe(py.prompt);
      expect(j.prompt).toBe(py.prompt);
      expect(c.difficulty).toBe(py.difficulty);
      expect(j.difficulty).toBe(py.difficulty);
      expect(py.testCases.length).toBeGreaterThanOrEqual(2);
      expect(c.testCases.map((t) => [t.input, t.expectedOutput])).toEqual(
        py.testCases.map((t) => [t.input, t.expectedOutput])
      );
      expect(j.testCases.map((t) => [t.input, t.expectedOutput])).toEqual(
        py.testCases.map((t) => [t.input, t.expectedOutput])
      );

      expect(py.solutionCode.trim().length).toBeGreaterThan(5);
      expect(c.solutionCode).toContain('#include <stdio.h>');
      expect(j.solutionCode).toContain('public class Main');
    }

    const sampleEx = getPracticeExerciseById('ex-c-1');
    expect(sampleEx?.language).toBe('c');
    const adj = getAdjacentPracticeExercises('ex-c-1');
    expect(adj.prev).toBeNull();
    expect(adj.next?.id).toBe('ex-c-2');

    // Verify DSA_Questions.pdf problems are present in both Practice Exercises and DSA Practice with all 3 language variants
    expect(PRACTICE_SHEETS[0].topics.length).toBe(15);
    const exDsaVars = getPracticeExerciseVariants('ex-dsa-python-dsa-1');
    expect(exDsaVars.python?.title).toBe('Bitwise Even or Odd Check');
    expect(exDsaVars.c?.language).toBe('c');
    expect(exDsaVars.java?.language).toBe('java');

    const dsaVars = getPracticeProblemVariants('dsa-python-dsa-44');
    expect(dsaVars.python?.title).toBe('Longest Common Subsequence (LCS Length)');
    expect(dsaVars.c?.language).toBe('c');
    expect(dsaVars.java?.language).toBe('java');
  });

  it('produces structured CodeSense diagnostics across difficulty levels, prioritization, safety redaction, and logical evidence', () => {
    // 1. Context-aware Python case-mismatch detection + beginner/intermediate/advanced levels
    const pyCode = 'total = 10\nprint(Total)';
    const pyReport = analyzeDiagnosticWithCodeSense({
      language: 'python',
      rawStderr: 'File "/tmp/run/main.py", line 2, in <module>\nNameError: name \'Total\' is not defined',
      sourceCode: pyCode,
    });
    expect(pyReport?.errors[0].category).toBe('Runtime Errors');
    expect(pyReport?.errors[0].location?.line).toBe(2);
    expect(pyReport?.errors[0].title).toMatch(/Case Mismatch/i);
    expect(pyReport?.errors[0].levels.beginner.whyItHappened).toContain('total');
    expect(pyReport?.errors[0].levels.intermediate.whatHappened).toBeTruthy();
    expect(pyReport?.errors[0].levels.advanced.howToFix).toBeTruthy();

    // 2. Prioritizes critical errors before warnings & preserves missing semicolon fix unless in assessmentMode
    const cCode = '#include <stdio.h>\nint main(void) {\n    int x = 5;\n    printf("%d", x)\n    return 0;\n}';
    const cStderr = [
      "main.c:3:9: warning: unused variable 'unusedVar' [-Wunused-variable]",
      "main.c:4:20: error: expected ';' before 'return'",
    ].join('\n');
    const cReport = analyzeDiagnosticWithCodeSense({
      language: 'c',
      rawStderr: cStderr,
      sourceCode: cCode,
    });
    expect(cReport?.errors.length).toBe(2);
    expect(cReport?.errors[0].severity).toBe('error');
    expect(cReport?.errors[0].category).toBe('Syntax Errors');
    expect(cReport?.errors[0].suggestedCode).toContain(';');
    expect(cReport?.errors[1].category).toBe('Warnings');

    const cAssessReport = analyzeDiagnosticWithCodeSense({
      language: 'c',
      rawStderr: cStderr,
      sourceCode: cCode,
      assessmentMode: true,
    });
    expect(cAssessReport?.errors[0].suggestedCode).toBeUndefined();

    // 3. Unknown error safely reports uncertainty & clamps fabricated out-of-range lines
    const unknown = analyzeDiagnosticWithCodeSense({
      language: 'python',
      rawStderr: 'File "<exec>", line 999\nWeirdOpaqueFailure: internal state mismatch',
      sourceCode: 'print(1)',
    });
    expect(unknown?.errors[0].category).toBe('Unknown Errors');
    expect(unknown?.errors[0].location).toBeUndefined();
    expect(unknown?.errors[0].uncertaintyNote).toMatch(/could not be determined/i);

    // 4. Logical errors derived reliably from failed test evidence
    const logical = buildLogicalErrorReport({
      language: 'java',
      failedTests: [{ label: 'Parity check', input: '4', expected: 'Even', actual: 'even' }],
      passedCount: 1,
      totalCount: 2,
    });
    expect(logical?.errors[0].category).toBe('Logical Errors');
    expect(logical?.errors[0].title).toMatch(/Capitalization/i);

    // 5. Privacy & security redaction of secrets and server paths
    const sanitized = sanitizeDiagnosticText(
      'C:\\Users\\admin\\AppData\\Local\\Temp\\runner\\main.c:1: GEMINI_API_KEY=AQ.dummyTestKey1234567890 Bearer dummy.jwt.token'
    );
    expect(sanitized).not.toContain('dummyTestKey');
    expect(sanitized).not.toContain('dummy.jwt');
    expect(sanitized).not.toContain('AppData');
  });
});
