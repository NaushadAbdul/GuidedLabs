export type UserRole = 'student' | 'faculty' | 'admin';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type CourseStatus = 'published' | 'coming_soon' | 'draft' | 'archived';

export type RoadmapItemStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export type ProjectStatus = 'not_started' | 'in_progress' | 'completed';

export type SupportedLanguage =
  | 'python'
  | 'javascript'
  | 'html'
  | 'css'
  | 'sql'
  | 'c'
  | 'cpp'
  | 'java';

export interface StudentProfile {
  id: string;
  college_code: string;
  full_name: string;
  roll_number: string;
  branch: string;
  year_of_study: 1 | 2 | 3 | 4;
  role: UserRole;
  avatar_seed: string;
  bio: string;
  experience_level: 'none' | 'beginner' | 'intermediate' | 'advanced';
  career_goal: string;
  learning_goals: string[];
  leaderboard_opt_in: boolean;
  onboarding_completed: boolean;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExerciseTestCase {
  id: string;
  label: string;
  test_type:
    | 'stdout_exact'
    | 'stdout_contains'
    | 'code_pattern'
    | 'python_assert'
    | 'js_assert'
    | 'sql_row_count'
    | 'sql_contains'
    | 'html_contains';
  input_data: string;
  expected_output: string;
  is_hidden?: boolean;
}

export interface LessonExercise {
  id: string;
  title: string;
  prompt_markdown: string;
  language: SupportedLanguage;
  starter_code: string;
  solution_code: string;
  solution_explanation: string;
  hints: string[];
  xp_reward: number;
  test_cases: ExerciseTestCase[];
}

export interface VisualTraceRow {
  step: string;
  variables: Record<string, string | number | boolean>;
  note: string;
}

export interface VariableBoxTransition {
  name: string;
  type: string;
  before: string;
  after: string;
  explanation?: string;
}

export interface CodeLineWalkthrough {
  line: string;
  explanation: string;
}

export interface LessonMistake {
  wrong: string;
  why: string;
  fix: string;
}

export interface LessonQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StructuredDiagramSpec {
  kind: 'ipo' | 'oop' | 'memory';
  title: string;
  caption?: string;
  input?: string[];
  process?: string[];
  output?: string[];
  className?: string;
  attributes?: string[];
  methods?: string[];
  children?: { label: string; kind: 'object' | 'subclass'; details: string[] }[];
  cells?: { address: string; label: string; value: string; highlight?: boolean }[];
}

export interface LessonPedagogy {
  source_reference?: string;
  what_you_will_learn: string[];
  simple_explanation: string;
  real_life_example: {
    scenario: string;
    story: string;
    code_connection: string;
  };
  visual_diagram?: StructuredDiagramSpec;
  code_walkthrough: CodeLineWalkthrough[];
  variable_boxes?: VariableBoxTransition[];
  trace_table?: VisualTraceRow[];
  expected_output: string;
  suggested_modifications: string[];
  common_mistakes: LessonMistake[];
  quick_quiz: LessonQuizQuestion[];
  practice_questions?: string[];
  real_world_applications?: string[];
  challenge_problem: {
    title: string;
    prompt: string;
    starter_code: string;
    expected_hint: string;
  };
  summary_points: string[];
}

export interface LessonDefinition {
  slug: string;
  module_slug: string;
  title: string;
  concept_summary: string;
  content_markdown: string;
  example_code: string;
  example_explanation: string;
  difficulty: DifficultyLevel;
  estimated_minutes: number;
  xp_reward: number;
  sort_order: number;
  source_pages?: number[];
  level_tier?: 'basic' | 'intermediate' | 'advanced';
  exercise: LessonExercise;
  pedagogy?: LessonPedagogy;
}

export interface CourseModuleDefinition {
  slug: string;
  title: string;
  description: string;
  sort_order: number;
  difficulty?: DifficultyLevel;
  level_tier?: 'basic' | 'intermediate' | 'advanced';
  estimated_hours?: number;
}

export interface CourseTheoryTopic {
  title: string;
  summary: string;
  key_points: string[];
  code_snippet?: string;
  snippet_language?: SupportedLanguage;
}

export interface CourseDefinition {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category:
    | 'Programming Fundamentals'
    | 'Web Development'
    | 'Databases & Developer Tools'
    | 'Data Science & Machine Learning'
    | 'Generative AI & AI Engineering'
    | 'Advanced & Career Tracks';
  difficulty: DifficultyLevel;
  status: CourseStatus;
  estimated_hours: number;
  xp_reward: number;
  prerequisites: string[];
  learning_objectives: string[];
  completion_criteria: string;
  primary_language: SupportedLanguage;
  theory_topics?: CourseTheoryTopic[];
  included_projects?: string[];
  modules: CourseModuleDefinition[];
  lessons: LessonDefinition[];
}

export type AssessmentTopic =
  | 'Programming Fundamentals'
  | 'Logical Reasoning'
  | 'Variables & Data Types'
  | 'Conditions & Loops'
  | 'Functions'
  | 'Problem Solving'
  | 'Data Structures & Algorithms'
  | 'Web Development'
  | 'Database Fundamentals'
  | 'AI & Machine Learning';

export type AssessmentQuestionType = 'mcq' | 'code_output' | 'debugging' | 'short_coding';

export interface AssessmentQuestion {
  id: string;
  topic: AssessmentTopic;
  difficulty: DifficultyLevel;
  question_type: AssessmentQuestionType;
  prompt: string;
  code_snippet?: string;
  options?: { id: string; label: string }[];
  correct_answer: string;
  acceptable_patterns?: string[];
  explanation: string;
  weight: number;
}

export interface AssessmentTopicScore {
  topic: AssessmentTopic;
  earned: number;
  possible: number;
  percentage: number;
  level: DifficultyLevel;
}

export interface AssessmentResultSummary {
  attempt_id?: string;
  overall_score: number;
  topic_scores: AssessmentTopicScore[];
  strengths: AssessmentTopic[];
  weaknesses: AssessmentTopic[];
  recommended_level: DifficultyLevel;
  recommended_track: string;
  question_feedback: {
    question_id: string;
    topic: AssessmentTopic;
    is_correct: boolean;
    submitted_answer: string;
    correct_answer: string;
    explanation: string;
  }[];
}

export interface RoadmapNode {
  course_slug: string;
  title: string;
  level: DifficultyLevel;
  status: RoadmapItemStatus;
  recommendation_reason: string;
  prerequisite_slugs: string[];
  sort_order: number;
  is_published: boolean;
}

export interface ProjectMilestoneDef {
  key: string;
  title: string;
  description: string;
  acceptance_criterion: string;
}

export interface ProjectDefinition {
  slug: string;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  category: string;
  skills_required: string[];
  prerequisites: string[];
  estimated_hours: number;
  xp_reward: number;
  language: SupportedLanguage;
  starter_code: string;
  testing_instructions: string;
  milestones: ProjectMilestoneDef[];
  problem_statement?: string;
  requirements?: string[];
  step_plan?: string[];
  flowchart_steps?: string[];
  line_explanations?: CodeLineWalkthrough[];
  sample_io?: { input: string; output: string };
  extension_challenges?: string[];
}

export interface AchievementDefinition {
  slug: string;
  title: string;
  description: string;
  category: 'milestone' | 'streak' | 'mastery' | 'project' | 'ai';
  xp_bonus: number;
  badge_icon: string;
  criteria_key: string;
}

export interface ExecutionResult {
  success: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  runner: 'pyodide-worker' | 'js-worker' | 'sql-wasm-worker' | 'html-sandbox' | 'remote-api' | 'unavailable';
  testResults?: {
    label: string;
    passed: boolean;
    expected?: string;
    actual?: string;
  }[];
}

export interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  priority: 'info' | 'important' | 'urgent';
  audience: 'all' | 'branch' | 'year';
  target_branch?: string;
  target_year?: number | null;
  pinned: boolean;
  published: boolean;
  author_uid: string;
  author_name: string;
  created_at: string;
  updated_at: string;
}

