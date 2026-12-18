import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Flame,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { AIBrainParticleBackground } from '@/components/hero/AIBrainParticleBackground';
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
    <div className="min-h-screen bg-[#061A12] text-text-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-emerald-500/15 bg-[#061A12]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <AcademyLogo size={36} />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/courses"
              className="hidden font-sans text-[15px] font-medium text-text-nav transition hover:text-text-primary sm:inline-block"
            >
              Course Catalog
            </Link>
            <Link
              href="/playground"
              className="hidden font-sans text-[15px] font-medium text-text-nav transition hover:text-text-primary sm:inline-block"
            >
              Playground
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-border-subtle bg-bg-secondary/90 px-4 py-2 font-sans text-[15px] font-semibold text-white transition hover:border-border-strong"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-4 py-2 font-sans text-[15px] font-semibold text-white shadow-glow hover:opacity-95"
            >
              Start Free
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section with Real-Time 3D WebGL AI Brain Particle Background */}
      <section className="relative min-h-[calc(100vh-4.1rem)] overflow-hidden bg-gradient-to-br from-[#061A12] via-[#071D14] to-[#0A2118]">
        {/* Atmospheric emerald volumetric backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 72% 45%, rgba(16, 185, 129, 0.16) 0%, rgba(34, 197, 94, 0.06) 35%, rgba(6, 26, 18, 0) 70%)',
          }}
        />

        {/* Real-Time Three.js WebGL AI Brain Sculpture */}
        <AIBrainParticleBackground />

        {/* Left readability scrim so headline & buttons stay crystal sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#061A12]/90 via-[#061A12]/48 to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Amrita Sai College Students • 100% Free Core Learning
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-text-primary sm:text-5xl lg:text-[64px]">
              Learn to code by{' '}
              <span className="bg-gradient-to-r from-[#A855F7] via-[#8B5CF6] to-[#06B6D4] bg-clip-text text-transparent">
                building & running
              </span>{' '}
              real programs.
            </h1>
            <p className="mt-5 max-w-2xl font-sans text-base font-normal leading-relaxed text-text-secondary sm:text-[17px]">
              No passive video playlists. Discover your starting level with a diagnostic skill
              assessment, follow a personalized coding roadmap, execute Python, JavaScript, SQL,
              and Web code directly in browser sandboxes, and build portfolio-ready projects.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet px-6 py-3.5 font-sans text-[15px] font-semibold text-white shadow-glow transition hover:opacity-95 sm:text-base"
              >
                Create Student Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/playground"
                className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-secondary/90 px-5 py-3.5 font-sans text-[15px] font-semibold text-white transition hover:border-border-strong sm:text-base"
              >
                <Terminal className="h-4 w-4 text-cyan-400" />
                Try Live Coding Playground
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-3.5 font-sans text-[15px] font-medium text-text-nav hover:text-text-primary"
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
          <div className="lg:col-span-5 lg:mt-40">
            <div className="overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#0A2118]/75 shadow-card backdrop-blur-md">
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
              <pre className="overflow-x-auto p-5 font-mono text-[14.5px] font-normal leading-6 text-text-code">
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
        </div>
      </section>

      <footer className="border-t border-border-subtle bg-bg-secondary/50 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-text-muted sm:flex-row sm:px-6">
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
