import React from 'react';
import { AppShell, type AppShellUserSummary } from './AppShell';
import { getPublishedAnnouncementsLive } from '@/lib/admin/announcements';
import { requireAdminUser } from '@/lib/admin/auth';
import { getPlatformGeneralSettings } from '@/lib/admin/settings';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';
import { isFirebaseAdminConfigured, isFirebaseConfigured } from '@/lib/firebase/config';
import type { AdminAnnouncement } from '@/types/database';

export async function AcademyPageFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const firebaseConfigured = isFirebaseConfigured() && isFirebaseAdminConfigured();
  const [data, adminCtx, generalSettings, rawAnnouncements] = firebaseConfigured
    ? await Promise.all([
        loadStudentDashboardData(),
        requireAdminUser(),
        getPlatformGeneralSettings(),
        getPublishedAnnouncementsLive(),
      ])
    : [null, null, null, [] as AdminAnnouncement[]];

  const branch = data?.profile?.branch ?? '';
  const year = data?.profile?.year_of_study ?? 0;
  const announcements = rawAnnouncements
    .filter((a) => {
      if (a.audience === 'branch' && a.target_branch && branch) {
        return a.target_branch === branch;
      }
      if (a.audience === 'year' && a.target_year && year) {
        return a.target_year === year;
      }
      return true;
    })
    .slice(0, 8);

  let userSummary: AppShellUserSummary | null = null;
  if (data?.profile) {
    const continueHref = !data.hasCompletedAssessment
      ? '/assessment'
      : data.hasStartedCourse && data.recommendedNextLesson
        ? `/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`
        : '/courses';

    const continueLabel = !data.hasCompletedAssessment
      ? 'Start Skill Assessment'
      : data.hasStartedCourse
        ? 'Continue Learning'
        : 'Explore Courses';

    userSummary = {
      id: data.profile.id,
      fullName: data.profile.full_name || adminCtx?.displayName || 'CodeQuest User',
      rollNumber: data.profile.roll_number || (adminCtx ? 'ADMIN' : 'STUDENT'),
      branch: data.profile.branch || 'Computer Science and Engineering (CSE)',
      yearOfStudy: data.profile.year_of_study || 1,
      avatarSeed: data.profile.avatar_seed || 'pixel-cadet',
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
    <AppShell
      userSummary={userSummary}
      backendConfigured={firebaseConfigured}
      canAccessAdmin={Boolean(adminCtx)}
      announcements={announcements}
      maintenanceBanner={generalSettings?.maintenance_banner || ''}
    >
      {children}
    </AppShell>
  );
}
