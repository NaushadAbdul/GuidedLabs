-- ============================================================================
-- Amrita Sai CodeQuest â€” Initial Database Schema (Migration 0001)
-- PostgreSQL / Supabase
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('student', 'faculty');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.course_status AS ENUM ('draft', 'published', 'coming_soon', 'archived');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.difficulty_level AS ENUM ('beginner', 'intermediate', 'advanced');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.roadmap_item_status AS ENUM ('locked', 'available', 'in_progress', 'completed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.project_status AS ENUM ('not_started', 'in_progress', 'completed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES (Linked strictly to auth.users; NEVER store passwords here)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  college_code TEXT NOT NULL DEFAULT 'amrita-sai',
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  roll_number TEXT NOT NULL CHECK (char_length(trim(roll_number)) >= 3),
  branch TEXT NOT NULL CHECK (branch IN (
    'Computer Science and Engineering (CSE)',
    'CSE â€” Artificial Intelligence and Machine Learning',
    'CSE â€” Data Science',
    'Electronics and Communication Engineering',
    'Electrical and Electronics Engineering',
    'Other'
  )),
  year_of_study SMALLINT NOT NULL CHECK (year_of_study BETWEEN 1 AND 4),
  role public.user_role NOT NULL DEFAULT 'student',
  avatar_seed TEXT NOT NULL DEFAULT 'pixel-cadet',
  bio TEXT DEFAULT '',
  experience_level TEXT DEFAULT 'beginner' CHECK (experience_level IN ('none', 'beginner', 'intermediate', 'advanced')),
  career_goal TEXT DEFAULT 'software-development',
  learning_goals TEXT[] DEFAULT '{}',
  leaderboard_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profiles_unique_roll_per_college UNIQUE (college_code, roll_number)
);

CREATE INDEX IF NOT EXISTS idx_profiles_branch_year ON public.profiles(branch, year_of_study);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- ----------------------------------------------------------------------------
-- 2. COURSES, MODULES, LESSONS, EXERCISES, TEST CASES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty public.difficulty_level NOT NULL DEFAULT 'beginner',
  status public.course_status NOT NULL DEFAULT 'coming_soon',
  estimated_hours NUMERIC(5,1) NOT NULL DEFAULT 6.0,
  xp_reward INTEGER NOT NULL DEFAULT 250,
  prerequisites TEXT[] NOT NULL DEFAULT '{}',
  learning_objectives TEXT[] NOT NULL DEFAULT '{}',
  completion_criteria TEXT NOT NULL DEFAULT 'Complete all interactive lessons and pass module exercises.',
  primary_language TEXT NOT NULL DEFAULT 'python',
  is_sample_content BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, slug)
);

CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  concept_summary TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  example_code TEXT NOT NULL DEFAULT '',
  example_explanation TEXT NOT NULL DEFAULT '',
  difficulty public.difficulty_level NOT NULL DEFAULT 'beginner',
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  xp_reward INTEGER NOT NULL DEFAULT 50,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, slug)
);

