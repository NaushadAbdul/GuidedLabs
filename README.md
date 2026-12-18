# Amrita Sai CodeQuest — AI-Powered Interactive Coding Learning Platform

An original, gamified, practice-first interactive coding academy built for students of **Amrita Sai College**.

> **Important Security & Affiliation Notice**: Initial student registration uses personal email verification (Gmail, Outlook, etc.) alongside unique roll numbers (`UNIQUE (college_code, roll_number)`). Personal-email verification confirms email ownership only and does **not** prove Amrita Sai College enrollment.

---

## Core Features Implemented

- **Authentication & Student Profiles (`/register`, `/login`, `/verify-email`, `/forgot-password`, `/reset-password`, `/profile`)**
  - Supabase Auth with personal email support, email verification enforcement before accessing protected routes, strong password policy + live strength meter, roll-number uniqueness checks, and profile editing.
  - Role system (`student`, `faculty` enum) prepared in PostgreSQL without exposing an admin portal or privilege escalation paths.
  - Strict Supabase Row Level Security (RLS) ensuring students can only view/edit their own private records and cannot directly modify XP, assessment scores, or certificates from the browser.
- **Diagnostic Skill Assessment & Personalized Roadmap (`/assessment`, `/assessment/results/[attemptId]`, `/paths`)**
  - 10-topic diagnostic covering Programming Fundamentals, Logical Reasoning, Variables & Data Types, Conditions & Loops, Functions, Problem Solving, Data Structures & Algorithms, Web Development, Database Fundamentals, and AI & Machine Learning.
  - Deterministic scoring (`src/lib/assessment/engine.ts`) with topic-wise breakdown, strengths, prerequisite gaps, answer explanations, retake capability, and personalized roadmap generation (`src/lib/roadmap/engine.ts`).
- **Course Catalog & Interactive Lessons (`/courses`, `/courses/[slug]`, `/courses/[slug]/lessons/[lessonSlug]`)**
  - Categorized catalog across Tracks A–F clearly separating **Interactive Ready** courses (with full modules, examples, starter code, hints, solution explanations, and automated tests) from **Upcoming Syllabi** (`coming_soon`).
- **Real In-Browser & Sandboxed Code Execution (`/playground` & Lesson Workspace)**
  - **Python 3**: Real CPython WebAssembly via Pyodide in an isolated Web Worker (`public/workers/pyodide-worker.js`) with hard timeout termination.
  - **JavaScript**: Isolated Web Worker (`public/workers/js-worker.js`) with console capture and assertions.
  - **HTML & CSS**: Isolated `<iframe sandbox="allow-scripts">` live preview.
  - **SQL**: Real local SQLite WebAssembly (`sql.js` in `public/workers/sql-worker.js`) pre-seeded with sample campus tables.
  - **C, C++, Java**: Server-side `/api/execute` adapter for self-hosted Piston/Judge0 (`CODE_EXECUTION_API_URL`). When unconfigured, clearly marked unavailable rather than simulating fake output.
- **AI Learning Mentor & Interactive AI Lab (`/ai-lab`, Lesson/Playground Mentor Drawer)**
  - Configurable server-side AI adapter (`src/lib/ai/mentor.ts`) supporting `@google/genai` (Gemini) or OpenAI-compatible endpoints, with per-user rate limiting (15 req / 10 min) and graceful deterministic fallback when no API key is configured.
  - Interactive offline-capable AI Lab featuring RAG Cosine Similarity Explorer, Prompt & Token Estimator, and Agent Tool-Call Allowlist Simulator.
- **Gamification, Project Studio & PDF Certificates (`/dashboard`, `/projects`, `/achievements`, `/certificates/verify/[code]`)**
  - Server-validated idempotent XP awards, level progression, learning streaks, daily coding missions, 8 achievement badges, opt-in privacy-preserving cohort leaderboard, 13 guided projects with milestone tracking + reflections, and downloadable `pdf-lib` certificates with verification links.

---

## Setup & Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Required for Authentication, Profiles, Assessments, and Progress:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only — never expose to client bundles)
- `NEXT_PUBLIC_APP_URL` (e.g., `http://localhost:3000`)

Optional Services:
- `GEMINI_API_KEY` (enables live AI Learning Mentor via Google Gemini; platform functions without it)
- `CODE_EXECUTION_API_URL` (enables C, C++, and Java execution via a self-hosted Piston/Judge0 runner)

### 3. Apply Supabase Database Migrations & Seed
In your Supabase SQL Editor (or via Supabase CLI `supabase db push`), execute in order:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_and_functions.sql`
3. `supabase/seed.sql`

In **Supabase Dashboard -> Authentication -> URL Configuration**, add:
- Redirect URL: `http://localhost:3000/auth/callback` (and your production domain `/auth/callback`)

### 4. Run Tests, Typecheck & App
```bash
npm test
npm run typecheck
npm run dev
```

---

## Service Usage Limits & Cost Transparency

| Component | Cost / Hosting Model | Usage Limits & Notes |
| :--- | :--- | :--- |
| **Next.js App** | Free / Open-Source | Self-hostable on Node.js, Docker, or free-tier Vercel |
| **Python (Pyodide), JS, HTML/CSS, SQL (SQLite WASM)** | ₹0 (100% client-side browser workers) | Zero server compute cost; Pyodide downloads runtime assets from jsDelivr CDN on first load |
| **Supabase Auth & PostgreSQL** | Free tier available | Free tier includes 500 MB DB & 50,000 MAUs; subject to Supabase project quotas |
| **Google Gemini API (`GEMINI_API_KEY`)** | Free tier / Pay-as-you-go | Optional; subject to Google AI Studio rate limits. App enforces 15 req/10 min per student and falls back gracefully if unset |
| **Piston / Judge0 (`CODE_EXECUTION_API_URL`)** | Self-hostable open-source | Optional; required only for C, C++, and Java compilation/execution |
