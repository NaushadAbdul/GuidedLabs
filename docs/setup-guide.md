# Setup Guide — Amrita Sai Guided Labs (`Codequest`)

## 1. Tech Stack Overview
- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS 3.4 + CSS theme tokens in `src/app/globals.css`
- **Authentication:** Firebase Authentication (`firebase` client + `firebase-admin` server cookie verification)
- **Database:** Supabase (PostgreSQL via `@supabase/supabase-js` and `src/lib/supabase/firestore-adapter.ts`)
- **Code Execution:** Pyodide WebAssembly Worker (`public/workers/pyodide-worker.js`) for Python, Web Worker (`public/workers/js-worker.js`) for JavaScript, `sql.js` for SQL, and Remote Compiler API (`ONLINECOMPILER_API_KEY`) for C / C++ / Java
- **AI Features:** Google Gemini API (`GEMINI_API_KEY` via `@google/genai`)

---

## 2. Local Environment Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your credentials:
   - `NEXT_PUBLIC_FIREBASE_*` & `FIREBASE_SERVICE_ACCOUNT_*` (or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ONLINECOMPILER_API_KEY` (for C, C++, Java remote compilation)
   - `GEMINI_API_KEY` (optional, for AI Mentor & PDF-to-Course Generator)

3. **Initialize Supabase Database:**
   Run the SQL files in `supabase/` inside your Supabase SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_functions.sql`
   - `supabase/seed.sql` (or `supabase/full_setup.sql` for clean fresh setup)

4. **Verify configuration:**
   ```bash
   npm run verify:setup
   ```

---

## 3. Useful Commands

| Command | Description |
|---|---|
| `npm run dev` | Start local Next.js development server (`http://localhost:3000`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm test` | Run all Vitest test suites (`tests/*.test.ts`) |
| `npm run build` | Create production Next.js build |
| `npm start` | Start the production Next.js server locally |

---

## 4. Deployment (Vercel)
Push your changes to the `guidedlabs` GitHub repository (`main` branch), or trigger **Deploy to Production** from your Vercel project dashboard with all `.env.local` environment variables configured in Vercel Project Settings.
