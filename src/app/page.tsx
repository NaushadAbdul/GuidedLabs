import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  FolderGit2,
  Layers,
  Terminal,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { CourseArtwork } from '@/components/courses/CourseArtwork';
import { getPublishedCourses } from '@/data/courses';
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
  const featuredSlugs = [
    'c-programming',
    'python-programming',
    'sql-fundamentals',
    'html-css-web',
  ];
  const featuredCourses = featuredSlugs
    .map((slug) => publishedCourses.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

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
    <div className="min-h-screen bg-[#F5F7F5] text-[#24332C]">
      {/* Section 4: Official Academic Website Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE4DE] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="rounded-lg">
            <AcademyLogo size={36} />
          </Link>

          <nav aria-label="Primary site navigation" className="hidden items-center gap-6 md:flex">
            <Link
              href="/"
              className="font-sans text-[14.5px] font-medium text-[#123B2A] transition hover:text-[#285640]"
            >
              Home
            </Link>
            <Link
              href="/courses"
              className="font-sans text-[14.5px] font-medium text-[#24332C] transition hover:text-[#123B2A]"
            >
              Courses
            </Link>
            <Link
              href="/paths"
              className="font-sans text-[14.5px] font-medium text-[#24332C] transition hover:text-[#123B2A]"
            >
              Learning Paths
            </Link>
            <Link
              href="/projects"
              className="font-sans text-[14.5px] font-medium text-[#24332C] transition hover:text-[#123B2A]"
            >
              Projects
            </Link>
            <a
              href="#about"
              className="font-sans text-[14.5px] font-medium text-[#24332C] transition hover:text-[#123B2A]"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg border border-[#DCE4DE] bg-white px-3.5 py-2 font-sans text-sm font-medium text-[#123B2A] transition hover:bg-[#EAF2EC]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#123B2A] px-4 py-2 font-sans text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Clean, Balanced Academic Minimalism) */}
      <section className="border-b border-[#DCE4DE] bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="inline-block rounded-md border border-[#DCE4DE] bg-[#EAF2EC] px-3 py-1 font-sans text-xs font-semibold uppercase tracking-wider text-[#123B2A]">
                Interactive Programming Education
              </p>

              <h1 className="mt-5 font-display text-3xl font-bold leading-[1.14] tracking-tight text-[#123B2A] sm:text-[44px] lg:text-[52px]">
                Learn Programming. Build Skills. Create Your Future.
              </h1>

              <p className="mt-5 max-w-xl font-sans text-base font-normal leading-relaxed text-[#5D6B63] sm:text-[17px]">
                A structured, hands-on learning platform designed to help students understand
                programming fundamentals, practise coding, solve problems, and develop real-world
                software projects.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#123B2A] px-5 py-3 font-sans text-[15px] font-semibold text-white transition hover:bg-[#0D2E21]"
                >
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/playground"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4DE] bg-white px-5 py-3 font-sans text-[15px] font-semibold text-[#123B2A] transition hover:bg-[#EAF2EC]"
                >
                  <Terminal className="h-4 w-4 text-[#285640]" />
                  Open Coding Playground
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#DCE4DE] pt-6">
                <div>
                  <p className="font-display text-lg font-bold text-[#123B2A]">
                    {publishedCourses.length} Tracks
                  </p>
                  <p className="text-xs text-[#77847C]">Published interactive courses</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#123B2A]">Browser Lab</p>
                  <p className="text-xs text-[#77847C]">Python, SQL, JS &amp; Web</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#287D46]">₹0 Tuition</p>
                  <p className="text-xs text-[#77847C]">Free student learning access</p>
                </div>
              </div>
            </div>

            {/* Restrained Right-Side Code Editor Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-[#DCE4DE] bg-[#131C18] shadow-card">
                <div className="flex items-center justify-between border-b border-white/10 bg-[#0D2E21] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-[#B68A45]" />
                    <span className="font-mono text-xs font-medium text-[#EAF2EC]">
                      student_marks_analyzer.py
                    </span>
                  </div>
                  <span className="rounded bg-[#285640] px-2 py-0.5 font-mono text-[11px] font-medium text-white">
                    Python 3 • Pyodide Sandbox
                  </span>
                </div>

                <pre className="overflow-x-auto p-5 font-mono text-[14.5px] leading-6 text-[#E2E8F0]">
                  <code>{`def compute_grade(marks):
    total = sum(marks)
    average = total / len(marks)
    status = "Eligible" if average >= 60 else "Review"
    return round(average, 1), status

avg, verdict = compute_grade([78, 84, 90])
print(f"Average: {avg}% | Status: {verdict}")`}</code>
                </pre>

                <div className="flex items-center justify-between border-t border-white/10 bg-[#0F1714] px-4 py-3 font-mono text-xs">
                  <span className="text-[#4ADE80]">Output: Average: 84.0% | Status: Eligible</span>
                  <span className="text-[#94A3B8]">Execution verified</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Learning Benefits (4 Feature Blocks) */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#285640]">
              Academic Approach
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#123B2A] sm:text-[28px]">
              Designed for Structured Conceptual Mastery
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Structured Learning',
                description:
                  'Learn programming through organized modules and progressive lessons.',
                icon: Layers,
              },
              {
                title: 'Hands-On Practice',
                description:
                  'Write code, execute programs, and solve practical challenges.',
                icon: Terminal,
              },
              {
                title: 'Conceptual Understanding',
                description:
                  'Understand program flow through examples, diagrams, and step-by-step explanations.',
                icon: Compass,
              },
              {
                title: 'Project-Based Learning',
                description:
                  'Apply programming concepts by building useful projects.',
                icon: FolderGit2,
              },
            ].map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="rounded-xl border border-[#DCE4DE] bg-white p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF2EC] text-[#123B2A]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-[#24332C]">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5D6B63]">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Courses (Real Published Catalog Data) */}
      <section className="border-y border-[#DCE4DE] bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#285640]">
                Curriculum Catalog
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#123B2A] sm:text-[28px]">
                Featured Programming Courses
              </h2>
            </div>
            <Link
              href="/courses"
              className="rounded-lg border border-[#DCE4DE] bg-white px-4 py-2 text-sm font-semibold text-[#123B2A] transition hover:bg-[#EAF2EC]"
            >
              View All Courses
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCourses.map((course) => (
              <div
                key={course.slug}
                className="flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-white p-4 transition hover:border-[#B8C7BD]"
              >
                <div>
                  <CourseArtwork
                    category={course.category}
                    title={course.title}
                    language={course.primary_language}
                    compact
                  />

                  <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-[#EAF2EC] px-2.5 py-0.5 font-medium text-[#123B2A]">
                      {course.primary_language.toUpperCase()}
                    </span>
                    <span className="capitalize text-[#77847C]">{course.difficulty}</span>
                  </div>

                  <h3 className="mt-3 font-display text-[19px] font-semibold leading-snug text-[#24332C]">
                    {course.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-[#5D6B63]">{course.subtitle}</p>
                </div>

                <div className="mt-5 border-t border-[#DCE4DE] pt-3">
                  <div className="flex items-center justify-between text-xs text-[#77847C]">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" /> {course.lessons.length} Lessons
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {course.estimated_hours} hrs
                    </span>
                  </div>

                  <Link
                    href={`/courses/${course.slug}`}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#123B2A] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#0D2E21]"
                  >
                    View Course <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Learning Methodology */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#285640]">
              Learning Methodology
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#123B2A] sm:text-[28px]">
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
                className="flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-white p-5"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[#B68A45]">
                    STEP {phase.step}
                  </span>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#123B2A]">
                    {phase.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#5D6B63]">{phase.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects Showcase */}
      <section className="border-y border-[#DCE4DE] bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#285640]">
                Applied Practice
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#123B2A] sm:text-[28px]">
                Representative Student Projects
              </h2>
            </div>
            <Link
              href="/projects"
              className="rounded-lg border border-[#DCE4DE] bg-white px-4 py-2 text-sm font-semibold text-[#123B2A] transition hover:bg-[#EAF2EC]"
            >
              Browse All Projects
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {showcaseProjects.map((project) => (
              <div
                key={project.slug}
                className="flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-[#F5F7F5] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono font-medium text-[#123B2A] border border-[#DCE4DE]">
                      {project.language.toUpperCase()}
                    </span>
                    <span className="capitalize text-[#77847C]">{project.difficulty}</span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#24332C]">
                    {project.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5D6B63]">
                    {project.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.skills_required.slice(0, 3).map((sk) => (
                      <span
                        key={sk}
                        className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#5D6B63] border border-[#DCE4DE]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/projects/${project.slug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B2A] hover:underline"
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
          <div className="grid gap-8 rounded-xl border border-[#DCE4DE] bg-white p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#285640]">
                Academic Mission
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-[#123B2A] sm:text-[28px]">
                Building Technical Readiness Through Practical Study
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5D6B63]">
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
                  className="flex items-center gap-3 rounded-lg border border-[#DCE4DE] bg-[#F5F7F5] px-4 py-3"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#287D46]" />
                  <span className="text-sm font-medium text-[#24332C]">{pillar}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Academic Footer */}
      <footer className="border-t border-[#DCE4DE] bg-[#0D2E21] py-12 text-[#EAF2EC]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <AcademyLogo size={32} inverted />
            <p className="mt-3 text-xs leading-relaxed text-[#EAF2EC]/75">
              Student Coding and Programming Learning Platform for structured academic study and
              hands-on software engineering practice.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Learning
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#EAF2EC]/80">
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
            <ul className="mt-3 space-y-2 text-xs text-[#EAF2EC]/80">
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
            <ul className="mt-3 space-y-2 text-xs text-[#EAF2EC]/80">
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
