# Page Guide — Amrita Sai Guided Labs (`Codequest`)

Use this table to open the **exact folder and files** for any page without searching through unrelated code.

## 1. Website Pages & File Locations

| Page | URL Route | Route Entry (`page.tsx` / layout) | Page-Specific UI / Client Files | Backend API / Service Used |
|---|---|---|---|---|
| **Home (Landing)** | `/` | `src/app/page.tsx` | `src/app/IntroVideoGate.tsx`, `src/app/globals.css` | — |
| **Login** | `/login` | `src/app/login/page.tsx` | `src/components/shared/auth/AuthSplitShell.tsx`, `GoogleAuthButton.tsx` | `POST /api/auth/session` |
| **Register** | `/register` | `src/app/register/page.tsx` | `src/components/shared/auth/AuthSplitShell.tsx`, `GoogleAuthButton.tsx` | `POST /api/auth/register` |
| **Forgot Password** | `/forgot-password` | `src/app/forgot-password/page.tsx` | `src/components/shared/auth/AuthSplitShell.tsx` | Firebase Auth client |
| **Reset Password** | `/reset-password` | `src/app/reset-password/page.tsx` | `src/components/shared/auth/AuthSplitShell.tsx` | Firebase Auth client |
| **Verify Email** | `/verify-email` | `src/app/verify-email/page.tsx` | `src/components/shared/auth/AuthSplitShell.tsx` | Firebase Auth client |
| **Complete Profile** | `/complete-profile` | `src/app/complete-profile/page.tsx` | `src/components/shared/auth/AuthSplitShell.tsx` | `POST /api/auth/session`, `PATCH /api/profile` |
| **My Learning (Student Dashboard)** | `/paths` (and `/dashboard`) | `src/app/paths/page.tsx`, `src/app/paths/loading.tsx`, `src/app/dashboard/page.tsx` | `src/app/paths/DailyChallengeCard.tsx` | `src/lib/dashboard/loader.ts`, `POST /api/daily-challenge` |
| **Course Catalog** | `/courses` | `src/app/courses/page.tsx`, `src/app/courses/loading.tsx` | `src/app/courses/CourseCatalogClient.tsx`, `src/app/courses/CourseArtwork.tsx` | `src/lib/courses/repository.ts` |
| **Course Syllabus** | `/courses/[slug]` | `src/app/courses/[slug]/page.tsx` | `src/app/courses/CourseArtwork.tsx` | `src/lib/courses/repository.ts` |
| **Lesson Coding Workspace** | `/courses/[slug]/lessons/[lessonSlug]` | `src/app/courses/[slug]/lessons/[lessonSlug]/page.tsx` | `LessonWorkspace.tsx`, `LessonVisualDiagrams.tsx`, `QuickQuizWidget.tsx` | `POST /api/execute`, `POST /api/lessons/submit`, `GET/POST /api/lessons/meta`, `POST /api/saved-code` |
| **Course Exam** | `/courses/[slug]/exams/[examId]` | `src/app/courses/[slug]/exams/[examId]/page.tsx` | `CourseExamRunner.tsx`, `ExamLockdownShell.tsx` | `POST /api/exams/submit` |
| **Assignments** | `/assignments` | `src/app/assignments/page.tsx`, `src/app/assignments/loading.tsx` | `src/app/assignments/StudentAssignmentsClient.tsx` | `POST /api/assignments/submit` |
| **DSA Practice** | `/practice/dsa` (and `/practice`) | `src/app/practice/dsa/page.tsx`, `src/app/practice/page.tsx`, `src/app/practice/loading.tsx` | `src/app/practice/dsa/PracticeClient.tsx`, `src/app/practice/PracticeSheetView.tsx`, `src/app/practice/PracticeWorkspaceClient.tsx` | `POST /api/practice`, `POST /api/execute`, `src/data/practice-bank.ts`, `src/data/dsa-pdf-bank.ts` |
| **Practice Exercises** | `/practice/exercises` | `src/app/practice/exercises/page.tsx`, `src/app/practice/exercises/[problemId]/page.tsx` | `src/app/practice/exercises/PracticeExercisesClient.tsx`, `src/app/practice/PracticeWorkspaceClient.tsx` | `POST /api/practice`, `POST /api/execute`, `src/data/practice-exercises-bank.ts` |
| **Practice Problem IDE** | `/practice/[problemId]` | `src/app/practice/[problemId]/page.tsx` | `src/app/practice/PracticeWorkspaceClient.tsx` | `POST /api/practice`, `POST /api/execute` |
| **Coding Playground** | `/playground` | `src/app/playground/page.tsx` | `src/app/playground/PlaygroundClient.tsx` | `POST /api/execute`, `POST /api/compiler-visualize` |
| **Lab Setup** | `/lab-setup` | `src/app/lab-setup/page.tsx`, `src/app/lab-setup/loading.tsx` | `src/app/lab-setup/LabSetupClient.tsx` | Static desktop setup modules (C, Python, Java) |
| **Projects Studio** | `/projects`, `/projects/[slug]` | `src/app/projects/page.tsx`, `src/app/projects/[slug]/page.tsx` | `src/app/projects/ProjectsCatalogClient.tsx`, `src/app/projects/[slug]/ProjectWorkspaceClient.tsx` | `POST /api/projects`, `POST /api/execute`, `src/data/projects.ts` |
| **Achievements** | `/achievements` | `src/app/achievements/page.tsx`, `src/app/achievements/loading.tsx` | `src/app/achievements/BadgeImage.tsx` | `src/data/achievements.ts`, `src/lib/gamification/service.ts` |
| **AI Lab** | `/ai-lab` | `src/app/ai-lab/page.tsx` | `src/app/ai-lab/AiLabClient.tsx` | `POST /api/ai/mentor` |
| **Skill Assessment** | `/assessment`, `/assessment/results/[attemptId]` | `src/app/assessment/page.tsx`, `src/app/assessment/results/[attemptId]/page.tsx` | `src/app/assessment/AssessmentRunner.tsx` | `POST /api/assessment/submit` |
| **Code & DSA Visualizer** | `/visualizer` | `src/app/visualizer/page.tsx` | `src/app/visualizer/CodeVisualizerClient.tsx`, `src/app/visualizer/DsaVisualizerPanel.tsx` | `src/lib/visualizer/*` |
| **My Profile (Overview)** | `/profile` | `src/app/profile/page.tsx`, `src/app/profile/loading.tsx` | `src/app/profile/ProfileOverviewClient.tsx` | `src/lib/firebase/admin.ts` (`profiles` doc) |
| **Edit Profile** | `/profile/edit` | `src/app/profile/edit/page.tsx`, `src/app/profile/edit/loading.tsx` | `src/app/profile/edit/ProfileEditorClient.tsx` | `PATCH /api/profile` |
| **Certificate Verify** | `/certificates/verify/[code]` | `src/app/certificates/verify/[code]/page.tsx` | Built into route page | `GET /api/certificates/[code]/pdf` |
| **Admin / Teacher Overview** | `/admin` | `src/app/admin/page.tsx`, `src/app/admin/layout.tsx`, `src/app/admin/loading.tsx` | `src/app/admin/AdminShell.tsx`, `src/app/admin/OverviewClient.tsx` | `GET /api/admin/overview`, `src/lib/admin/*` |
| **Admin Analytics** | `/admin/analytics` | `src/app/admin/analytics/page.tsx` | `src/app/admin/analytics/AdminCharts.tsx`, `IndividualStudentBoard.tsx` | `GET /api/admin/analytics` |
| **Admin AI Course Control** | `/admin/ai-control` | `src/app/admin/ai-control/page.tsx` | `src/app/admin/ai-control/PdfCourseGeneratorPanel.tsx`, `GeneratedCoursePreview.tsx` | `/api/admin/ai-control`, `/api/admin/ai-course-generator/*` |
| **Admin Management Tabs** | `/admin/{courses,lessons,assignments,announcements,gamification,users,settings,system-health}` | `src/app/admin/<tab>/page.tsx` | Uses `AdminShell.tsx` & `src/components/shared/ui/` | `src/app/api/admin/<tab>/route.ts` |