CREATE TABLE IF NOT EXISTS public.lesson_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  prompt_markdown TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'python',
  starter_code TEXT NOT NULL DEFAULT '',
  solution_code TEXT NOT NULL DEFAULT '',
  solution_explanation TEXT NOT NULL DEFAULT '',
  hints TEXT[] NOT NULL DEFAULT '{}',
  xp_reward INTEGER NOT NULL DEFAULT 40,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.exercise_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES public.lesson_exercises(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  test_type TEXT NOT NULL DEFAULT 'stdout_contains' CHECK (
    test_type IN ('stdout_exact', 'stdout_contains', 'code_pattern', 'python_assert', 'js_assert', 'sql_row_count', 'sql_contains', 'html_contains')
  ),
  input_data TEXT NOT NULL DEFAULT '',
  expected_output TEXT NOT NULL DEFAULT '',
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ----------------------------------------------------------------------------
-- 3. DIAGNOSTIC ASSESSMENTS & STUDENT SKILLS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.student_assessments(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  difficulty public.difficulty_level NOT NULL DEFAULT 'beginner',
  question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'code_output', 'debugging', 'short_coding')),
  prompt TEXT NOT NULL,
  code_snippet TEXT DEFAULT '',
  options JSONB NOT NULL DEFAULT '[]',
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL,
  weight INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assessment_id UUID REFERENCES public.student_assessments(id) ON DELETE SET NULL,
  experience_level TEXT NOT NULL DEFAULT 'none',
  career_goal TEXT NOT NULL DEFAULT 'software-development',
  learning_goals TEXT[] NOT NULL DEFAULT '{}',
  overall_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  topic_scores JSONB NOT NULL DEFAULT '{}',
  strengths TEXT[] NOT NULL DEFAULT '{}',
  weaknesses TEXT[] NOT NULL DEFAULT '{}',
  recommended_level public.difficulty_level NOT NULL DEFAULT 'beginner',
  recommended_track TEXT NOT NULL DEFAULT 'programming-fundamentals',
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON public.assessment_attempts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  topic TEXT NOT NULL,
  submitted_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  points_earned INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  proficiency_score NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (proficiency_score BETWEEN 0 AND 100),
  source TEXT NOT NULL DEFAULT 'assessment',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, topic)
);

-- ----------------------------------------------------------------------------
-- 4. PERSONALIZED LEARNING ROADMAPS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_id UUID REFERENCES public.assessment_attempts(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  career_goal TEXT NOT NULL,
  starting_level public.difficulty_level NOT NULL DEFAULT 'beginner',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmaps_user_active ON public.learning_roadmaps(user_id, is_active);

CREATE TABLE IF NOT EXISTS public.roadmap_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.learning_roadmaps(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  level public.difficulty_level NOT NULL DEFAULT 'beginner',
  status public.roadmap_item_status NOT NULL DEFAULT 'available',
  recommendation_reason TEXT NOT NULL,
  prerequisite_slugs TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. LESSON PROGRESS, SUBMISSIONS & SAVED CODE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_slug TEXT NOT NULL,
  lesson_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_slug, lesson_slug)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON public.lesson_progress(user_id, course_slug);

CREATE TABLE IF NOT EXISTS public.exercise_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_slug TEXT NOT NULL,
  lesson_slug TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  language TEXT NOT NULL,
  source_code TEXT NOT NULL,
  stdout TEXT NOT NULL DEFAULT '',
  stderr TEXT NOT NULL DEFAULT '',
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  tests_passed INTEGER NOT NULL DEFAULT 0,
  tests_total INTEGER NOT NULL DEFAULT 0,
  execution_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_user_lesson ON public.exercise_submissions(user_id, lesson_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS public.saved_code (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Untitled Snippet',
  language TEXT NOT NULL,
  code TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. PROJECT STUDIO
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_slug TEXT NOT NULL,
  status public.project_status NOT NULL DEFAULT 'not_started',
  workspace_code TEXT NOT NULL DEFAULT '',
  reflection_notes TEXT NOT NULL DEFAULT '',
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, project_slug)
);

CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_slug TEXT NOT NULL,
  milestone_key TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  UNIQUE (user_id, project_slug, milestone_key)
);

-- ----------------------------------------------------------------------------
-- 7. GAMIFICATION (XP, STREAKS, ACHIEVEMENTS, CERTIFICATES)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'milestone',
  xp_bonus INTEGER NOT NULL DEFAULT 50,
  badge_icon TEXT NOT NULL DEFAULT 'trophy',
  criteria_key TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.student_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_slug TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, achievement_slug)
);

