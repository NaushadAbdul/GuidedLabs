import React from 'react';
import { AppShell, type AppShellUserSummary } from './AppShell';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';
import { isFirebaseAdminConfigured, isFirebaseConfigured } from '@/lib/firebase/config';

export async function AcademyPageFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const firebaseConfigured = isFirebaseConfigured() && isFirebaseAdminConfigured();
  const data = firebaseConfigured ? await loadStudentDashboardData() : null;

  let userSummary: AppShellUserSummary | null = null;
  if (data?.profile) {
    const continueHref = !data.hasCompletedAssessment
      ? '/assessment'
      : data.recommendedNextLesson
        ? `/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`
        : '/courses';

    const continueLabel = !data.hasCompletedAssessment
      ? 'Start Skill Assessment'
      : 'Continue Learning';

    userSummary = {
      id: data.profile.id,
      fullName: data.profile.full_name,
      rollNumber: data.profile.roll_number,
      branch: data.profile.branch,
      yearOfStudy: data.profile.year_of_study,
      avatarSeed: data.profile.avatar_seed,
      totalXp: data.totalXp,
      level: data.levelInfo.level,
      levelTitle: data.levelInfo.title,
      progressPercent: data.overallProgressPercent,
      currentStreak: data.currentStreak,
      continueHref,
      continueLabel,
    };
  }

  return (
    <AppShell userSummary={userSummary} backendConfigured={firebaseConfigured}>
      {children}
    </AppShell>
  );
}
