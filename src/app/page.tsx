import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Compass,
  Flame,
  ShieldCheck,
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
    <div className="flex min-h-screen flex-col bg-[#05091E] text-text-primary">
      {/* Top Navbar (Template Midnight Header + Royal Purple Pill CTA) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#05091E]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <AcademyLogo size={36} />
          </Link>
          <nav className="flex items-center gap-3 sm:gap-6">
            <Link
              href="/courses"
              className="hidden font-sans text-[15px] font-medium text-[#E2E8F0] transition hover:text-white sm:inline-block"
            >
              Course Catalog
            </Link>
            <Link
              href="/playground"
              className="hidden font-sans text-[15px] font-medium text-[#E2E8F0] transition hover:text-white sm:inline-block"
            >
              Playground
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 font-sans text-[15px] font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#6C5CE7] px-4 py-2 font-sans text-[15px] font-semibold text-white shadow-glow transition hover:bg-[#5B4BD5]"
            >
              Start Free
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section (Template Visual Design + Live 3D AI Brain + Exact Original Matter) */}
      <section className="relative flex flex-1 items-center overflow-hidden bg-gradient-to-br from-[#05091E] via-[#061518] to-[#061A12]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 72% 45%, rgba(16, 185, 129, 0.16) 0%, rgba(108, 92, 231, 0.12) 38%, rgba(5, 9, 30, 0) 72%)',
          }}
        />

        {/* Real-Time Three.js WebGL AI Brain Sculpture */}
        <AIBrainParticleBackground />

        {/* Left readability scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#05091E]/92 via-[#061518]/62 to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Column: Original Headline, Paragraph & Buttons */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/35 bg-[#6C5CE7]/15 px-3.5 py-1 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                Built for Amrita Sai College Students • 100% Free Core Learning
              </div>

              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[64px]">
                Learn to code by{' '}
                <span className="bg-gradient-to-r from-[#A855F7] via-[#7C5CFF] to-[#06B6D4] bg-clip-text text-transparent">
                  building & running
                </span>{' '}
                real programs.
              </h1>

              <p className="mt-5 max-w-2xl font-sans text-base font-normal leading-relaxed text-[#C5D2D0] sm:text-[17px]">
                No passive video playlists. Discover your starting level with a diagnostic skill
                assessment, follow a personalized coding roadmap, execute Python, JavaScript, SQL,
                and Web code directly in browser sandboxes, and build portfolio-ready projects.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6C5CE7] px-6 py-3.5 font-sans text-[15px] font-semibold text-white shadow-glow transition hover:bg-[#5B4BD5] sm:text-base"
                >
                  Create Student Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/playground"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 font-sans text-[15px] font-semibold text-white backdrop-blur-sm transition hover:border-cyan-400/50 hover:bg-white/10 sm:text-base"
                >
                  <Terminal className="h-4 w-4 text-cyan-400" />
                  Try Live Coding Playground
                </Link>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-3.5 font-sans text-[15px] font-medium text-[#E2E8F0] transition hover:text-white"
                >
                  Browse {publishedCourses.length}+ Interactive Courses
                </Link>
              </div>
            </div>

            {/* Right Column: Template Framed Visual + Floating White Badges (Exact Original Stats) */}
            <div className="relative lg:col-span-6 lg:py-8">
              <div className="relative mx-auto max-w-lg lg:ml-auto lg:mr-2 lg:mt-20">
                {/* Floating White Badge 1: Top-Left */}
                <div className="mb-3 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-2xl sm:inline-flex lg:absolute lg:-left-10 lg:-top-10 lg:z-20 lg:mb-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#6C5CE7]">
                    <Terminal className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Isolated Code Sandboxes</p>
                    <p className="font-display text-sm font-bold text-slate-900">
                      Python • JS • SQL • Web
                    </p>
                  </div>
                </div>

                {/* Floating White Badge 2: Top-Right */}
                <div className="mb-3 ml-2 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-2xl sm:inline-flex lg:absolute lg:-right-6 lg:top-10 lg:z-20 lg:mb-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                    <Compass className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Diagnostic Assessment</p>
                    <p className="font-display text-sm font-bold text-slate-900">
                      10 CS &amp; AI Skill Topics
                    </p>
                  </div>
                </div>

                {/* Interactive Academy Preview Card */}
                <div className="relative z-10 overflow-hidden rounded-[22px] border border-emerald-400/25 bg-[#0A2118]/75 shadow-2xl backdrop-blur-md">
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#6C5CE7]/25 px-2.5 py-0.5 font-semibold text-indigo-200">
                        <Flame className="h-3 w-3 text-amber-400" /> +80 XP
                      </span>
                    </div>
                  </div>
                </div>

                {/* Floating White Badge 3: Bottom-Right */}
                <div className="mt-3 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-2xl sm:inline-flex lg:absolute lg:-bottom-7 lg:-right-4 lg:z-20 lg:mt-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Student Tuition</p>
                    <p className="font-display text-sm font-bold text-slate-900">₹0 Forever Free</p>
                  </div>
                </div>

                {/* Mobile compact cards for smaller screens */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:hidden">
                  {[
                    { label: 'Isolated Code Sandboxes', value: 'Python • JS • SQL • Web' },
                    { label: 'Diagnostic Assessment', value: '10 CS & AI Skill Topics' },
                    { label: 'Student Tuition', value: '₹0 Forever Free' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-md"
                    >
                      <p className="text-xs text-slate-500">{item.label}</p>
                      <p className="mt-0.5 font-display text-sm font-bold text-slate-900">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#05091E] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#94A3B8] sm:flex-row sm:px-6">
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