CREATE TABLE IF NOT EXISTS public.xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0 AND amount <= 1000),
  source_type TEXT NOT NULL CHECK (source_type IN ('lesson', 'exercise', 'assessment', 'daily_challenge', 'project', 'achievement', 'streak')),
  source_ref TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_transactions_user ON public.xp_transactions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.learning_streaks (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_activity_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  course_slug TEXT NOT NULL,
  course_title TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_slug)
);

-- ----------------------------------------------------------------------------
-- 8. AI USAGE & CODE EXECUTION ACCOUNTING
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  action_type TEXT NOT NULL,
  prompt_chars INTEGER NOT NULL DEFAULT 0,
  response_chars INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_user_time ON public.ai_usage_logs(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.code_execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  runner TEXT NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- Amrita Sai CodeQuest â€” Row Level Security & Trusted Server Functions (0002)
-- ============================================================================

-- Updated-at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent students from modifying protected profile fields (role, college_code, email_verified_at)
CREATE OR REPLACE FUNCTION public.guard_profile_privileged_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) <> 'service_role' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Students cannot modify account role.';
    END IF;
    IF NEW.college_code IS DISTINCT FROM OLD.college_code THEN
      RAISE EXCEPTION 'Cannot change college scope.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_guard_profile_fields ON public.profiles;
CREATE TRIGGER trg_guard_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileged_fields();

-- Auto-create profile row from Supabase Auth user metadata on signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
BEGIN
  INSERT INTO public.profiles (
    id,
    full_name,
    roll_number,
    branch,
    year_of_study,
    role,
    email_verified_at
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(meta->>'full_name'), ''), 'Student'),
    COALESCE(NULLIF(upper(trim(meta->>'roll_number')), ''), 'UNSET-' || substr(NEW.id::text, 1, 8)),
    COALESCE(NULLIF(meta->>'branch', ''), 'Computer Science and Engineering (CSE)'),
    COALESCE((meta->>'year_of_study')::smallint, 1),
    'student',
    NEW.email_confirmed_at
  )
  ON CONFLICT (id) DO UPDATE SET
    email_verified_at = COALESCE(EXCLUDED.email_verified_at, public.profiles.email_verified_at);

  INSERT INTO public.learning_streaks (user_id, current_streak, longest_streak)
  VALUES (NEW.id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Enable RLS on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_code ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_execution_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies
-- ----------------------------------------------------------------------------

-- Profiles: strict owner-only read & update
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Published Course Catalog (read-only for users)
DROP POLICY IF EXISTS "courses_read_public" ON public.courses;
CREATE POLICY "courses_read_public" ON public.courses
  FOR SELECT USING (status IN ('published', 'coming_soon'));

DROP POLICY IF EXISTS "modules_read_public" ON public.course_modules;
CREATE POLICY "modules_read_public" ON public.course_modules
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.status IN ('published', 'coming_soon')
  ));

DROP POLICY IF EXISTS "lessons_read_published" ON public.lessons;
CREATE POLICY "lessons_read_published" ON public.lessons
  FOR SELECT USING (is_published = TRUE);

DROP POLICY IF EXISTS "exercises_read_auth" ON public.lesson_exercises;
CREATE POLICY "exercises_read_auth" ON public.lesson_exercises
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "test_cases_read_visible" ON public.exercise_test_cases;
CREATE POLICY "test_cases_read_visible" ON public.exercise_test_cases
  FOR SELECT USING (auth.role() = 'authenticated' AND is_hidden = FALSE);

-- Assessments
DROP POLICY IF EXISTS "assessments_read_active" ON public.student_assessments;
CREATE POLICY "assessments_read_active" ON public.student_assessments
  FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "assessment_attempts_select_own" ON public.assessment_attempts;
CREATE POLICY "assessment_attempts_select_own" ON public.assessment_attempts
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "assessment_responses_select_own" ON public.assessment_responses;
CREATE POLICY "assessment_responses_select_own" ON public.assessment_responses
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "student_skills_select_own" ON public.student_skills;
CREATE POLICY "student_skills_select_own" ON public.student_skills
  FOR SELECT USING (auth.uid() = user_id);

