import { NextResponse } from 'next/server';
import { getPublishedCoursesLive } from '@/lib/courses/repository';
import { evaluateDiagnosticAssessment } from '@/lib/assessment/engine';
import { getAdminDb, getAuthenticatedUser } from '@/lib/firebase/admin';
import {
  awardXpIdempotent,
  syncStudentAchievementsAndCertificates,
  updateLearningStreak,
} from '@/lib/gamification/service';
import { generatePersonalizedRoadmap } from '@/lib/roadmap/engine';
import { withIdempotency } from '@/lib/resilience/idempotency';
import { verifySameOrigin } from '@/lib/security/request-guard';
import { assessmentSubmitSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const user = await getAuthenticatedUser(request);
  const db = getAdminDb();

  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }
  if (!user || !user.emailVerified) {
    return NextResponse.json(
      { error: 'Authentication and email verification required.' },
      { status: 401 }
    );
  }

  return withIdempotency(request, `assessment-submit:${user.uid}`, async () => {

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = assessmentSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid assessment submission.' },
      { status: 400 }
    );
  }

  const { experienceLevel, careerGoal, learningGoals, questionIds, answers } = parsed.data;

  const evaluation = evaluateDiagnosticAssessment({
    questionIds,
    answers,
    experienceLevel,
    careerGoal,
  });

  const progressSnap = await db
    .collection('lesson_progress')
    .doc(user.uid)
    .collection('lessons')
    .get();

  const completedMap = new Set(
    progressSnap.docs
      .filter((d) => d.data().status === 'completed')
      .map((d) => `${d.data().course_slug}:${d.data().lesson_slug}`)
  );

  const completedCourseSlugs: string[] = [];
  const inProgressCourseSlugs: string[] = [];
  for (const course of await getPublishedCoursesLive()) {
    const doneCount = course.lessons.filter((l) =>
      completedMap.has(`${course.slug}:${l.slug}`)
    ).length;
    if (doneCount >= course.lessons.length && course.lessons.length > 0) {
      completedCourseSlugs.push(course.slug);
    } else if (doneCount > 0) {
      inProgressCourseSlugs.push(course.slug);
    }
  }

  const now = new Date().toISOString();
  const attemptRef = await db.collection('assessment_attempts').add({
    user_id: user.uid,
    experience_level: experienceLevel,
    career_goal: careerGoal,
    learning_goals: learningGoals,
    overall_score: evaluation.overall_score,
    topic_scores: evaluation.topic_scores,
    strengths: evaluation.strengths,
    weaknesses: evaluation.weaknesses,
    recommended_level: evaluation.recommended_level,
    recommended_track: evaluation.recommended_track,
    question_feedback: evaluation.question_feedback,
    created_at: now,
  });

  await db.collection('student_skills').doc(user.uid).set({
    user_id: user.uid,
    topics: evaluation.topic_scores.map((ts) => ({
      topic: ts.topic,
      proficiency_score: ts.percentage,
    })),
    updated_at: now,
  });

  const roadmapPlan = generatePersonalizedRoadmap({
    careerGoal,
    experienceLevel,
    topicScores: evaluation.topic_scores,
    completedCourseSlugs,
    inProgressCourseSlugs,
  });

  await db.collection('learning_roadmaps').doc(user.uid).set({
    user_id: user.uid,
    attempt_id: attemptRef.id,
    title: roadmapPlan.title,
    career_goal: careerGoal,
    starting_level: roadmapPlan.startingLevel,
    items: roadmapPlan.nodes,
    updated_at: now,
  });

  const profileRef = db.collection('profiles').doc(user.uid);
  await profileRef.set(
    {
      experience_level: experienceLevel,
      career_goal: careerGoal,
      learning_goals: learningGoals,
      onboarding_completed: true,
      updated_at: now,
    },
    { merge: true }
  );

  const profileSnap = await profileRef.get();
  const studentName = profileSnap.data()?.full_name || 'Amrita Sai Student';

  await awardXpIdempotent({
    userId: user.uid,
    amount: 75,
    sourceType: 'assessment',
    sourceRef: attemptRef.id,
    idempotencyKey: `assessment-first:${user.uid}`,
  });

  await updateLearningStreak(user.uid);
  await syncStudentAchievementsAndCertificates({
    userId: user.uid,
    studentName,
  });

  return NextResponse.json({
    ok: true,
    attemptId: attemptRef.id,
    evaluation,
    roadmap: roadmapPlan,
  });
  });
}
