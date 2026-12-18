import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Code2,
  Compass,
  Flame,
  FolderGit2,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { getPublishedCourses } from '@/data/courses';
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

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary academy-grid-bg">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-primary/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <AcademyLogo size={36} />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/courses"
              className="hidden text-sm font-medium text-text-secondary hover:text-text-primary sm:inline-block"
            >
              Course Catalog
            </Link>
            <Link
              href="/playground"
              className="hidden text-sm font-medium text-text-secondary hover:text-text-primary sm:inline-block"
            >
              Playground
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-border-subtle bg-bg-secondary px-3.5 py-2 text-sm font-medium text-text-primary hover:border-border-strong"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-2 text-sm font-semibold text-white shadow-glow hover:opacity-95"
            >
              Start Free
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Amrita Sai College Students • 100% Free Core Learning
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-text-primary sm:text-5xl lg:text-6xl">
              Learn to code by{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
                building & running
              </span>{' '}
              real programs.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
              No passive video playlists. Discover your starting level with a diagnostic skill
              assessment, follow a personalized coding roadmap, execute Python, JavaScript, SQL,
              and Web code directly in browser sandboxes, and build portfolio-ready projects.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-6 py-3.5 text-sm font-semibold text-white shadow-glow transition hover:opacity-95"
              >
                Create Student Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/playground"
                className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3.5 text-sm font-semibold text-text-primary hover:border-border-strong"
              >
                <Terminal className="h-4 w-4 text-cyan-400" />
                Try Live Coding Playground
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-3.5 text-sm font-medium text-text-secondary hover:text-text-primary"
              >
                Browse {publishedCourses.length}+ Interactive Courses
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                { label: 'Isolated Code Sandboxes', value: 'Python • JS • SQL • Web' },
                { label: 'Diagnostic Assessment', value: '10 CS & AI Skill Topics' },
                { label: 'Student Tuition', value: '₹0 Forever Free' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-border-subtle bg-bg-secondary/80 p-3.5"
                >
                  <p className="text-xs text-text-muted">{item.label}</p>
                  <p className="mt-1 font-display text-sm font-semibold text-text-primary">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Academy Preview Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-border-strong bg-bg-secondary shadow-card">
              <div className="flex items-center justify-between border-b border-border-subtle bg-bg-elevated px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-xs text-text-muted">
                    lesson_03_rag_similarity.py
                  </span>
                </div>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                  Pyodide WASM
                </span>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-xs leading-6 text-indigo-100 sm:text-sm">
                <code>{`def cosine_similarity(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na = sum(x * x for x in a) ** 0.5
    nb = sum(y * y for y in b) ** 0.5
    return round(dot / (na * nb), 3)

print("Match:", cosine_similarity([1, 2], [2, 4]))`}</code>
              </pre>
              <div className="border-t border-border-subtle bg-bg-primary/70 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400">$ python3 main.py → Match: 1.0</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-semibold text-indigo-300">
                    <Flame className="h-3 w-3 text-amber-400" /> +80 XP
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="border-t border-border-subtle bg-bg-secondary/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              An interactive digital academy built for genuine mastery
            </h2>
            <p className="mt-2 text-sm text-text-secondary sm:text-base">
              Every module pairs short explanations with runnable code, automated test verification,
              and honest progress tracking.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Compass,
                title: '10-Topic Diagnostic & Roadmap',
                desc: 'Start with a transparent skill assessment covering logic, loops, DSA, SQL, Web, and AI—then follow a tailored roadmap.',
              },
              {
                icon: Code2,
                title: 'Real In-Browser Code Execution',
                desc: 'Python (Pyodide WebAssembly), JavaScript Workers, SQLite WASM, and sandboxed HTML/CSS run right in your browser.',
              },
              {
                icon: Bot,
                title: 'Context-Aware AI Mentor',
                desc: 'Get hints before spoilers, compiler error explanations, and multilingual study help when configured on the server.',
              },
              {
                icon: FolderGit2,
                title: 'Project Studio Portfolio',
                desc: 'Ship 13 guided projects from a Portfolio Website and Student Manager to a RAG Pipeline and Tool-Calling Agent.',
              },
              {
                icon: Award,
                title: 'Verifiable PDF Certificates',
                desc: 'Earn downloadable PDF certificates with unique verification IDs after passing 100% of a published course.',
              },
              {
                icon: ShieldCheck,
                title: 'Privacy & RLS First',
                desc: 'Student profiles, roll numbers, and learning records are protected by Firebase Authentication and Firestore Security Rules.',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-border-subtle bg-bg-secondary p-6 transition hover:border-border-strong"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                  <card.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Published Tracks Preview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Published Interactive Courses Ready Today
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Additional tracks across C, C++, Java, React, Deep Learning, and Cloud are mapped in
              our full catalog with transparent development status.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 hover:text-indigo-300"
          >
            View full catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {publishedCourses.map((course) => (
            <Link
              key={course.slug}
              href={`/courses/${course.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-bg-secondary p-5 transition hover:border-border-strong"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-300">
                    {course.category}
                  </span>
                  <span className="font-mono text-xs capitalize text-text-muted">
                    {course.difficulty}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold group-hover:text-indigo-400">
                  {course.title}
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">{course.subtitle}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />
                  {course.lessons.length} interactive lessons
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />+{course.xp_reward} XP
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="border-t border-border-subtle bg-bg-secondary/50 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-text-muted sm:flex-row sm:px-6">
          <p>Amrita Sai CodeQuest — Interactive Coding & AI Learning Platform</p>
          <p>
            Open registration via personal email verification; email verification confirms email
            ownership only.
          </p>
        </div>
      </footer>
    </div>
  );
}
