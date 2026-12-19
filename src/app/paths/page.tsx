import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Compass,
  Flame,
  FolderGit2,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { BadgeImage } from '@/components/achievements/BadgeImage';
import { DailyChallengeCard } from '@/components/coding/DailyChallengeCard';
import { ACHIEVEMENTS_CATALOG, getTodaysDailyChallenge } from '@/data/achievements';
import { getProjectBySlug } from '@/data/projects';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';
import { isFirebaseAdminConfigured, isFirebaseConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default async function MyLearningPage() {
  if (!isFirebaseConfigured() || !isFirebaseAdminConfigured()) {
    return (
      <AcademyPageFrame>
        <div className="rounded-xl border border-[#9A6700]/30 bg-[#FEF7E6] p-6">
          <h1 className="font-display text-xl font-bold text-[#9A6700]">Firebase Admin Setup Required</h1>
          <p className="mt-2 text-sm text-text-secondary">
            To enable server-verified student learning pages and Firestore persistence, add{' '}
            <code>FIREBASE_CLIENT_EMAIL</code> and <code>FIREBASE_PRIVATE_KEY</code> (or{' '}
            <code>GOOGLE_APPLICATION_CREDENTIALS</code>) to <code>.env.local</code>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/courses"
              className="rounded-lg bg-[#2D6BA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#215382]"
            >
              Browse Courses
            </Link>
            <Link
              href="/playground"
              className="rounded-xl border border-border-subtle bg-bg-secondary px-4 py-2 text-xs font-semibold"
            >
              Open Coding Playground
            </Link>
          </div>
        </div>
      </AcademyPageFrame>
    );
  }

  const data = await loadStudentDashboardData();
  if (!data) {
    redirect('/login');
  }
  if (!data.profile) {
    redirect('/complete-profile');
  }

  const dailyChallenge = getTodaysDailyChallenge();
  const profile = data.profile;

  return (
    <AcademyPageFrame>
      <div className="space-y-6">
        {/* Top Row: Welcome Hero Banner (8 cols) + Your Progress Card (4 cols) */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="template-hero-banner relative flex flex-col justify-between overflow-hidden p-6 sm:p-7 lg:col-span-8">
            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-2xl font-bold text-text-heading sm:text-[32px] sm:leading-tight">
                  Welcome back, {profile.full_name}!
                </h1>
                <span className="inline-flex items-center rounded-full border border-[#3583C6]/25 bg-white/80 px-3 py-1 font-mono text-xs font-bold tracking-wider text-[#265E8F] shadow-sm">
                  Roll No: {profile.roll_number}
                </span>
              </div>
              <p className="mt-2 max-w-xl text-sm font-normal text-text-secondary sm:text-[15px]">
                Keep learning. Build amazing projects. Track your courses, exams, and coding practice in one place.
              </p>
              <p className="mt-1 text-xs font-medium text-text-muted">
                {profile.branch} • Year {profile.year_of_study} • Level {data.levelInfo.level} ({data.levelInfo.title})
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href={
                    data.recommendedNextLesson
                      ? `/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`
                      : '/courses'
                  }
                  className="template-btn-blue inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
                >
                  Continue Learning <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/assessment"
                  className="inline-flex items-center gap-2 rounded-full border border-[#C6DAEB] bg-white/85 px-4 py-2.5 text-sm font-semibold text-text-heading transition hover:bg-white"
                >
                  <Compass className="h-4 w-4 text-[#3583C6]" />
                  {data.hasCompletedAssessment ? 'Retake Skill Assessment' : 'Take Skill Assessment'}
                </Link>
              </div>
            </div>

            {!data.hasCompletedAssessment && (
              <div className="relative z-10 mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-white/70 bg-white/75 p-4 backdrop-blur-sm sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#3583C6]" />
                  <div>
                    <h2 className="text-sm font-semibold text-text-heading">
                      Start with your skill assessment or jump into a course
                    </h2>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      Takes ~5 minutes in locked exam mode and evaluates your current programming level.
                    </p>
                  </div>
                </div>
                <Link
                  href="/assessment"
                  className="template-btn-blue inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  Begin <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          <div className="template-card flex flex-col justify-between p-6 lg:col-span-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-base font-bold text-text-heading">Your Progress</p>
                <p className="mt-1 text-xs text-text-muted">Overall Completion</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F2FC] text-[#3583C6]">
                <BookOpen className="h-5 w-5" />
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <p className="font-display text-4xl font-bold text-text-heading">
                  {data.overallProgressPercent}%
                </p>
                <span className="rounded-full bg-[#EAF4DF] px-2.5 py-0.5 text-xs font-semibold text-[#3C6A22]">
                  {data.completedLessonsCount}/{data.totalPublishedLessons} lessons
                </span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated">
                <div
                  className="template-progress-fill h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(4, data.overallProgressPercent)}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Core KPI Grid (Template Pastel Circular Icon Badges) */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="template-card flex items-center gap-4 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8F2FC] text-[#3583C6]">
              <Zap className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-bold text-text-heading">{data.totalXp} XP</p>
              <p className="truncate text-xs text-text-muted">
                Lv.{data.levelInfo.level} • {data.levelInfo.xpToNextLevel} XP to next
              </p>
            </div>
          </div>

          <div className="template-card flex items-center gap-4 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EAF1FB] text-[#3583C6]">
              <Flame className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-bold text-text-heading">
                {data.currentStreak} {data.currentStreak === 1 ? 'day' : 'days'}
              </p>
              <p className="truncate text-xs text-text-muted">
                Longest: {data.longestStreak} days
              </p>
            </div>
          </div>

          <div className="template-card flex items-center gap-4 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EAF4DF] text-[#4C7A2B]">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-bold text-text-heading">
                {data.overallProgressPercent}%
              </p>
              <p className="truncate text-xs text-text-muted">Curriculum Progress</p>
            </div>
          </div>

          <div className="template-card flex items-center gap-4 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8F2FC] text-[#2B6BA3]">
              <Clock className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-bold text-text-heading">
                {data.estimatedMinutesLearned} min
              </p>
              <p className="truncate text-xs text-text-muted">Study Time</p>
            </div>
          </div>
        </section>

        {/* Main Two-Column Content */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-7">
            {data.recommendedNextLesson && (
              <div className="rounded-xl border border-border-strong bg-bg-secondary p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-bg-elevated px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-text-heading">
                    Continue Learning
                  </span>
                  <span className="text-xs text-text-muted">
                    {data.recommendedNextLesson.courseTitle}
                  </span>
                </div>
                <h2 className="mt-2.5 font-display text-[20px] font-semibold leading-snug text-text-primary">
                  {data.recommendedNextLesson.lessonTitle}
                </h2>
                <p className="mt-1.5 text-sm font-normal text-text-secondary">
                  {data.recommendedNextLesson.reason}
                </p>
                <div className="mt-4">
                  <Link
                    href={`/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#215382]"
                  >
                    Open Interactive Lesson <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[20px] font-semibold text-text-primary">
                  Enrolled &amp; Started Courses
                </h2>
                <Link href="/courses" className="text-xs font-semibold text-[#2D6BA3] hover:underline dark:text-emerald-300">
                  Explore catalog
                </Link>
              </div>
              {data.coursesInProgress.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  You have not started a course yet. Open your recommended lesson or browse the{' '}
                  <Link href="/courses" className="font-semibold text-[#2D6BA3] underline dark:text-[#4ADE80]">
                    Course Catalog
                  </Link>
                  .
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.coursesInProgress.map((c) => {
                    const pct = Math.round((c.completedLessons / c.totalLessons) * 100);
                    return (
                      <div
                        key={c.slug}
                        className="rounded-xl border border-border-subtle bg-bg-primary p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/courses/${c.slug}`}
                            className="font-display text-sm font-semibold text-text-primary hover:text-[#2D6BA3] dark:hover:text-[#4ADE80]"
                          >
                            {c.title}
                          </Link>
                          <span className="font-mono text-xs text-text-muted">
                            {c.completedLessons}/{c.totalLessons} lessons ({pct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-[#2D6BA3]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-3 flex justify-end">
                          <Link
                            href={`/courses/${c.slug}/lessons/${c.nextLessonSlug}`}
                            className="text-xs font-semibold text-[#2D6BA3] hover:underline dark:text-[#4ADE80]"
                          >
                            Resume: {c.nextLessonTitle} →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <DailyChallengeCard challenge={dailyChallenge} />
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#6A7830]" />
                  <h2 className="font-display text-lg font-semibold text-text-primary">Recent Achievements</h2>
                </div>
                <Link
                  href="/achievements"
                  className="text-xs font-medium text-[#2D6BA3] hover:underline dark:text-[#4ADE80]"
                >
                  All Badges
                </Link>
              </div>
              {data.recentAchievements.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  Pass your first exercise or assessment to earn achievement badges.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.recentAchievements.map((ua) => {
                    const def = ACHIEVEMENTS_CATALOG.find((a) => a.slug === ua.achievement_slug);
                    return (
                      <div
                        key={ua.achievement_slug}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-primary p-3"
                      >
                        <div className="flex items-center gap-3">
                          <BadgeImage
                            slug={ua.achievement_slug}
                            title={def?.title ?? ua.achievement_slug}
                            unlocked
                            size="sm"
                          />
                          <div>
                            <p className="text-sm font-semibold">{def?.title ?? ua.achievement_slug}</p>
                            <p className="text-xs text-text-muted">{def?.description}</p>
                          </div>
                        </div>
                        <Award className="h-4 w-4 shrink-0 text-amber-400" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-[#245FA6]" />
                  <h2 className="font-display text-lg font-semibold text-text-primary">Projects in Progress</h2>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-medium text-[#2D6BA3] hover:underline dark:text-[#4ADE80]"
                >
                  Project Studio
                </Link>
              </div>
              {data.projectsInProgress.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  Start a guided build in the{' '}
                  <Link href="/projects" className="font-semibold text-[#2D6BA3] underline dark:text-[#4ADE80]">
                    Project Studio
                  </Link>{' '}
                  to construct your portfolio.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.projectsInProgress.map((p) => {
                    const def = getProjectBySlug(p.project_slug);
                    return (
                      <Link
                        key={p.project_slug}
                        href={`/projects/${p.project_slug}`}
                        className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-primary p-3 hover:border-[#2D6BA3]/40"
                      >
                        <span className="text-sm font-medium text-text-primary">{def?.title ?? p.project_slug}</span>
                        <span className="text-xs font-medium capitalize text-[#245FA6] dark:text-[#60A5FA]">
                          {p.status.replace('_', ' ')}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AcademyPageFrame>
  );
}
