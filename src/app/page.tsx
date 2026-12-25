import Link from 'next/link';
import {
  CheckCircle2,
  Code2,
  GraduationCap,
  Play,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { IntroVideoGate } from '@/components/landing/IntroVideoGate';
import { getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export default async function LandingPage() {
  let isSignedIn = false;
  if (isFirebaseAdminConfigured()) {
    const user = await getAuthenticatedUser();
    isSignedIn = Boolean(user?.emailVerified);
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#F2F6FE] text-[#0D2558]">
      <IntroVideoGate />
      {/* FULL-VIEWPORT HERO WITH LAYERED NAVY / COBALT / SKY WAVES */}
      <section className="relative flex min-h-[100svh] flex-col overflow-hidden">
        {/* Background Canvas + Smooth Organic Waves */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-0 overflow-hidden"
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 72% 45%, rgba(191,219,254,0.65) 0%, rgba(235,243,255,0.45) 38%, rgba(244,247,255,0.92) 72%), linear-gradient(135deg, #EAF1FE 0%, #F5F8FF 48%, #E4EEFD 100%)',
            }}
          />

          {/* Top-Left Deep Navy & Aqua Layered Wave (subtle & compact on mobile so dark text stays readable) */}
          <svg
            viewBox="0 0 700 420"
            className="pointer-events-none absolute left-0 top-0 h-[170px] w-[260px] opacity-35 sm:h-[360px] sm:w-[620px] sm:opacity-100"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M0 0H395C335 78 265 110 175 162C95 208 42 260 0 330V0Z"
              fill="url(#tl-navy)"
            />
            <path
              d="M0 165C95 168 188 122 252 58C295 14 345 4 388 0H0V165Z"
              fill="#0B2252"
              fillOpacity="0.92"
            />
            <path
              d="M0 280C82 225 140 165 215 118C272 82 332 62 410 42C305 135 205 215 0 345V280Z"
              fill="#7DD3FC"
              fillOpacity="0.34"
            />
            <path
              d="M0 0H290C242 52 195 88 118 120C62 144 24 166 0 198V0Z"
              fill="#1E3A8A"
              fillOpacity="0.45"
            />
            <defs>
              <linearGradient id="tl-navy" x1="0" y1="0" x2="360" y2="260">
                <stop stopColor="#091D47" />
                <stop offset="1" stopColor="#1D4ED8" />
              </linearGradient>
            </defs>
          </svg>

          {/* Top-Right Soft Periwinkle / Sky Diagonal Ribbon */}
          <svg
            viewBox="0 0 700 500"
            className="absolute right-0 top-0 h-[460px] w-[580px]"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M700 0H330C425 90 505 165 565 275C618 370 658 430 700 480V0Z"
              fill="url(#tr-ribbon)"
              fillOpacity="0.42"
            />
            <path
              d="M700 0H475C540 65 605 145 645 250C670 315 688 370 700 410V0Z"
              fill="#93C5FD"
              fillOpacity="0.28"
            />
            <defs>
              <linearGradient id="tr-ribbon" x1="340" y1="0" x2="700" y2="460">
                <stop stopColor="#DBEAFE" />
                <stop offset="1" stopColor="#A5B4FC" stopOpacity="0.55" />
              </linearGradient>
            </defs>
          </svg>

          {/* Right Behind-Editor Floating Soft Sky/Lavender Shapes */}
          <div
            className="absolute right-[6%] top-[22%] hidden h-[280px] w-[390px] -rotate-6 rounded-[2.75rem] bg-gradient-to-br from-[#BFDBFE]/45 via-[#E0E7FF]/35 to-[#BAE6FD]/45 blur-[1px] lg:block"
          />
          <div
            className="absolute right-[19%] top-[34%] hidden h-32 w-32 rounded-3xl bg-[#7DD3FC]/35 blur-[1px] lg:block"
          />

          {/* Bottom-Left Soft Aqua Mist Wave */}
          <svg
            viewBox="0 0 900 260"
            className="absolute bottom-0 left-0 h-[210px] w-[72vw] min-w-[600px]"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M0 95C130 62 245 125 385 155C540 188 705 162 900 260H0V95Z"
              fill="url(#bl-aqua)"
            />
            <defs>
              <linearGradient id="bl-aqua" x1="0" y1="90" x2="640" y2="260">
                <stop stopColor="#A5F3FC" stopOpacity="0.38" />
                <stop offset="0.6" stopColor="#DBEAFE" stopOpacity="0.34" />
                <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>

          {/* Bottom-Right Sweeping Deep-Navy → Cobalt → Aqua Wave */}
          <svg
            viewBox="0 0 1100 320"
            className="absolute bottom-0 right-0 h-[240px] w-[82vw] min-w-[700px] sm:h-[290px]"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M1100 320H120C295 270 430 225 565 182C725 130 900 68 1100 8V320Z"
              fill="#67E8F9"
              fillOpacity="0.28"
            />
            <path
              d="M1100 320H290C445 272 590 218 715 165C855 106 975 72 1100 35V320Z"
              fill="url(#br-cobalt)"
            />
            <path
              d="M1100 320H475C610 265 735 215 865 168C955 136 1030 116 1100 98V320Z"
              fill="#0A204E"
            />
            <defs>
              <linearGradient id="br-cobalt" x1="300" y1="300" x2="1100" y2="60">
                <stop stopColor="#60A5FA" stopOpacity="0.55" />
                <stop offset="0.55" stopColor="#1D4ED8" stopOpacity="0.88" />
                <stop offset="1" stopColor="#0D2558" />
              </linearGradient>
            </defs>
          </svg>

          {/* Subtle Corner Dot Grids */}
          <div
            className="absolute left-5 top-[72px] hidden h-20 w-24 opacity-55 md:block"
            style={{
              backgroundImage: 'radial-gradient(rgba(224,242,254,0.85) 2.2px, transparent 2.2px)',
              backgroundSize: '18px 18px',
            }}
          />
          <div
            className="absolute bottom-8 right-8 hidden h-20 w-28 opacity-45 md:block"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.85) 2.2px, transparent 2.2px)',
              backgroundSize: '18px 18px',
            }}
          />
        </div>

        {/* Floating Pill Navbar */}
        <header className="relative z-30 mx-auto mt-3 w-full max-w-6xl px-3 sm:mt-5 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-2 rounded-full border border-white bg-white/95 px-3.5 shadow-[0_14px_38px_-14px_rgba(13,37,88,0.18)] backdrop-blur-xl sm:h-16 sm:gap-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <Link href="/" className="shrink-0">
                <AcademyLogo size={30} />
              </Link>
              <span className="hidden h-7 w-px bg-[#D8E2F2] sm:inline-block" />
            </div>

            <nav aria-label="Primary site navigation" className="hidden items-center gap-7 md:flex">
              <Link
                href="/"
                className="border-b-2 border-[#0D2558] pb-0.5 font-sans text-[14.5px] font-semibold text-[#0D2558]"
              >
                Home
              </Link>
              <Link
                href="/courses"
                className="font-sans text-[14.5px] font-medium text-[#3B4E70] transition hover:text-[#1D4ED8]"
              >
                Courses
              </Link>
              <Link
                href="/paths"
                className="font-sans text-[14.5px] font-medium text-[#3B4E70] transition hover:text-[#1D4ED8]"
              >
                Learning Paths
              </Link>
              <Link
                href="/projects"
                className="font-sans text-[14.5px] font-medium text-[#3B4E70] transition hover:text-[#1D4ED8]"
              >
                Projects
              </Link>
              <a
                href="#about"
                className="font-sans text-[14.5px] font-medium text-[#3B4E70] transition hover:text-[#1D4ED8]"
              >
                About
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {isSignedIn ? (
                <Link
                  href="/paths"
                  className="rounded-full bg-[#0D2558] px-3.5 py-1.5 font-sans text-xs font-semibold text-white shadow-[0_8px_18px_-6px_rgba(13,37,88,0.45)] transition hover:bg-[#163A84] sm:px-5 sm:py-2 sm:text-sm"
                >
                  Dashboard →
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-full border border-[#0D2558]/25 bg-white px-3 py-1.5 font-sans text-xs font-semibold text-[#0D2558] transition hover:bg-[#EEF3FD] sm:px-4 sm:text-sm"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-[#0D2558] px-3.5 py-1.5 font-sans text-xs font-semibold text-white shadow-[0_8px_18px_-6px_rgba(13,37,88,0.45)] transition hover:bg-[#163A84] sm:px-5 sm:text-sm"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Vertically Centered Hero Content */}
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
          <div className="grid w-full items-center gap-10 sm:gap-12 lg:grid-cols-12">
            {/* Left Hero Column (min-w-0 prevents CSS grid expansion on mobile) */}
            <div className="min-w-0 lg:col-span-6">
              <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#D4E0F5] bg-white/95 px-3.5 py-1.5 font-sans text-[10.5px] font-bold uppercase tracking-wider text-[#0D2558] shadow-sm sm:px-4 sm:text-[11px]">
                <GraduationCap className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                <span className="truncate">Interactive Programming Education</span>
              </span>

              <h1 className="mt-5 font-display text-[30px] font-extrabold leading-[1.1] tracking-tight text-[#0D2558] sm:mt-6 sm:text-[46px] lg:text-[52px]">
                <span className="block lg:whitespace-nowrap">Learn Programming.</span>
                <span className="block lg:whitespace-nowrap">Build Skills. Create Your</span>
                <span className="relative mt-1 inline-block">
                  <span className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#38BDF8] bg-clip-text text-transparent">
                    Future.
                  </span>
                  <svg
                    viewBox="0 0 210 18"
                    className="mt-0.5 h-3 w-36 sm:w-52"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 13C55 3 145 3 207 10"
                      stroke="url(#future-underline)"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="future-underline" x1="0" y1="0" x2="210" y2="0">
                        <stop stopColor="#2563EB" />
                        <stop offset="1" stopColor="#38BDF8" />
                      </linearGradient>
                    </defs>
                  </svg>
                </span>
              </h1>

              <p className="mt-4 max-w-[520px] font-sans text-[15px] leading-relaxed text-[#425475] sm:mt-5 sm:text-[17px]">
                A structured, hands-on learning platform designed to help students understand
                programming fundamentals, practise coding, solve problems, and develop real-world
                software projects.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-3.5">
                <Link
                  href={isSignedIn ? '/paths' : '/login'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0D2558] px-6 py-3 font-sans text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(13,37,88,0.55)] transition hover:bg-[#163A84] sm:w-auto sm:px-7 sm:text-[15px]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Learning →
                </Link>
                <Link
                  href="/playground"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#0D2558]/30 bg-white/90 px-5 py-3 font-sans text-sm font-semibold text-[#0D2558] shadow-sm transition hover:bg-white sm:w-auto sm:px-6 sm:text-[15px]"
                >
                  <Code2 className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                  Open Coding Playground
                </Link>
              </div>
            </div>

            {/* Right Dark Navy Code Editor Card (min-w-0 prevents <pre> from widening mobile viewport) */}
            <div className="relative min-w-0 lg:col-span-6 lg:pl-4">
              {/* Floating Decorative Code Badge (positioned cleanly clear of header text) */}
              <div
                aria-hidden="true"
                className="absolute -right-4 -top-11 z-20 hidden h-14 w-14 rotate-6 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#0D2558] text-white shadow-[0_14px_28px_-8px_rgba(13,37,88,0.55)] sm:flex"
              >
                <Code2 className="h-7 w-7" />
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#2A4C8F]/70 bg-[#0D1F42] shadow-[0_28px_64px_-20px_rgba(13,37,88,0.55)]">
                {/* Title Bar */}
                <div className="flex items-center justify-between border-b border-white/10 bg-[#132957] px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Code2 className="h-4 w-4 text-[#60A5FA]" />
                    <span className="font-mono text-xs font-medium text-[#E2E8F0]">
                      student_marks_analyzer.py
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]" />
                    </div>
                    <span className="rounded-full bg-[#1E3A73] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#C7F2DD]">
                      ● Python 3
                    </span>
                  </div>
                </div>

                {/* Syntax-Highlighted Preview Code */}
                <pre className="overflow-x-auto px-5 py-5 font-mono text-[13px] leading-7 sm:text-[13.5px]">
                  <code>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">1</span>
                      <span className="text-[#C084FC]">def</span>{' '}
                      <span className="text-[#FDE68A]">compute_grade</span>
                      <span className="text-[#E2E8F0]">(marks):</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">2</span>
                      <span className="text-[#E2E8F0]">    total = </span>
                      <span className="text-[#60A5FA]">sum</span>
                      <span className="text-[#E2E8F0]">(marks)</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">3</span>
                      <span className="text-[#E2E8F0]">    average = total / </span>
                      <span className="text-[#60A5FA]">len</span>
                      <span className="text-[#E2E8F0]">(marks)</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">4</span>
                      <span className="text-[#E2E8F0]">    status = </span>
                      <span className="text-[#86EFAC]">&quot;Eligible&quot;</span>{' '}
                      <span className="text-[#C084FC]">if</span>{' '}
                      <span className="text-[#E2E8F0]">average &gt;= </span>
                      <span className="text-[#FBBF24]">60</span>{' '}
                      <span className="text-[#C084FC]">else</span>{' '}
                      <span className="text-[#86EFAC]">&quot;Review&quot;</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">5</span>
                      <span className="text-[#C084FC]">    return</span>{' '}
                      <span className="text-[#60A5FA]">round</span>
                      <span className="text-[#E2E8F0]">(average, </span>
                      <span className="text-[#FBBF24]">1</span>
                      <span className="text-[#E2E8F0]">), status</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">6</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">7</span>
                      <span className="text-[#E2E8F0]">avg, verdict = </span>
                      <span className="text-[#FDE68A]">compute_grade</span>
                      <span className="text-[#E2E8F0]">([</span>
                      <span className="text-[#FBBF24]">78</span>
                      <span className="text-[#E2E8F0]">, </span>
                      <span className="text-[#FBBF24]">84</span>
                      <span className="text-[#E2E8F0]">, </span>
                      <span className="text-[#FBBF24]">90</span>
                      <span className="text-[#E2E8F0]">])</span>
                    </div>
                    <div>
                      <span className="mr-4 select-none text-[#4F6B9B]">8</span>
                      <span className="text-[#60A5FA]">print</span>
                      <span className="text-[#E2E8F0]">(f</span>
                      <span className="text-[#FDBA74]">&quot;Average: {'{avg}'}% | Status: {'{verdict}'}&quot;</span>
                      <span className="text-[#E2E8F0]">)</span>
                    </div>
                  </code>
                </pre>

                {/* Output Status Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A1936] px-4 py-3 font-mono text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-[#E2E8F0]">
                    <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                    Output: Average: 84.0% | Status: Eligible
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#C7F2DD] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D4A35]">
                    <CheckCircle2 className="h-3 w-3" />
                    Execution Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Value Section */}
      <section id="about" className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="template-card grid gap-8 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Academic Mission
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#0D2558] sm:text-[28px]">
              Building Technical Readiness Through Practical Study
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#425475]">
              Amrita Sai provides a disciplined environment for engineering and technology learners
              to move systematically from first syntax to structured software engineering habits.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-7">
            {[
              'Programming fundamentals',
              'Logical thinking',
              'Practical coding experience',
              'Independent problem-solving',
              'Project development',
              'Internship and career preparation',
            ].map((pillar) => (
              <div
                key={pillar}
                className="flex items-center gap-3 rounded-xl border border-[#DCE6F7] bg-white/85 px-4 py-3 shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                <span className="text-sm font-medium text-[#0D2558]">{pillar}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Minimal Deep-Navy Footer */}
      <footer className="relative z-10 border-t border-white/15 bg-[#0D2558] py-12 text-[#DCE6F7]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <AcademyLogo size={32} inverted />
            <p className="mt-3 text-xs leading-relaxed text-[#B7C8E6]">
              Student Coding and Programming Learning Platform for structured academic study and
              hands-on software engineering practice.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Learning</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#C7D7F2]">
              <li><a href="#about" className="hover:text-white">About the platform</a></li>
              <li><Link href="/courses" className="hover:text-white">Courses</Link></li>
              <li><Link href="/paths" className="hover:text-white">Learning paths</Link></li>
              <li><Link href="/projects" className="hover:text-white">Projects</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Student Access</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#C7D7F2]">
              <li><Link href="/register" className="hover:text-white">Create Account</Link></li>
              <li><Link href="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link href="/playground" className="hover:text-white">Coding Playground</Link></li>
              <li><Link href="/assessment" className="hover:text-white">Skill Assessment</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Policies &amp; Disclosure</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#C7D7F2]">
              <li>Privacy policy: Private student records protected by authentication &amp; RLS.</li>
              <li>Terms of service: Core learning content is available for registered learners.</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
