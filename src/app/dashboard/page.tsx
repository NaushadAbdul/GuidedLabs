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
  Play,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { BadgeImage } from '@/components/achievements/BadgeImage';
import { StudentPixelAvatar } from '@/components/brand/AcademyLogo';
import { DailyChallengeCard } from '@/components/coding/DailyChallengeCard';
import { ACHIEVEMENTS_CATALOG, getTodaysDailyChallenge } from '@/data/achievements';
import { getProjectBySlug } from '@/data/projects';
import { loadStudentDashboardData } from '@/lib/dashboard/loader';
import { isFirebaseAdminConfigured, isFirebaseConfigured } from '@/lib/firebase/config';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  if (!isFirebaseConfigured() || !isFirebaseAdminConfigured()) {
    return (
      <AcademyPageFrame>
        <div className="rounded-xl border border-[#9A6700]/30 bg-[#FEF7E6] p-6">
          <h1 className="font-display text-xl font-bold text-[#9A6700]">Firebase Admin Setup Required</h1>
          <p className="mt-2 text-sm text-text-secondary">
            To enable server-verified student dashboards and Firestore persistence, add{' '}
            <code>FIREBASE_CLIENT_EMAIL</code> and <code>FIREBASE_PRIVATE_KEY</code> (or{' '}
            <code>GOOGLE_APPLICATION_CREDENTIALS</code>) to <code>.env.local</code>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/courses"
              className="rounded-lg bg-[#123B2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D2E21]"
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
        {/* Student Identity & Welcome Card */}
        <section className="rounded-xl border border-border-subtle bg-bg-secondary p-6 shadow-card">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <StudentPixelAvatar
                seed={profile.avatar_seed}
                name={profile.full_name}
                size={56}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold text-text-heading sm:text-[32px] sm:leading-tight">
                    Welcome back, {profile.full_name}
                  </h1>
                  <span className="rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-0.5 font-mono text-xs font-semibold text-text-heading">
                    {profile.roll_number}
                  </span>
                </div>
                <p className="mt-1 text-base font-normal text-text-secondary">
                  Continue your learning journey and build your programming skills step by step.
                </p>
                <p className="mt-1 text-xs font-medium text-text-muted">
                  {profile.branch} • Year {profile.year_of_study} • Level {data.levelInfo.level} ({data.levelInfo.title})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!data.hasCompletedAssessment ? (
                <Link
                  href="/assessment"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
                >
                  <Compass className="h-4 w-4" />
                  Take Initial Skill Assessment
                </Link>
              ) : (
                data.recommendedNextLesson && (
                  <Link
                    href={`/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Continue: {data.recommendedNextLesson.lessonTitle}
                  </Link>
                )
              )}
            </div>
          </div>

          {/* Onboarding Alert for New Students */}
          {!data.hasCompletedAssessment && (
            <div className="mt-5 flex flex-col justify-between gap-4 rounded-lg border border-border-strong bg-bg-elevated p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#123B2A] dark:text-emerald-300" />
                <div>
                  <h2 className="text-sm font-semibold text-text-heading">
                    Start with your diagnostic assessment or pick a beginner course
                  </h2>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    Takes ~5 minutes, works with zero prior coding background, and creates your personalized learning path.
                  </p>
                </div>
              </div>
              <Link
                href="/assessment"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#123B2A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0D2E21]"
              >
                Begin Assessment <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* Core KPI Grid (All computed from real DB records) */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>XP &amp; Academic Level</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-elevated text-[#123B2A] dark:text-emerald-300">
                <Zap className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-text-primary">{data.totalXp} XP</p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
              <div
                className="h-full rounded-full bg-[#123B2A] dark:bg-[#287D46]"
                style={{ width: `${data.levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-text-muted">
              Lv.{data.levelInfo.level} • {data.levelInfo.xpToNextLevel} XP to next level
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Learning Streak</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF7E6] text-[#9A6700]">
                <Flame className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-text-primary">{data.currentStreak} days</p>
            <p className="mt-3 text-xs text-text-muted">
              Longest streak: <strong className="text-text-secondary">{data.longestStreak} days</strong>
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Curriculum Progress</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-elevated text-[#287D46]">
                <BookOpen className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-text-primary">{data.overallProgressPercent}%</p>
            <p className="mt-3 text-xs text-text-muted">
              {data.completedLessonsCount} of {data.totalPublishedLessons} published lessons passed
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Recorded Study Time</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF1FB] text-[#245FA6]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-text-primary">
              {data.estimatedMinutesLearned} min
            </p>
            <p className="mt-3 text-xs text-text-muted">
              Calculated from completed exercises &amp; run sessions
            </p>
          </div>
        </section>

        {/* Main Two-Column Content */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* Recommended Next Lesson */}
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
                    className="inline-flex items-center gap-2 rounded-lg bg-[#123B2A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
                  >
                    Open Interactive Lesson <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Courses in Progress */}
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[20px] font-semibold text-text-primary">
                  Enrolled &amp; Started Courses
                </h2>
                <Link href="/courses" className="text-xs font-semibold text-[#123B2A] hover:underline dark:text-emerald-300">
                  Explore catalog
                </Link>
              </div>
              {data.coursesInProgress.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  You have not started a course yet. Open your recommended lesson or browse the{' '}
                  <Link href="/courses" className="font-semibold text-[#123B2A] underline dark:text-[#4ADE80]">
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
                            className="font-display text-sm font-semibold text-text-primary hover:text-[#123B2A] dark:hover:text-[#4ADE80]"
                          >
                            {c.title}
                          </Link>
                          <span className="font-mono text-xs text-text-muted">
                            {c.completedLessons}/{c.totalLessons} lessons ({pct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-[#287D46]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-3 flex justify-end">
                          <Link
                            href={`/courses/${c.slug}/lessons/${c.nextLessonSlug}`}
                            className="text-xs font-semibold text-[#123B2A] hover:underline dark:text-[#4ADE80]"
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

            {/* Daily Challenge */}
            <DailyChallengeCard challenge={dailyChallenge} />
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:col-span-5">
            {/* Recent Achievements */}
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#B68A45]" />
                  <h2 className="font-display text-lg font-semibold text-text-primary">Recent Achievements</h2>
                </div>
                <Link
                  href="/achievements"
                  className="text-xs font-medium text-[#123B2A] hover:underline dark:text-[#4ADE80]"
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

            {/* Projects in Progress */}
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-[#245FA6]" />
                  <h2 className="font-display text-lg font-semibold text-text-primary">Projects in Progress</h2>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-medium text-[#123B2A] hover:underline dark:text-[#4ADE80]"
                >
                  Project Studio
                </Link>
              </div>
              {data.projectsInProgress.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  Start a guided build in the{' '}
                  <Link href="/projects" className="font-semibold text-[#123B2A] underline dark:text-[#4ADE80]">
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
                        className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-primary p-3 hover:border-[#123B2A]/40"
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