export interface AdminAssignment {
  id: string;
  title: string;
  course_slug: string;
  description: string;
  language: SupportedLanguage;
  starter_code: string;
  due_date: string | null;
  xp_reward: number;
  max_score: number;
  published: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AssignmentSubmissionRecord {
  id: string;
  assignment_id: string;
  assignment_title?: string;
  user_id: string;
  student_name?: string;
  student_roll?: string;
  language: SupportedLanguage;
  source_code: string;
  stdout: string;
  stderr: string;
  status: 'submitted' | 'reviewed' | 'needs_revision';
  score: number | null;
  feedback: string;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

export interface PlatformGeneralSettings {
  platform_name: string;
  college_name: string;
  allowed_email_domain: string;
  registration_open: boolean;
  maintenance_banner: string;
  auto_issue_certificates: boolean;
  default_leaderboard_opt_in: boolean;
  updated_at: string;
  updated_by?: string;
}

export interface PlatformAiSettings {
  ai_enabled: boolean;
  rate_limit_per_10min: number;
  allowed_actions: ('explain' | 'hint' | 'debug' | 'practice' | 'alternative' | 'translate')[];
  system_prompt_addendum: string;
  max_output_tokens: number;
  updated_at: string;
  updated_by?: string;
}

export interface AdminAuditLog {
  id: string;
  actor_uid: string;
  actor_email: string;
  actor_name: string;
  action: string;
  resource_type: string;
  resource_id: string;
  summary: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}