---

## 2. Quick Cheat Sheet: Where to Open for Common Changes

| What You Want to Change | Open This Exact File / Folder |
|---|---|
| **Home Page hero, text, buttons, or design** | `src/app/page.tsx` and `src/app/IntroVideoGate.tsx` |
| **Website-wide colors, dark/light tokens, fonts** | `src/app/globals.css` and `tailwind.config.ts` |
| **Shared sidebar menu links & icons** | `src/lib/constants/academy.ts` (`MAIN_NAV_ITEMS`) and `src/components/shared/layout/AppShell.tsx` |
| **Shared header / page wrapper / glass background** | `src/components/shared/layout/AcademyPageFrame.tsx`, `AppShell.tsx`, `SkyGlassBackdrop.tsx` |
| **Login / Register UI** | `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/components/shared/auth/AuthSplitShell.tsx` |
| **Student Profile View (read-only card)** | `src/app/profile/ProfileOverviewClient.tsx` and `src/app/profile/page.tsx` |
| **Student Profile Edit Form** | `src/app/profile/edit/ProfileEditorClient.tsx` and `src/app/api/profile/route.ts` |
| **My Learning Dashboard & Asist Code of the Day** | `src/app/paths/page.tsx` and `src/app/paths/DailyChallengeCard.tsx` |
| **Lab Setup (C / Python / Java desktop guide)** | `src/app/lab-setup/LabSetupClient.tsx` |
| **Coding Playground** | `src/app/playground/PlaygroundClient.tsx` |
| **Shared Code Editor, Terminal, Flowchart & Step Visualizer** | `src/components/shared/coding/CodeEditor.tsx` and `src/components/shared/workspace/` (`InteractiveTerminal.tsx`, `FlowchartVisualizerPane.tsx`, `TerminalVisualizerPanel.tsx`) |
| **C / C++ / Java step-by-step tracing engine** | `src/lib/visualizer/clikeTracer.ts` and `src/lib/execution/tracer.ts` |
| **6-Stage Compiler Flip Visualization** | `src/components/shared/compiler-viz/` and `src/lib/compiler-viz/` |
| **Teacher / Admin Sidebar & Overview** | `src/app/admin/AdminShell.tsx` and `src/app/admin/OverviewClient.tsx` |
| **Protected URLs / Auth Redirects** | `src/middleware.ts` |
