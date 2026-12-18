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
  Route,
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
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6">
          <h1 className="font-display text-xl font-bold">Firebase Admin Setup Required</h1>
          <p className="mt-2 text-sm text-text-secondary">
            To enable server-verified student dashboards and Firestore persistence, add{' '}
            <code>FIREBASE_CLIENT_EMAIL</code> and <code>FIREBASE_PRIVATE_KEY</code> (or{' '}
            <code>GOOGLE_APPLICATION_CREDENTIALS</code>) to <code>.env.local</code>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/courses"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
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
        {/* Student Identity Banner */}
        <section className="rounded-2xl border border-border-subtle bg-gradient-to-br from-bg-secondary via-bg-secondary to-indigo-950/30 p-6">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <StudentPixelAvatar
                seed={profile.avatar_seed}
                name={profile.full_name}
                size={60}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold">{profile.full_name}</h1>
                  <span className="rounded-lg bg-indigo-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-300">
                    {profile.roll_number}
                  </span>
                </div>
                <p className="mt-1 text-sm text-text-secondary">
                  {profile.branch} • Year {profile.year_of_study}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Level {data.levelInfo.level} — {data.levelInfo.title}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!data.hasCompletedAssessment ? (
                <Link
                  href="/assessment"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-5 py-3 text-sm font-semibold text-white shadow-glow hover:opacity-95"
                >
                  <Compass className="h-4 w-4" />
                  Take Initial Skill Assessment
                </Link>
              ) : (
                data.recommendedNextLesson && (
                  <Link
                    href={`/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-5 py-3 text-sm font-semibold text-white shadow-glow hover:opacity-95"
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
            <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-indigo-500/35 bg-indigo-500/10 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">
                    Welcome to Amrita Sai CodeQuest! Start with your diagnostic assessment.
                  </h2>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    It takes ~5 minutes, works even if you have zero prior coding experience, and
                    generates your personalized roadmap.
                  </p>
                </div>
              </div>
              <Link
                href="/assessment"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Begin Onboarding <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* Core KPI Grid (All computed from real DB records) */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Total XP & Level</span>
              <Zap className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold">{data.totalXp} XP</p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-indigo to-brand-violet"
                style={{ width: `${data.levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-text-muted">
              Lv.{data.levelInfo.level} • {data.levelInfo.xpToNextLevel} XP to next level
            </p>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Learning Streak</span>
              <Flame className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold">{data.currentStreak} days</p>
            <p className="mt-3 text-xs text-text-muted">
              Longest streak: <strong className="text-text-secondary">{data.longestStreak} days</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Overall Curriculum Progress</span>
              <BookOpen className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold">{data.overallProgressPercent}%</p>
            <p className="mt-3 text-xs text-text-muted">
              {data.completedLessonsCount} of {data.totalPublishedLessons} published lessons passed
            </p>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-4">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Recorded Learning Time</span>
              <Clock className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold">
              {data.estimatedMinutesLearned} min
            </p>
            <p className="mt-3 text-xs text-text-muted">
              Calculated from completed exercises & run sessions
            </p>
          </div>
        </section>

        {/* Main Two-Column Content */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* Recommended Next Lesson */}
            {data.recommendedNextLesson && (
              <div className="rounded-2xl border border-border-strong bg-bg-secondary p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    Recommended Next Lesson
                  </span>
                  <span className="text-xs text-text-muted">
                    {data.recommendedNextLesson.courseTitle}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold">
                  {data.recommendedNextLesson.lessonTitle}
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {data.recommendedNextLesson.reason}
                </p>
                <div className="mt-4">
                  <Link
                    href={`/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    Open Interactive Lesson <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Courses in Progress */}
            <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Courses in Progress</h2>
                <Link href="/courses" className="text-xs font-medium text-indigo-400 hover:underline">
                  Explore all courses
                </Link>
              </div>
              {data.coursesInProgress.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  You have not started a course yet. Open your recommended lesson or browse the{' '}
                  <Link href="/courses" className="text-indigo-400 underline">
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
                            className="font-display text-sm font-semibold hover:text-indigo-400"
                          >
                            {c.title}
                          </Link>
                          <span className="font-mono text-xs text-text-muted">
                            {c.completedLessons}/{c.totalLessons} lessons ({pct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-3 flex justify-end">
                          <Link
                            href={`/courses/${c.slug}/lessons/${c.nextLessonSlug}`}
                            className="text-xs font-semibold text-indigo-400 hover:underline"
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

            {/* Personalized Roadmap Preview */}
            <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Route className="h-4 w-4 text-indigo-400" />
                  <h2 className="font-display text-lg font-semibold">Your Learning Roadmap</h2>
                </div>
                <Link href="/paths" className="text-xs font-medium text-indigo-400 hover:underline">
                  Full Roadmap →
                </Link>
              </div>
              {data.roadmapItems.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  Complete the{' '}
                  <Link href="/assessment" className="text-indigo-400 underline">
                    Initial Skill Assessment
                  </Link>{' '}
                  to generate your personalized roadmap.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.roadmapItems.slice(0, 5).map((item) => (
                    <div
                      key={item.course_slug}
                      className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="truncate text-xs text-text-muted">
                          {item.recommendation_reason}
                        </p>
                      </div>
                      <span
                        className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          item.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : item.status === 'in_progress'
                              ? 'bg-indigo-500/15 text-indigo-300'
                              : item.status === 'available'
                                ? 'bg-cyan-500/15 text-cyan-300'
                                : 'bg-bg-subtle text-text-muted'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:col-span-5">
            {/* Recent Achievements */}
            <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  <h2 className="font-display text-lg font-semibold">Recent Achievements</h2>
                </div>
                <Link
                  href="/achievements"
                  className="text-xs font-medium text-indigo-400 hover:underline"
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
            <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-cyan-400" />
                  <h2 className="font-display text-lg font-semibold">Projects in Progress</h2>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-medium text-indigo-400 hover:underline"
                >
                  Project Studio
                </Link>
              </div>
              {data.projectsInProgress.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">
                  Start a guided build in the{' '}
                  <Link href="/projects" className="text-indigo-400 underline">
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
                        className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-primary p-3 hover:border-border-strong"
                      >
                        <span className="text-sm font-medium">{def?.title ?? p.project_slug}</span>
                        <span className="text-xs capitalize text-cyan-400">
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
