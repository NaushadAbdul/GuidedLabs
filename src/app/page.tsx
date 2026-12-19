import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Terminal,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { getPublishedCourses } from '@/data/courses';
import { PROJECTS_CATALOG } from '@/data/projects';
import { getAuthenticatedUser } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export default async function LandingPage() {
  if (isFirebaseAdminConfigured()) {
    const user = await getAuthenticatedUser();
    if (user?.emailVerified) {
      redirect('/paths');
    }
  }

  const publishedCourses = getPublishedCourses();

  const showcaseSlugs = [
    'interactive-calculator',
    'student-marks-grade-calculator',
    'student-management-system',
    'personal-portfolio-website',
  ];
  const showcaseProjects = showcaseSlugs
    .map((slug) => PROJECTS_CATALOG.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="min-h-screen bg-[#FBFBF8] text-[#1F2A33]">
      {/* Section 4: Official Academic Website Header */}
      <header className="sticky top-0 z-30 border-b border-[#DBE3E9] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="rounded-lg">
            <AcademyLogo size={36} />
          </Link>

          <nav aria-label="Primary site navigation" className="hidden items-center gap-6 md:flex">
            <Link
              href="/"
              className="font-sans text-[14.5px] font-medium text-[#2D6BA3] transition hover:text-[#6AA6DA]"
            >
              Home
            </Link>
            <Link
              href="/courses"
              className="font-sans text-[14.5px] font-medium text-[#1F2A33] transition hover:text-[#2D6BA3]"
            >
              Courses
            </Link>
            <Link
              href="/paths"
              className="font-sans text-[14.5px] font-medium text-[#1F2A33] transition hover:text-[#2D6BA3]"
            >
              Learning Paths
            </Link>
            <Link
              href="/projects"
              className="font-sans text-[14.5px] font-medium text-[#1F2A33] transition hover:text-[#2D6BA3]"
            >
              Projects
            </Link>
            <a
              href="#about"
              className="font-sans text-[14.5px] font-medium text-[#1F2A33] transition hover:text-[#2D6BA3]"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg border border-[#DBE3E9] bg-white px-3.5 py-2 font-sans text-sm font-medium text-[#2D6BA3] transition hover:bg-[#DBE3E9]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#2D6BA3] px-4 py-2 font-sans text-sm font-semibold text-white transition hover:bg-[#215382]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Clean, Balanced Academic Minimalism) */}
      <section className="border-b border-[#DBE3E9] bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="inline-block rounded-md border border-[#C5CA84] bg-[#E1E5AC] px-3 py-1 font-sans text-xs font-semibold uppercase tracking-wider text-[#26301D]">
                Interactive Programming Education
              </p>

              <h1 className="mt-5 font-display text-3xl font-bold leading-[1.14] tracking-tight text-[#2D6BA3] sm:text-[44px] lg:text-[52px]">
                Learn Programming. Build Skills. Create Your Future.
              </h1>

              <p className="mt-5 max-w-xl font-sans text-base font-normal leading-relaxed text-[#4F606E] sm:text-[17px]">
                A structured, hands-on learning platform designed to help students understand
                programming fundamentals, practise coding, solve problems, and develop real-world
                software projects.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-5 py-3 font-sans text-[15px] font-semibold text-white transition hover:bg-[#215382]"
                >
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/playground"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#DBE3E9] bg-white px-5 py-3 font-sans text-[15px] font-semibold text-[#2D6BA3] transition hover:bg-[#DBE3E9]"
                >
                  <Terminal className="h-4 w-4 text-[#6AA6DA]" />
                  Open Coding Playground
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#DBE3E9] pt-6">
                <div>
                  <p className="font-display text-lg font-bold text-[#2D6BA3]">
                    {publishedCourses.length} Tracks
                  </p>
                  <p className="text-xs text-[#6E7F8C]">Published interactive courses</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#2D6BA3]">Browser Lab</p>
                  <p className="text-xs text-[#6E7F8C]">Python, SQL, JS &amp; Web</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#2D6BA3]">₹0 Tuition</p>
                  <p className="text-xs text-[#6E7F8C]">Free student learning access</p>
                </div>
              </div>
            </div>

            {/* Restrained Right-Side Code Editor Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-[#B6C8D6] bg-[#FBFBF8] shadow-card">
                <div className="flex items-center justify-between border-b border-[#B6C8D6] bg-[#DBE3E9] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-[#2D6BA3]" />
                    <span className="font-mono text-xs font-semibold text-[#1F2A33]">
                      student_marks_analyzer.py
                    </span>
                  </div>
                  <span className="rounded bg-[#E1E5AC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#26301D]">
                    Python 3 • Pyodide Sandbox
                  </span>
                </div>

                <pre className="overflow-x-auto bg-[#FBFBF8] p-5 font-mono text-[14.5px] leading-6 text-[#1F2D3A]">
                  <code>{`def compute_grade(marks):
    total = sum(marks)
    average = total / len(marks)
    status = "Eligible" if average >= 60 else "Review"
    return round(average, 1), status

avg, verdict = compute_grade([78, 84, 90])
print(f"Average: {avg}% | Status: {verdict}")`}</code>
                </pre>

                <div className="flex items-center justify-between border-t border-white/25 bg-[#6AA6DA] px-4 py-3 font-mono text-xs">
                  <span className="font-semibold text-white">
                    Output: Average: 84.0% | Status: Eligible
                  </span>
                  <span className="rounded bg-[#E1E5AC] px-2 py-0.5 text-[10px] font-semibold text-[#26301D]">
                    Execution verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Learning Methodology */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6AA6DA]">
              Learning Methodology
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#2D6BA3] sm:text-[28px]">
              A Clear Five-Step Study Workflow
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-5">
            {[
              { step: '01', title: 'Understand', desc: 'Read clear concept explanations and objectives.' },
              { step: '02', title: 'Explore Examples', desc: 'Inspect traced programs and expected outputs.' },
              { step: '03', title: 'Write Code', desc: 'Practise directly inside the coding workspace.' },
              { step: '04', title: 'Test Solutions', desc: 'Run test cases and review error feedback.' },
              { step: '05', title: 'Build Projects', desc: 'Synthesize skills into structured applications.' },
            ].map((phase) => (
              <div
                key={phase.step}
                className="flex flex-col justify-between rounded-xl border border-[#DBE3E9] bg-white p-5"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[#6A7830]">
                    STEP {phase.step}
                  </span>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#2D6BA3]">
                    {phase.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#4F606E]">{phase.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects Showcase */}
      <section className="border-y border-[#DBE3E9] bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6AA6DA]">
                Applied Practice
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#2D6BA3] sm:text-[28px]">
                Representative Student Projects
              </h2>
            </div>
            <Link
              href="/projects"
              className="rounded-lg border border-[#DBE3E9] bg-white px-4 py-2 text-sm font-semibold text-[#2D6BA3] transition hover:bg-[#DBE3E9]"
            >
              Browse All Projects
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {showcaseProjects.map((project) => (
              <div
                key={project.slug}
                className="flex flex-col justify-between rounded-xl border border-[#DBE3E9] bg-[#FBFBF8] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono font-medium text-[#2D6BA3] border border-[#DBE3E9]">
                      {project.language.toUpperCase()}
                    </span>
                    <span className="capitalize text-[#6E7F8C]">{project.difficulty}</span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#1F2A33]">
                    {project.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4F606E]">
                    {project.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.skills_required.slice(0, 3).map((sk) => (
                      <span
                        key={sk}
                        className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#4F606E] border border-[#DBE3E9]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/projects/${project.slug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2D6BA3] hover:underline"
                >
                  View Project <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Value Section */}
      <section id="about" className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 rounded-xl border border-[#DBE3E9] bg-white p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6AA6DA]">
                Academic Mission
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#2D6BA3] sm:text-[28px]">
                Building Technical Readiness Through Practical Study
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4F606E]">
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
                  className="flex items-center gap-3 rounded-lg border border-[#DBE3E9] bg-[#FBFBF8] px-4 py-3"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2D6BA3]" />
                  <span className="text-sm font-medium text-[#1F2A33]">{pillar}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Academic Footer */}
      <footer className="border-t border-[#DBE3E9] bg-[#215382] py-12 text-[#DBE3E9]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <AcademyLogo size={32} inverted />
            <p className="mt-3 text-xs leading-relaxed text-[#DBE3E9]/75">
              Student Coding and Programming Learning Platform for structured academic study and
              hands-on software engineering practice.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Learning
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#DBE3E9]/80">
              <li>
                <a href="#about" className="hover:text-white">
                  About the platform
                </a>
              </li>
              <li>
                <Link href="/courses" className="hover:text-white">
                  Courses
                </Link>
              </li>
              <li>
                <Link href="/paths" className="hover:text-white">
                  Learning paths
                </Link>
              </li>
              <li>
                <Link href="/projects" className="hover:text-white">
                  Projects
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Student Access
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#DBE3E9]/80">
              <li>
                <Link href="/register" className="hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/playground" className="hover:text-white">
                  Coding Playground
                </Link>
              </li>
              <li>
                <Link href="/assessment" className="hover:text-white">
                  Skill Assessment
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Policies &amp; Disclosure
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#DBE3E9]/80">
              <li>Privacy policy: Private student records protected by authentication &amp; RLS.</li>
              <li>Terms of service: Core learning content is free for registered learners.</li>
              <li>
                Personal email verification confirms address ownership only and does not claim
                official university accreditation.
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