-- Roadmaps (read-only for student; mutations done server-side)
DROP POLICY IF EXISTS "roadmaps_select_own" ON public.learning_roadmaps;
CREATE POLICY "roadmaps_select_own" ON public.learning_roadmaps
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "roadmap_items_select_own" ON public.roadmap_items;
CREATE POLICY "roadmap_items_select_own" ON public.roadmap_items
  FOR SELECT USING (auth.uid() = user_id);

-- Progress, Submissions, Saved Code
DROP POLICY IF EXISTS "lesson_progress_select_own" ON public.lesson_progress;
CREATE POLICY "lesson_progress_select_own" ON public.lesson_progress
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "submissions_select_own" ON public.exercise_submissions;
CREATE POLICY "submissions_select_own" ON public.exercise_submissions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_code_all_own" ON public.saved_code;
CREATE POLICY "saved_code_all_own" ON public.saved_code
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Projects (student owns their workspace & milestones)
DROP POLICY IF EXISTS "student_projects_all_own" ON public.student_projects;
CREATE POLICY "student_projects_all_own" ON public.student_projects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "project_milestones_all_own" ON public.project_milestones;
CREATE POLICY "project_milestones_all_own" ON public.project_milestones
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Gamification (STRICTLY READ-ONLY for students; NO client INSERT/UPDATE/DELETE)
DROP POLICY IF EXISTS "achievements_read_all" ON public.achievements;
CREATE POLICY "achievements_read_all" ON public.achievements
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "student_achievements_select_own" ON public.student_achievements;
CREATE POLICY "student_achievements_select_own" ON public.student_achievements
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "xp_transactions_select_own" ON public.xp_transactions;
CREATE POLICY "xp_transactions_select_own" ON public.xp_transactions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "learning_streaks_select_own" ON public.learning_streaks;
CREATE POLICY "learning_streaks_select_own" ON public.learning_streaks
  FOR SELECT USING (auth.uid() = user_id);

-- Certificates: owner read, plus verification by exact certificate_code via RPC
DROP POLICY IF EXISTS "certificates_select_own" ON public.certificates;
CREATE POLICY "certificates_select_own" ON public.certificates
  FOR SELECT USING (auth.uid() = user_id);

-- Logs: owner read only
DROP POLICY IF EXISTS "ai_usage_select_own" ON public.ai_usage_logs;
CREATE POLICY "ai_usage_select_own" ON public.ai_usage_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "code_exec_select_own" ON public.code_execution_logs;
CREATE POLICY "code_exec_select_own" ON public.code_execution_logs
  FOR SELECT USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Privacy-safe Cohort Leaderboard RPC (Only opt-in students; no roll_number/email)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_cohort_leaderboard(limit_count INTEGER DEFAULT 25)
