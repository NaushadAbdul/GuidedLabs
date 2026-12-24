import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Flame,
  Rocket,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AcademyPageFrame } from '@/components/layout/AcademyPageFrame';
import { DailyChallengeCard } from '@/components/coding/DailyChallengeCard';
import { SpecularButton } from '@/components/ui/SpecularButton';
import { getTodaysDailyChallenge } from '@/data/achievements';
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
          <div className="luminous-student-banner relative flex min-w-0 flex-col justify-between overflow-hidden p-5 text-white sm:p-7 lg:col-span-8">
            {/* Layered Luminous Midnight-to-Cobalt Curves + Fluted Glass Sheen */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <svg
                viewBox="0 0 900 500"
                preserveAspectRatio="none"
                className="h-full w-full opacity-95"
                fill="none"
              >
                <defs>
                  <radialGradient id="lum-base" cx="0%" cy="100%" r="115%">
                    <stop offset="0%" stopColor="#071535" />
                    <stop offset="48%" stopColor="#040d24" />
                    <stop offset="100%" stopColor="#020612" />
                  </radialGradient>
                  <linearGradient id="lum-arc-1" x1="15%" y1="95%" x2="92%" y2="8%">
                    <stop offset="0%" stopColor="#0b2a6d" stopOpacity="0.88" />
                    <stop offset="55%" stopColor="#1d4ed8" stopOpacity="0.82" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.48" />
                  </linearGradient>
                  <linearGradient id="lum-arc-2" x1="20%" y1="100%" x2="88%" y2="22%">
                    <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#0284c7" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.6" />
                  </linearGradient>
                  <linearGradient id="lum-arc-3" x1="10%" y1="100%" x2="72%" y2="45%">
                    <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
                    <stop offset="45%" stopColor="#60a5fa" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <rect width="900" height="500" fill="url(#lum-base)" />
                <path
                  d="M250 500C260 290 420 95 720 -20H900V500H250Z"
                  fill="url(#lum-arc-1)"
                />
                <path
                  d="M390 500C405 320 535 155 815 15L900 0V500H390Z"
                  fill="url(#lum-arc-2)"
                />
                <path
                  d="M545 500C565 360 675 235 900 135V500H545Z"
                  fill="url(#lum-arc-3)"
                  opacity="0.75"
                />
                <ellipse cx="780" cy="435" rx="250" ry="180" fill="#60a5fa" opacity="0.28" />
                <ellipse cx="835" cy="460" rx="150" ry="110" fill="#e0f2fe" opacity="0.32" />
              </svg>
              <div className="luminous-student-flutes absolute inset-0 opacity-75" />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(2,8,24,0.68) 0%, rgba(4,14,38,0.38) 54%, rgba(12,38,94,0.12) 100%)',
                }}
              />
            </div>

            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-2xl font-bold text-white drop-shadow-[0_2px_10px_rgba(2,6,23,0.45)] sm:text-[32px] sm:leading-tight">
                  Welcome, {profile.full_name}!
                </h1>
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-xs font-bold tracking-wider text-sky-100 shadow-sm backdrop-blur-md">
                  Roll No: {profile.roll_number}
                </span>
              </div>
              <p className="mt-2 max-w-xl text-sm font-normal text-slate-100/90 sm:text-[15px]">
                Keep learning. Build amazing projects. Track your courses, exams, and coding practice in one place.
              </p>
              <p className="mt-1 text-xs font-medium text-sky-200/85">
                {profile.branch} • Year {profile.year_of_study} • Level {data.levelInfo.level} ({data.levelInfo.title})
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <SpecularButton
                  variant="blue"
                  size="custom"
                  href={
                    data.hasStartedCourse && data.recommendedNextLesson
                      ? `/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`
                      : '/courses'
                  }
                  className="px-5 py-2.5 text-sm font-semibold"
                >
                  {data.hasStartedCourse ? 'Continue Learning' : 'Explore Courses'}{' '}
                  <ArrowRight className="h-4 w-4" />
                </SpecularButton>
                <Link
                  href="/assessment"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/20"
                >
                  <Compass className="h-4 w-4 text-sky-300" />
                  {data.hasCompletedAssessment ? 'Retake Skill Assessment' : 'Take Skill Assessment'}
                </Link>
              </div>
            </div>

            {!data.hasCompletedAssessment && (
              <div className="relative z-10 mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-white/20 bg-[#05122b]/55 p-4 backdrop-blur-md sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Start with your skill assessment or jump into a course
                    </h2>
                    <p className="mt-0.5 text-xs text-sky-100/80">
                      Takes ~5 minutes in locked exam mode and evaluates your current programming level.
                    </p>
                  </div>
                </div>
                <SpecularButton
                  variant="blue"
                  size="custom"
                  href="/assessment"
                  className="shrink-0 px-4 py-2 text-xs font-semibold"
                >
                  Begin <ArrowRight className="h-3.5 w-3.5" />
                </SpecularButton>
              </div>
            )}
          </div>

          <div className="template-sidebar-promo flex min-w-0 flex-col items-center justify-center p-6 text-center lg:col-span-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-[#3583C6] shadow-sm">
              <Rocket className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-text-heading">
              Your Learning Journey Awaits!
            </h2>
            <SpecularButton
              variant="blue"
              size="custom"
              href={
                data.hasStartedCourse && data.recommendedNextLesson
                  ? `/courses/${data.recommendedNextLesson.courseSlug}/lessons/${data.recommendedNextLesson.lessonSlug}`
                  : '/courses'
              }
              className="mt-5 w-full max-w-[220px] px-5 py-2.5 text-sm font-semibold"
            >
              {data.hasStartedCourse ? 'Continue Learning →' : 'Explore Courses →'}
            </SpecularButton>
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
          <div className="min-w-0 space-y-6 lg:col-span-7">
            {data.hasStartedCourse && data.recommendedNextLesson ? (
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
            ) : (
              <div className="rounded-xl border border-border-strong bg-bg-secondary p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-bg-elevated px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-text-heading">
                    Explore Courses
                  </span>
                  <span className="text-xs text-text-muted">Getting Started</span>
                </div>
                <h2 className="mt-2.5 font-display text-[20px] font-semibold leading-snug text-text-primary">
                  Choose Your First Course
                </h2>
                <p className="mt-1.5 text-sm font-normal text-text-secondary">
                  Browse the catalog to pick Python, C, Java, SQL, or Web tracks and start coding interactively.
                </p>
                <div className="mt-4">
                  <Link
                    href="/courses"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#215382]"
                  >
                    Explore Courses <ArrowRight className="h-3.5 w-3.5" />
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
          </div>

          {/* Right Column: Daily Coding Mission */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <DailyChallengeCard challenge={dailyChallenge} />
          </div>
        </div>
      </div>
    </AcademyPageFrame>
  );
}
