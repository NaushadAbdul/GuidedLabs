# Folder Guide — Amrita Sai Guided Labs (`Codequest`)

This project runs on **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Firebase Authentication**, and **Supabase (PostgreSQL)**, hosted on **Vercel**.

Because Next.js App Router powers both frontend pages and backend API routes inside `src/app/`, every page's UI components and loading states are colocated directly inside that page's folder, while shared multi-page components live in `src/components/shared/` and backend APIs/services live in `src/app/api/` + `src/lib/`.

---

## Top-Level Project Layout

```text
Codequest/
├── src/
│   ├── app/                        # Frontend Pages (page-wise) + Backend API Routes (src/app/api/)
│   │   ├── page.tsx                # Home / Landing Page (/)
│   │   ├── IntroVideoGate.tsx      # Home Page landing video overlay
│   │   ├── layout.tsx              # Root HTML layout, fonts, and ThemeProvider
│   │   ├── globals.css             # Global theme colors, Tailwind base styles, responsive utilities
│   │   ├── not-found.tsx           # 404 Not Found page
│   │   │
│   │   ├── (Student Pages)
│   │   ├── paths/                  # My Learning (/paths) + Asist Code of the Day
│   │   ├── dashboard/              # Redirects /dashboard -> /paths
│   │   ├── courses/                # Course Catalog, Course Details, Lessons & Exams
│   │   ├── assignments/            # Student Assignments
│   │   ├── practice/               # Practice Session (DSA Practice & Practice Exercises)
│   │   ├── playground/             # Coding Playground (Editor + Terminal + Visualizer + Flip)
│   │   ├── lab-setup/              # Local Desktop Lab Setup (C, Python, Java)
│   │   ├── projects/               # Guided Project Studio Catalog & Workspaces
│   │   ├── achievements/           # Student XP & Badge Showcase
│   │   ├── ai-lab/                 # AI Learning Mentor Chat
│   │   ├── assessment/             # Skill Diagnostic Assessment & Results
│   │   ├── visualizer/             # Standalone Code & DSA Visualizer
│   │   ├── certificates/           # Public Certificate Verification
│   │   ├── profile/                # Student Profile View (/profile) & Edit (/profile/edit)
│   │   │
│   │   ├── (Auth Pages)
│   │   ├── login/                  # Student / Admin Sign In
│   │   ├── register/               # Student Account Registration
│   │   ├── forgot-password/        # Password Reset Request
│   │   ├── reset-password/         # Password Reset Confirmation
│   │   ├── verify-email/           # Email Verification Prompt
│   │   ├── complete-profile/       # First-Time Roll No / Branch Completion
│   │   ├── auth/action/            # Firebase Email Action Handler
│   │   │
│   │   ├── (Teacher / Admin Pages)
│   │   ├── admin/                  # Admin Dashboard, AI Course Generator, Analytics, Users, etc.
│   │   │
│   │   └── api/                    # Backend Serverless API Route Handlers (/api/*)
│   │
│   ├── components/
│   │   └── shared/                 # Multi-page reusable UI components ONLY
│   │       ├── auth/               # AuthSplitShell, GoogleAuthButton
│   │       ├── brand/              # AcademyLogo, StudentPixelAvatar
│   │       ├── coding/             # CodeEditor, AiMentorDrawer, CodeSensePanel, SimpleMarkdown
│   │       ├── compiler-viz/       # CompilerFlipContainer, CompilerPipelineBackface, AstTreeView
│   │       ├── layout/             # AcademyPageFrame, AppShell (sidebar/nav), PageTransition, SkyGlassBackdrop
│   │       ├── theme/              # ThemeProvider (light/dark mode)
│   │       ├── ui/                 # SpecularButton (+CSS), MoltenMetal (+CSS), Skeleton, EmptyState, NotFoundView, kinetic nav
│   │       └── workspace/          # InteractiveTerminal, FlowchartVisualizerPane, TerminalVisualizerPanel
│   │
│   ├── data/                       # Course syllabi, DSA/Practice question banks, project definitions, badges
│   ├── hooks/                      # Shared React hooks (e.g., useDebouncedValue)
│   ├── lib/                        # Backend services, DB adapters, auth guards, execution & tracer engines
│   │   ├── admin/                  # Admin auth, analytics, announcements, audit logs, settings
│   │   ├── ai/                     # Gemini client, PDF-to-Course planner/analyzer/generator, mentor
│   │   ├── assessment/             # Diagnostic scoring & evaluation engine
│   │   ├── cache/                  # Redis cache helper
│   │   ├── certificates/           # Server-side PDF certificate generation
│   │   ├── compiler-viz/           # Dynamic 6-stage compiler AST/lexer/IR/target analyzers
│   │   ├── constants/              # Navigation items (MAIN_NAV_ITEMS), branches, avatars, career goals
│   │   ├── courses/                # Course repository loader
│   │   ├── dashboard/              # Student dashboard loader
│   │   ├── exams/                  # Exam grading engine
│   │   ├── execution/              # Remote/Pyodide runner, CodeSense, tracer dispatch, evaluator
│   │   ├── firebase/               # Firebase client SDK & Admin SDK cookie/token verification
│   │   ├── gamification/           # XP, streaks, daily challenge, badges service
│   │   ├── observability/          # Structured logger, metrics, route wrapper, tracing
│   │   ├── pdf/                    # PDF page extraction & OCR helpers
│   │   ├── queue/                  # Background job queue
│   │   ├── resilience/             # Circuit breaker & idempotency keys
│   │   ├── roadmap/                # Personalized learning roadmap generator
│   │   ├── security/               # Argon2id password hash, rate limiter, CSRF/origin guard
│   │   ├── supabase/               # Supabase client config & repository adapter
│   │   ├── ui/                     # Adaptive DPI helpers
│   │   ├── validation/             # Zod API payload schemas
│   │   ├── visualizer/             # C/C++/Java step tracer (clikeTracer), flowchart graph, memory model
│   │   └── webgl/                  # AI Lab 3D brain point cloud geometry
│   │
│   ├── types/database.ts           # Shared TypeScript interfaces for profiles, courses, lessons, etc.
│   ├── middleware.ts               # Auth session guard for protected student & admin routes
│   └── instrumentation.ts          # Server startup hooks
│
├── supabase/                       # Database schema, RLS policies, functions, and seed SQL
├── public/                         # Static images, badges, landing video, WebAssembly & Web Workers
├── scripts/                        # CLI scripts (verify-setup, grant-admin, supabase backup)
├── tests/                          # Vitest test suites (platform, admin, compiler-viz, readiness)
└── docs/                           # Developer guides (folder-guide, page-guide, setup-guide)
```

---

## Frontend vs Backend Separation Inside This Project

| Layer | Location | Purpose |
|---|---|---|
| **Frontend Pages & Page UI** | `src/app/<page>/` | Each URL route owns its `page.tsx`, `loading.tsx`, and page-specific client components |
| **Shared Frontend Components** | `src/components/shared/` | Header/sidebar (`AppShell`), editor (`CodeEditor`), terminal/visualizer/flowchart (`workspace/`), buttons/theme |
| **Global Styles** | `src/app/globals.css`, `tailwind.config.ts` | Site-wide color tokens, typography, and Tailwind theme |
| **Backend API Endpoints** | `src/app/api/<feature>/route.ts` | Server HTTP endpoints (`POST /api/execute`, `PATCH /api/profile`, `POST /api/auth/session`, `/api/admin/*`, etc.) |
| **Backend Services & Data** | `src/lib/*`, `src/data/*` | Auth checks (`src/lib/firebase/admin.ts`), DB operations (`src/lib/supabase/firestore-adapter.ts`), AI/gamification/execution |
| **Database SQL** | `supabase/migrations/`, `supabase/full_setup.sql` | PostgreSQL tables, RLS policies, and seed records |
