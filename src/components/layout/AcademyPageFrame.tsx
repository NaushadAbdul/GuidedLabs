import React from 'react';
import { AppShell, type AppShellUserSummary } from './AppShell';
import { requireAdminUser } from '@/lib/admin/auth';
import { getPlatformGeneralSettings } from '@/lib/admin/settings';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';
import { getAdminDb } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured, isFirebaseConfigured } from '@/lib/firebase/config';
import type { AdminAnnouncement } from '@/types/database';

export async function AcademyPageFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const firebaseConfigured = isFirebaseConfigured() && isFirebaseAdminConfigured();
  const [data, adminCtx, generalSettings] = firebaseConfigured
    ? await Promise.all([
        loadStudentDashboardData(),
        requireAdminUser(),
        getPlatformGeneralSettings(),
      ])
    : [null, null, null];

  let announcements: AdminAnnouncement[] = [];
  if (firebaseConfigured) {
    const db = getAdminDb();
    if (db) {
      try {
        const snap = await db
          .collection('announcements')
          .where('published', '==', true)
          .get();
        const branch = data?.profile?.branch ?? '';
        const year = data?.profile?.year_of_study ?? 0;
        announcements = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAnnouncement, 'id'>) }))
          .filter((a) => {
            if (a.audience === 'branch' && a.target_branch && branch) {
              return a.target_branch === branch;
            }
            if (a.audience === 'year' && a.target_year && year) {
              return a.target_year === year;
            }
            return true;
          })
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return b.created_at.localeCompare(a.created_at);
          })
          .slice(0, 8);
      } catch {
        announcements = [];
      }
    }
  }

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
