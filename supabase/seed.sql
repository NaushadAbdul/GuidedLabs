-- ============================================================================
-- Amrita Sai CodeQuest — Sample Curriculum & Achievements Seed Script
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
