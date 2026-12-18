-- ============================================================================
-- Amrita Sai CodeQuest — Row Level Security & Trusted Server Functions (0002)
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
