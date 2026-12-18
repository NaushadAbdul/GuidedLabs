import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Clock,
  Code2,
  Flame,
  GraduationCap,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { CourseArtwork } from '@/components/courses/CourseArtwork';
import { AIBrainParticleBackground } from '@/components/hero/AIBrainParticleBackground';
import { ALL_COURSES, getPublishedCourses } from '@/data/courses';
import { PROJECTS_CATALOG } from '@/data/projects';
import { getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export default async function LandingPage() {
  if (isFirebaseAdminConfigured()) {
    const user = await getAuthenticatedUser();
    if (user?.emailVerified) {
      redirect('/dashboard');
    }
  }

  const publishedCourses = getPublishedCourses();
  const totalPublishedLessons = publishedCourses.reduce((acc, c) => acc + c.lessons.length, 0);
  const featuredSlugs = [
    'c-programming',
    'python-programming',
    'html-css-web',
    'generative-ai-fundamentals',
  ];
  const featuredCourses = featuredSlugs
    .map((slug) => publishedCourses.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className="min-h-screen bg-[#05091E] text-text-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#05091E]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/">
            <AcademyLogo size={36} />
          </Link>

          <nav aria-label="Primary landing navigation" className="hidden items-center gap-7 md:flex">
            <Link
              href="/"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              Home
            </Link>
            <Link
              href="/courses"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              Courses
            </Link>
            <Link
              href="/paths"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              Paths
            </Link>
            <Link
              href="/playground"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              Playground
            </Link>
            <Link
              href="/projects"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              Projects
            </Link>
            <Link
              href="/ai-lab"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              AI Lab
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="font-sans text-[15px] font-medium text-text-nav transition hover:text-white"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#6C5CE7] px-4 py-2 font-sans text-[15px] font-semibold text-white shadow-glow transition hover:bg-[#5B4BD5]"
            >
              Sign Up Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Real-Time 3D WebGL AI Brain Particle Background */}
      <section className="relative min-h-[calc(100vh-4.1rem)] overflow-hidden bg-gradient-to-br from-[#05091E] via-[#061518] to-[#061A12]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 72% 44%, rgba(16, 185, 129, 0.16) 0%, rgba(108, 92, 231, 0.12) 38%, rgba(5, 9, 30, 0) 72%)',
          }}
        />

        {/* Real-Time Three.js WebGL AI Brain Sculpture */}
        <AIBrainParticleBackground />

        {/* Left readability scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#05091E]/92 via-[#061518]/65 to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Column: Hero Headline & CTAs */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Welcome to ASIST — Guided Labs
              </div>

              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[64px]">
                Learn New Skills.
                <br />
                Advance Your{' '}
                <span className="bg-gradient-to-r from-[#A855F7] via-[#7C5CFF] to-[#06B6D4] bg-clip-text text-transparent">
                  Career.
                </span>
              </h1>

              <p className="mt-5 max-w-xl font-sans text-base font-normal leading-relaxed text-[#C5D2D0] sm:text-[17px]">
                Interactive coding courses, skill assessments, personalized learning roadmaps,
                real-time browser sandboxes, and AI-guided projects built for Amrita Sai College
                students—100% free.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6C5CE7] px-6 py-3.5 font-sans text-[15px] font-semibold text-white shadow-glow transition hover:bg-[#5B4BD5] sm:text-base"
                >
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/playground"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 font-sans text-[15px] font-semibold text-white backdrop-blur-sm transition hover:border-cyan-400/50 hover:bg-white/10 sm:text-base"
                >
                  <Terminal className="h-4 w-4 text-cyan-400" />
                  Try Live Playground
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-white/10 pt-6">
                <div>
                  <p className="font-display text-lg font-bold text-[#F8FAFC]">
                    {ALL_COURSES.length}+ Tracks
                  </p>
                  <p className="text-xs text-[#94A3B8]">C, Python, Web, SQL &amp; AI</p>
                </div>
                <div className="h-8 w-px bg-white/15" />
                <div>
                  <p className="font-display text-lg font-bold text-[#F8FAFC]">
                    10 Skill Topics
                  </p>
                  <p className="text-xs text-[#94A3B8]">Diagnostic Skill Assessment</p>
                </div>
                <div className="h-8 w-px bg-white/15" />
                <div>
                  <p className="font-display text-lg font-bold text-emerald-400">₹0 Free</p>
                  <p className="text-xs text-[#94A3B8]">Zero Paid Paywalls</p>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Preview Card + Floating Stat Cards (over 3D Brain) */}
            <div className="relative lg:col-span-6 lg:py-8">
              <div className="relative mx-auto max-w-md lg:ml-auto lg:mr-4 lg:mt-24">
                {/* Floating Badge 1: Top-Left */}
                <div className="mb-3 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-xl sm:inline-flex lg:absolute lg:-left-10 lg:-top-10 lg:mb-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-[#6C5CE7]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Curriculum</p>
                    <p className="font-display text-base font-bold text-slate-900">
                      {ALL_COURSES.length}+ Courses
                    </p>
                  </div>
                </div>

                {/* Floating Badge 2: Top-Right */}
                <div className="mb-3 ml-2 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-xl sm:inline-flex lg:absolute lg:-right-6 lg:top-8 lg:mb-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Certificates</p>
                    <p className="font-display text-base font-bold text-slate-900">PDF Verified</p>
                  </div>
                </div>

                {/* Interactive Code Window */}
                <div className="overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#0A2118]/75 shadow-2xl backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-white/10 bg-[#061A12]/90 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      <span className="ml-2 font-mono text-xs text-[#94A3B8]">
                        lesson_03_rag_similarity.py
                      </span>
                    </div>
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                      Pyodide WASM
                    </span>
                  </div>
                  <pre className="overflow-x-auto p-5 font-mono text-[14.5px] font-normal leading-6 text-[#E2E8F0]">
                    <code>{`def cosine_similarity(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na = sum(x * x for x in a) ** 0.5
    nb = sum(y * y for y in b) ** 0.5
    return round(dot / (na * nb), 3)

print("Match:", cosine_similarity([1, 2], [2, 4]))`}</code>
                  </pre>
                  <div className="border-t border-white/10 bg-[#061A12]/80 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-emerald-400">
                        $ python3 main.py → Match: 1.0
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-semibold text-indigo-300">
                        <Flame className="h-3 w-3 text-amber-400" /> +80 XP
                      </span>
                    </div>
                  </div>
                </div>

                {/* Floating Badge 3: Bottom-Left */}
                <div className="mt-3 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-xl sm:inline-flex lg:absolute lg:-bottom-6 lg:-left-8 lg:mt-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-[#6C5CE7]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Interactive Labs</p>
                    <p className="font-display text-base font-bold text-slate-900">
                      {totalPublishedLessons}+ Programs
                    </p>
                  </div>
                </div>

                {/* Floating Badge 4: Bottom-Right */}
                <div className="ml-2 mt-3 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-xl sm:inline-flex lg:absolute lg:-bottom-8 lg:-right-4 lg:mt-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Student Access</p>
                    <p className="font-display text-base font-bold text-slate-900">100% Free</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Why Choose Us (Clean Light Grid matching reference) */}
      <section className="bg-[#F8FAFC] py-16 text-slate-900 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-[#6C5CE7]">
              Why Choose ASIST Guided Labs
            </p>
            <h2 className="mt-2 font-sans text-2xl font-bold text-slate-900 sm:text-[32px] sm:leading-tight">
              The Best Learning Experience
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Interactive Guided Labs',
                desc: 'Practice C, Python, HTML/CSS, JavaScript, and SQL inside browser workspaces with instant automated checks.',
                icon: Code2,
                iconBg: 'bg-[#6C5CE7]/15 text-[#6C5CE7]',
              },
              {
                title: 'Learn at Your Pace',
                desc: 'Unlock a personalized syllabus roadmap tailored from your 10-topic diagnostic skill assessment.',
                icon: Clock,
                iconBg: 'bg-emerald-500/15 text-emerald-600',
              },
              {
                title: 'Verified Certificates',
                desc: 'Earn verifiable PDF completion certificates after passing course programs and project criteria.',
                icon: Award,
                iconBg: 'bg-amber-500/15 text-amber-600',
              },
              {
                title: 'AI Coding Mentor',
                desc: 'Flip any task card for progressive hints, visual flowcharts, line-by-line explanations, and debugging help.',
                icon: Bot,
                iconBg: 'bg-sky-500/15 text-sky-600',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-sans text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Featured Interactive Courses + Dark Stats Strip */}
      <section className="bg-white pb-16 pt-12 text-slate-900 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-sans text-xs font-bold uppercase tracking-widest text-[#6C5CE7]">
                Popular Courses
              </p>
              <h2 className="mt-1 font-sans text-2xl font-bold text-slate-900 sm:text-[32px] sm:leading-tight">
                Featured Interactive Courses
              </h2>
            </div>
            <Link
              href="/courses"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-sans text-sm font-semibold text-slate-800 transition hover:border-[#6C5CE7] hover:text-[#6C5CE7]"
            >
              View All Courses ({ALL_COURSES.length})
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCourses.map((course) => (
              <Link
                key={course.slug}
                href={`/courses/${course.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div>
                  <div className="relative p-2.5 pb-0">
                    <CourseArtwork
                      category={course.category}
                      title={course.title}
                      language={course.primary_language}
                      compact
                    />
                    <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#6C5CE7] shadow-md transition group-hover:scale-110">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </div>

                  <div className="p-4">
                    <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#6C5CE7]">
                      {course.category}
                    </span>
                    <h3 className="mt-2.5 font-sans text-[20px] font-semibold leading-snug text-slate-900 group-hover:text-[#6C5CE7]">
                      {course.title}
                    </h3>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" /> {course.lessons.length} Lessons
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {course.estimated_hours}h
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                  <span className="font-sans text-base font-bold text-[#6C5CE7]">Free (₹0)</span>
                  <span className="text-xs font-semibold text-emerald-600">
                    +{course.xp_reward} XP →
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Dark Rounded Metrics Pill Banner */}
          <div className="mt-14 rounded-2xl bg-[#070B24] px-6 py-8 text-white shadow-xl sm:px-10">
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {[
                {
                  icon: GraduationCap,
                  value: `${ALL_COURSES.length}+`,
                  label: 'Curriculum Courses',
                },
                {
                  icon: BookOpen,
                  value: `${totalPublishedLessons}+`,
                  label: 'Interactive Programs',
                },
                {
                  icon: Layers,
                  value: `${PROJECTS_CATALOG.length}+`,
                  label: 'Guided Mini-Projects',
                },
                {
                  icon: ShieldCheck,
                  value: '100% Free',
                  label: 'Zero Course Fees',
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-display text-2xl font-bold text-white">{stat.value}</p>
                      <p className="text-xs text-slate-300">{stat.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Guided Student Roadmaps & Call-to-Action Banner */}
      <section className="bg-[#F8FAFC] py-16 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-[#6C5CE7]">
              Personalized Learning Paths
            </p>
            <h2 className="mt-2 font-sans text-2xl font-bold text-slate-900 sm:text-[32px] sm:leading-tight">
              Built for Every Amrita Sai Branch
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                track: 'Zero-Experience Beginner Track',
                audience: '1st Year CSE / ECE / EEE',
                summary:
                  'Start from how computers execute instructions, master C & Python fundamentals step by step with visual flowcharts, and build your first calculator & attendance apps.',
                badge: 'CS Foundations',
              },
              {
                track: 'Web & Full-Stack Builder Track',
                audience: 'Web Development Enthusiasts',
                summary:
                  'Build responsive HTML/CSS layouts, interactive JavaScript widgets, SQL queries, and portfolio websites inside safe live browser previews.',
                badge: 'Full-Stack Web',
              },
              {
                track: 'AI & Data Science Engineering Track',
                audience: 'CSE-AIML & CSE-DS Students',
                summary:
                  'Progress cleanly from Python OOP to Data Science, Cosine Similarity RAG retrieval, Prompt Engineering, and tool-using AI workflow projects.',
                badge: 'AI & ML Lab',
              },
            ].map((card) => (
              <div
                key={card.track}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-[#6C5CE7]">
                    {card.badge}
                  </span>
                  <h3 className="mt-3 font-sans text-[20px] font-semibold text-slate-900">
                    {card.track}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-slate-600">
                    {card.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-medium text-slate-500">{card.audience}</span>
                  <Link
                    href="/paths"
                    className="text-xs font-semibold text-[#6C5CE7] hover:underline"
                  >
                    View Roadmap →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Purple Rounded CTA Banner (matching reference Newsletter / CTA card) */}
          <div className="mt-14 rounded-2xl bg-gradient-to-r from-[#6C5CE7] to-[#7C5CFF] p-6 text-white shadow-xl sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="font-sans text-xl font-bold text-white sm:text-2xl">
                    Ready to Start Your Free Coding Journey?
                  </h2>
                  <p className="mt-1 text-sm text-indigo-100">
                    Verify your personal email, take your 5-minute diagnostic assessment, and unlock
                    all guided labs immediately.
                  </p>
                </div>
              </div>

              <div className="flex w-full flex-wrap items-center gap-3 rounded-xl bg-white p-2 lg:w-auto">
                <span className="px-3 text-xs font-medium text-slate-600">
                  Open to all Amrita Sai branches • ₹0 Free
                </span>
                <Link
                  href="/register"
                  className="ml-auto rounded-lg bg-[#070B24] px-5 py-2.5 font-sans text-sm font-semibold text-white transition hover:bg-slate-900"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sleek 4-Column Dark Footer */}
      <footer className="border-t border-white/10 bg-[#05091E] py-12 text-[#94A3B8]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <AcademyLogo size={32} />
            <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
              ASIST — Guided labs: interactive programming, visual code exploration, and practical
              AI engineering for students of Amrita Sai College.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-white">
                  Explore Courses
                </Link>
              </li>
              <li>
                <Link href="/paths" className="hover:text-white">
                  Learning Paths
                </Link>
              </li>
              <li>
                <Link href="/playground" className="hover:text-white">
                  Coding Playground
                </Link>
              </li>
              <li>
                <Link href="/projects" className="hover:text-white">
                  Project Studio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Student Tools
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/register" className="hover:text-white">
                  Create Student Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  Student Log In
                </Link>
              </li>
              <li>
                <Link href="/assessment" className="hover:text-white">
                  Skill Assessment
                </Link>
              </li>
              <li>
                <Link href="/ai-lab" className="hover:text-white">
                  AI Engineering Lab
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform Access
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Amrita Sai Institute of Science &amp; Technology</li>
              <li>Personal Email Verification (Gmail / Outlook)</li>
              <li>All Core Courses Free Forever</li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-white/10 px-4 pt-6 text-[11px] sm:flex-row sm:px-6">
          <p>ASIST — Guided labs | Interactive Coding &amp; AI Learning Platform</p>
          <p>
            Open registration via personal email verification; email verification confirms email
            ownership only.
          </p>
        </div>
      </footer>
    </div>
  );
}