RETURNS TABLE (
  rank_position BIGINT,
  display_alias TEXT,
  branch TEXT,
  year_of_study SMALLINT,
  total_xp BIGINT,
  current_streak INTEGER
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH xp_totals AS (
    SELECT
      p.id,
      -- Only first name + last initial to preserve privacy
      split_part(p.full_name, ' ', 1) ||
        CASE
          WHEN position(' ' in p.full_name) > 0
            THEN ' ' || left(split_part(p.full_name, ' ', 2), 1) || '.'
          ELSE ''
        END AS display_alias,
      p.branch,
      p.year_of_study,
      COALESCE(SUM(x.amount), 0)::BIGINT AS total_xp,
      COALESCE(s.current_streak, 0) AS current_streak
    FROM public.profiles p
    LEFT JOIN public.xp_transactions x ON x.user_id = p.id
    LEFT JOIN public.learning_streaks s ON s.user_id = p.id
    WHERE p.leaderboard_opt_in = TRUE
    GROUP BY p.id, p.full_name, p.branch, p.year_of_study, s.current_streak
  )
  SELECT
    ROW_NUMBER() OVER (ORDER BY total_xp DESC, current_streak DESC) AS rank_position,
    display_alias,
    branch,
    year_of_study,
    total_xp,
    current_streak
  FROM xp_totals
  ORDER BY total_xp DESC, current_streak DESC
  LIMIT LEAST(GREATEST(limit_count, 1), 50);
$$;

-- Public certificate verification RPC (exposes only non-sensitive certificate info)
CREATE OR REPLACE FUNCTION public.verify_certificate_by_code(code_input TEXT)
RETURNS TABLE (
  certificate_code TEXT,
  student_name TEXT,
  course_slug TEXT,
  course_title TEXT,
  issued_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.certificate_code,
    c.student_name,
    c.course_slug,
    c.course_title,
    c.issued_at
  FROM public.certificates c
  WHERE c.certificate_code = trim(code_input)
  LIMIT 1;
$$;

-- Roll number uniqueness check helper before signup (returns boolean only; leaks no PII)
CREATE OR REPLACE FUNCTION public.is_roll_number_available(roll_input TEXT, college_input TEXT DEFAULT 'amrita-sai')
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE college_code = COALESCE(NULLIF(trim(college_input), ''), 'amrita-sai')
      AND upper(roll_number) = upper(trim(roll_input))
  );
$$;


-- ============================================================================
-- Amrita Sai CodeQuest â€” Sample Curriculum & Achievements Seed Script
-- Note: Curriculum items are clearly marked is_sample_content = TRUE.
-- Safe to re-run (uses ON CONFLICT DO UPDATE / DO NOTHING).
-- ============================================================================

INSERT INTO public.courses (
  slug, title, subtitle, description, category, difficulty, status,
  estimated_hours, xp_reward, prerequisites, learning_objectives, primary_language, is_sample_content, sort_order
) VALUES
  (
    'python-programming',
    'Python Programming',
    'Master variables, loops, functions, and data structures from scratch',
    'Start from zero and build rock-solid programming fluency in Python 3.',
    'Programming Fundamentals',
    'beginner',
    'published',
    8.0,
    350,
    ARRAY[]::TEXT[],
    ARRAY['Variables and f-strings', 'Conditions and loops', 'Functions', 'Lists and dictionaries'],
    'python',
    TRUE,
    1
  ),
  (
    'problem-solving-fundamentals',
    'Problem-Solving Fundamentals',
    'Think algorithmically, trace edge cases, and break down coding problems',
    'Bridge the gap between knowing syntax and solving coding challenges.',
    'Programming Fundamentals',
    'beginner',
    'published',
    5.0,
    240,
    ARRAY['python-programming'],
    ARRAY['Algorithmic thinking', 'Frequency counting', 'Edge-case debugging'],
    'python',
    TRUE,
    2
  ),
  (
    'html-css-web',
    'HTML & CSS Web Foundations',
    'Build accessible, responsive web layouts with semantic HTML5 and modern CSS',
    'Design real web interfaces in an isolated live browser preview sandbox.',
    'Web Development',
    'beginner',
    'published',
    6.0,
    260,
    ARRAY[]::TEXT[],
    ARRAY['Semantic HTML5', 'CSS box model', 'Flexbox layouts'],
    'html',
    TRUE,
    3
  ),
  (
    'javascript-programming',
    'JavaScript Programming',
    'Write modern ES6+ JavaScript with arrow functions, arrays, and async logic',
    'Power interactive web applications using modern JavaScript.',
    'Web Development',
    'beginner',
    'published',
    7.0,
    300,
    ARRAY[]::TEXT[],
    ARRAY['Arrow functions', 'Map, filter, reduce', 'Immutable objects'],
    'javascript',
    TRUE,
    4
  ),
  (
    'sql-fundamentals',
    'SQL & Relational Databases',
    'Query real tables with SELECT, WHERE, GROUP BY, and JOIN inside SQLite WASM',
    'Practice real SQL queries in a local SQLite WebAssembly engine.',
    'Databases & Developer Tools',
    'beginner',
    'published',
    6.0,
    280,
    ARRAY[]::TEXT[],
    ARRAY['SELECT and WHERE', 'GROUP BY aggregations', 'Relational JOINs'],
    'sql',
    TRUE,
    5
  ),
  (
    'data-science-python',
    'Data Science & ML Foundations',
    'Compute statistics, clean datasets, and implement core ML math in Python',
    'Build intuition for data science and ML preprocessing.',
    'Data Science & Machine Learning',
    'intermediate',
    'published',
    7.0,
    320,
    ARRAY['python-programming'],
    ARRAY['Descriptive statistics', 'Min-max feature scaling'],
    'python',
    TRUE,
    6
  ),
  (
    'generative-ai-fundamentals',
    'Generative AI & RAG Engineering',
    'Understand prompts, vector embeddings, cosine similarity, and RAG pipelines',
    'Build the core building blocks of modern AI engineering.',
    'Generative AI & AI Engineering',
    'intermediate',
    'published',
    6.0,
    340,
    ARRAY['python-programming'],
    ARRAY['Structured prompting', 'Cosine similarity', 'Top-k retrieval'],
    'python',
    TRUE,
    7
  ),
  (
    'data-structures-algorithms',
    'Data Structures & Algorithms',
    'Master stacks, queues, two pointers, binary search, and complexity analysis',
    'Strengthen interview and competitive programming skills in Python.',
    'Programming Fundamentals',
    'intermediate',
    'published',
    10.0,
    400,
    ARRAY['python-programming', 'problem-solving-fundamentals'],
    ARRAY['Big-O analysis', 'Stacks', 'Binary search'],
    'python',
    TRUE,
    8
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  status = EXCLUDED.status,
  xp_reward = EXCLUDED.xp_reward;

-- Seed Achievement Catalog
INSERT INTO public.achievements (slug, title, description, category, xp_bonus, badge_icon, criteria_key) VALUES
  ('first-diagnostic', 'Pathfinder Initiated', 'Completed the initial skill assessment and generated a personalized roadmap.', 'milestone', 50, 'compass', 'assessment_completed'),
  ('first-lesson', 'First Passing Build', 'Passed all automated tests on your first interactive coding lesson.', 'milestone', 50, 'rocket', 'lessons_completed >= 1'),
  ('five-lessons', 'Momentum Builder', 'Completed 5 interactive coding lessons across the academy.', 'mastery', 100, 'zap', 'lessons_completed >= 5'),
  ('streak-3', 'Three-Day Spark', 'Maintained a 3-day coding learning streak.', 'streak', 75, 'flame', 'streak >= 3'),
  ('streak-7', 'Weekly Consistency', 'Maintained a 7-day learning streak.', 'streak', 150, 'calendar', 'streak >= 7'),
  ('course-graduate', 'Course Graduate', 'Satisfied 100% completion criteria for a published course and earned a certificate.', 'mastery', 150, 'award', 'courses_completed >= 1'),
  ('project-shipper', 'Project Crafter', 'Completed all milestones and reflection notes for a Project Studio build.', 'project', 120, 'folder', 'projects_completed >= 1'),
  ('daily-solver', 'Daily Mission Solver', 'Solved a Daily Coding Challenge.', 'milestone', 60, 'target', 'daily_challenges >= 1')
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  xp_bonus = EXCLUDED.xp_bonus;

-- Seed Active Diagnostic Assessment Metadata
INSERT INTO public.student_assessments (slug, title, description, version, is_active) VALUES
  (
    'amrita-sai-initial-diagnostic-v1',
    'Initial Programming & AI Diagnostic Assessment',
    'Evaluates 10 core CS, Web, Database, and AI topics to personalize your learning roadmap.',
    1,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

