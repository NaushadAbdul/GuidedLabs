import type { ProjectDefinition } from '@/types/database';
import {
  BEGINNER_MINI_PROJECTS,
  BEGINNER_PROJECT_ENRICHMENTS,
} from './projects-beginner';
import { STUDIO_PROJECTS } from './projects-studio';

export { STUDIO_PROJECTS };

export const PROJECTS_CATALOG: ProjectDefinition[] = [
  ...BEGINNER_MINI_PROJECTS,
  {
    slug: 'personal-portfolio-website',
    title: 'Personal Portfolio Website',
    summary: 'Design and build an accessible, responsive personal portfolio showcasing your Amrita Sai projects and skills.',
    difficulty: 'beginner',
    category: 'Web Development',
    skills_required: ['HTML5', 'CSS3', 'Flexbox / Grid', 'Accessibility'],
    prerequisites: ['html-css-web'],
    estimated_hours: 4,
    xp_reward: 180,
    language: 'html',
    starter_code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>My Student Portfolio</title>
  <style>
    body { font-family: system-ui; background: #0b1120; color: #e2e8f0; margin: 0; padding: 32px; }
    .hero { max-width: 720px; margin: 0 auto; background: #111827; padding: 28px; border-radius: 16px; border: 1px solid #1e293b; }
  </style>
</head>
<body>
  <main class="hero">
    <h1>Your Name — Amrita Sai Student</h1>
    <p>Aspiring Software & AI Engineer.</p>
  </main>
</body>
</html>`,
    testing_instructions: 'Preview inside the Project Workspace iframe on desktop and mobile widths, verifying semantic landmarks and readable contrast.',
    milestones: [
      { key: 'hero-bio', title: 'Header & Student Bio Section', description: 'Add semantic <header> and <main> with your branch and goals.', acceptance_criterion: 'Page displays name, branch, and navigation links.' },
      { key: 'skills-grid', title: 'Responsive Skills Grid', description: 'Create a Flexbox/Grid list of technical skills.', acceptance_criterion: 'Cards wrap cleanly without horizontal scroll on 375px screens.' },
      { key: 'contact-footer', title: 'Project Showcase & Footer', description: 'List at least 2 sample projects and contact details.', acceptance_criterion: 'All links and headings follow proper hierarchy (h1 -> h2).' },
    ],
  },
  {
    slug: 'interactive-calculator',
    title: 'Scientific & Standard Calculator',
    summary: 'Build a clean calculator in Python or JavaScript handling operator precedence and division-by-zero safety.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Functions', 'Conditionals', 'Error Handling'],
    prerequisites: ['python-programming'],
    estimated_hours: 3,
    xp_reward: 150,
    language: 'python',
    starter_code: `def calculate(a, op, b):
    if op == "+":
        return a + b
    elif op == "-":
        return a - b
    elif op == "*":
        return a * b
    elif op == "/":
        if b == 0:
            return "Error: Division by zero"
        return round(a / b, 4)
    return "Unsupported operator"

print(calculate(15, "/", 3))
print(calculate(15, "/", 0))`,
    testing_instructions: 'Run tests for +, -, *, /, power, modulo, and zero-division inputs.',
    ...BEGINNER_PROJECT_ENRICHMENTS['interactive-calculator'],
    milestones: [
      { key: 'core-ops', title: 'Core Arithmetic Operations', description: 'Support +, -, *, / with clear return values.', acceptance_criterion: 'All 4 basic operations return accurate numbers.' },
      { key: 'zero-guard', title: 'Division-by-Zero & Input Guard', description: 'Prevent crashes on invalid operators or zero divisors.', acceptance_criterion: 'Zero divisor returns a friendly error message instead of raising ZeroDivisionError.' },
      { key: 'history-log', title: 'Calculation History', description: 'Store and print a list of recent expressions.', acceptance_criterion: 'History tracks at least 3 sequential calculations.' },
    ],
  },
  {
    slug: 'todo-application',
    title: 'To-Do & Study Planner App',
    summary: 'Create an interactive task manager supporting adding, toggling completion, filtering, and persistence.',
    difficulty: 'beginner',
    category: 'Web Development',
    skills_required: ['JavaScript', 'DOM / State', 'Array Methods'],
    prerequisites: ['javascript-programming', 'html-css-web'],
    estimated_hours: 5,
    xp_reward: 200,
    language: 'html',
    starter_code: `<div style="font-family:system-ui;background:#0f172a;color:#f8fafc;padding:24px;min-height:100vh">
  <h2>Study Task Planner</h2>
  <input id="taskInput" placeholder="Add a coding task..." />
  <button onclick="addTask()">Add</button>
  <ul id="taskList"></ul>
  <script>
    const tasks = [];
    function addTask() {
      const input = document.getElementById('taskInput');
      if (!input.value.trim()) return;
      tasks.push({ text: input.value.trim(), done: false });
      input.value = '';
      render();
    }
    function render() {
      document.getElementById('taskList').innerHTML = tasks
        .map((t, i) => '<li onclick="tasks['+i+'].done=!tasks['+i+'].done;render()">' + (t.done ? '✅ ' : '⬜ ') + t.text + '</li>')
        .join('');
    }
  </script>
</div>`,
    testing_instructions: 'Test adding empty tasks (should ignore), adding valid tasks, toggling done status, and deleting tasks.',
    milestones: [
      { key: 'add-render', title: 'Add & Render Tasks', description: 'Append valid tasks safely without XSS.', acceptance_criterion: 'Empty submissions are ignored; new tasks appear immediately.' },
      { key: 'toggle-delete', title: 'Toggle & Delete Controls', description: 'Mark tasks complete and remove items.', acceptance_criterion: 'Completed count updates accurately.' },
      { key: 'filter-tabs', title: 'All / Active / Done Filter', description: 'Filter visible tasks by completion state.', acceptance_criterion: 'Switching tabs shows matching tasks only.' },
    ],
  },
  {
    slug: 'weather-dashboard',
    title: 'Weather Dashboard (API Client)',
    summary: 'Build a weather lookup widget using an authorized public API such as Open-Meteo with loading & error states.',
    difficulty: 'intermediate',
    category: 'Web Development',
    skills_required: ['Async/Await', 'Fetch API', 'Error Handling'],
    prerequisites: ['javascript-programming'],
    estimated_hours: 5,
    xp_reward: 220,
    language: 'javascript',
    starter_code: `// Practice formatting weather payloads safely
function formatWeatherSummary(city, tempC, windKmh) {
  return \`\${city}: \${tempC}°C | Wind \${windKmh} km/h\`;
}

console.log(formatWeatherSummary("Vijayawada", 31.4, 12));`,
    testing_instructions: 'Verify handling of loading states, missing city results, and network timeouts.',
    milestones: [
      { key: 'api-parse', title: 'Parse Forecast Payload', description: 'Extract temperature, humidity, and wind speed cleanly.', acceptance_criterion: 'Handles missing optional fields safely.' },
      { key: 'error-states', title: 'Offline & Invalid City Handling', description: 'Show clear feedback when fetch fails.', acceptance_criterion: 'Never leaves the UI stuck in loading.' },
    ],
  },
  {
    slug: 'quiz-application',
    title: 'Interactive CS Quiz Engine',
    summary: 'Build a timed multiple-choice quiz app with topic scoring and instant answer explanations.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Dictionaries', 'Loops', 'Scoring Logic'],
    prerequisites: ['python-programming'],
    estimated_hours: 4,
    xp_reward: 180,
    language: 'python',
    starter_code: `questions = [
    {"prompt": "What keyword defines a Python function?", "answer": "def"},
    {"prompt": "Which SQL clause filters rows?", "answer": "WHERE"},
]

score = 0
sample_answers = ["def", "where"]
for q, ans in zip(questions, sample_answers):
    if ans.strip().lower() == q["answer"].lower():
        score += 1
print(f"Score: {score}/{len(questions)}")`,
    testing_instructions: 'Test case-insensitive answer grading and percentage calculation.',
    milestones: [
      { key: 'question-bank', title: 'Structured Question Bank', description: 'Store prompts, choices, and explanations.', acceptance_criterion: 'At least 5 questions across 2 topics.' },
      { key: 'scoring-summary', title: 'Score Breakdown & Feedback', description: 'Display explanations for incorrect answers.', acceptance_criterion: 'Calculates percentage accurately.' },
    ],
  },
  {
    slug: 'expense-tracker',
    title: 'Student Expense Tracker (SQL + Python)',
    summary: 'Track daily hostel/campus expenses by category and compute monthly summaries.',
    difficulty: 'intermediate',
    category: 'Databases & Developer Tools',
    skills_required: ['SQL', 'GROUP BY', 'Data Modeling'],
    prerequisites: ['sql-fundamentals'],
    estimated_hours: 5,
    xp_reward: 230,
    language: 'sql',
    starter_code: `CREATE TEMP TABLE expenses (id INTEGER PRIMARY KEY, category TEXT, amount REAL);
INSERT INTO expenses (category, amount) VALUES ('Books', 450), ('Food', 120), ('Food', 85), ('Transport', 60);
SELECT category, SUM(amount) AS total_spent FROM expenses GROUP BY category ORDER BY total_spent DESC;`,
    testing_instructions: 'Run aggregations in the SQLite WASM sandbox and verify category totals.',
    milestones: [
      { key: 'schema', title: 'Normalized Expense Schema', description: 'Define categories, amounts, and dates.', acceptance_criterion: 'Rejects negative expense amounts.' },
      { key: 'summary', title: 'Category Aggregation Queries', description: 'Sum and rank top spending categories.', acceptance_criterion: 'GROUP BY query returns accurate totals.' },
    ],
  },
  {
    slug: 'student-management-system',
    title: 'Student Management System',
    summary: 'Implement CRUD operations, roll-number uniqueness checks, and GPA computation.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['OOP / Dicts', 'Validation', 'Search'],
    prerequisites: ['python-programming', 'problem-solving-fundamentals'],
    estimated_hours: 6,
    xp_reward: 250,
    language: 'python',
    starter_code: `class StudentRegistry:
    def __init__(self):
        self.records = {}

    def add_student(self, roll, name, branch):
        if roll in self.records:
            raise ValueError(f"Duplicate roll number: {roll}")
        self.records[roll] = {"name": name, "branch": branch}

reg = StudentRegistry()
reg.add_student("23ASC01", "Lakshmi", "CSE")
print(reg.records)`,
    testing_instructions: 'Verify duplicate roll number rejection and branch filtering.',
    milestones: [
      { key: 'crud', title: 'Add, Lookup & Update Student', description: 'Enforce unique roll numbers.', acceptance_criterion: 'Duplicate roll raises a clear error.' },
      { key: 'reporting', title: 'Branch Roster & Search', description: 'Filter students by branch or name substring.', acceptance_criterion: 'Returns accurate sorted matches.' },
    ],
  },
  {
    slug: 'data-analysis-notebook',
    title: 'Campus Placement Data Analysis',
    summary: 'Clean, summarize, and extract insights from a sample student placement dataset in Python.',
    difficulty: 'intermediate',
    category: 'Data Science & Machine Learning',
    skills_required: ['Statistics', 'Data Cleaning', 'Python'],
    prerequisites: ['data-science-python'],
    estimated_hours: 6,
    xp_reward: 260,
    language: 'python',
    starter_code: `records = [
    {"branch": "CSE", "cgpa": 8.4, "placed": True},
    {"branch": "CSE", "cgpa": 7.1, "placed": False},
    {"branch": "CSE-AIML", "cgpa": 8.9, "placed": True},
]
placed = [r["cgpa"] for r in records if r["placed"]]
print("Avg placed CGPA:", round(sum(placed) / len(placed), 2))`,
    testing_instructions: 'Handle missing CGPA records and compute per-branch placement rates.',
    milestones: [
      { key: 'cleaning', title: 'Handle Missing & Invalid Values', description: 'Drop or impute null records cleanly.', acceptance_criterion: 'No exceptions on missing fields.' },
      { key: 'metrics', title: 'Per-Branch Placement Summary', description: 'Compute average CGPA and placement percentage.', acceptance_criterion: 'Matches manual check.' },
    ],
  },
  {
    slug: 'house-price-prediction-model',
    title: 'House Price Prediction (Linear Regression)',
    summary: 'Implement gradient descent and RMSE evaluation from scratch in Python.',
    difficulty: 'intermediate',
    category: 'Data Science & Machine Learning',
    skills_required: ['Linear Regression', 'MSE/RMSE', 'Feature Scaling'],
    prerequisites: ['data-science-python'],
    estimated_hours: 7,
    xp_reward: 300,
    language: 'python',
    starter_code: `def predict(area_sqft, weight=3200, bias=150000):
    return weight * area_sqft + bias

def rmse(actual, predicted):
    sq = [(a - p) ** 2 for a, p in zip(actual, predicted)]
    return round((sum(sq) / len(sq)) ** 0.5, 2)

print("RMSE:", rmse([3350000, 4950000], [predict(1000), predict(1500)]))`,
    testing_instructions: 'Verify RMSE decreases across training epochs.',
    milestones: [
      { key: 'loss', title: 'Implement MSE & RMSE Metrics', description: 'Measure prediction error accurately.', acceptance_criterion: 'Zero error when predictions match targets.' },
      { key: 'fit', title: 'Gradient Descent Training Loop', description: 'Update weight and bias iteratively.', acceptance_criterion: 'Loss strictly decreases over 50 iterations.' },
    ],
  },
  {
    slug: 'spam-phishing-detection-model',
    title: 'Spam & Phishing Detection Classifier',
    summary: 'Build a keyword/Naive-Bayes text classifier with precision, recall, and F1 evaluation.',
    difficulty: 'advanced',
    category: 'Data Science & Machine Learning',
    skills_required: ['NLP Tokenization', 'Precision/Recall', 'Classification'],
    prerequisites: ['data-science-python', 'problem-solving-fundamentals'],
    estimated_hours: 8,
    xp_reward: 320,
    language: 'python',
    starter_code: `def tokenize(text):
    return [w.strip(".,!?").lower() for w in text.split() if w.strip(".,!?")]

print(tokenize("Urgent! Verify your bank account now."))`,
    testing_instructions: 'Compute precision, recall, and F1 on labeled test messages.',
    milestones: [
      { key: 'tokenizer', title: 'Text Preprocessing & Bag-of-Words', description: 'Normalize text into clean tokens.', acceptance_criterion: 'Strips punctuation and lowercases consistently.' },
      { key: 'eval', title: 'Precision, Recall & Confusion Matrix', description: 'Evaluate false positives vs false negatives.', acceptance_criterion: 'Correctly separates TP, FP, FN counts.' },
    ],
  },
  {
    slug: 'ai-study-assistant',
    title: 'AI Study Assistant Prompt Engine',
    summary: 'Design structured study prompts, flashcard generators, and rubric graders.',
    difficulty: 'intermediate',
    category: 'Generative AI & AI Engineering',
    skills_required: ['Prompt Engineering', 'JSON Schemas', 'Python'],
    prerequisites: ['generative-ai-fundamentals'],
    estimated_hours: 5,
    xp_reward: 260,
    language: 'python',
    starter_code: `def build_study_prompt(topic, level="beginner"):
    return {
        "system": "You are a patient computer science tutor. Guide with questions first.",
        "user": f"Explain {topic} at a {level} level with 1 concrete code example and 2 self-check questions.",
    }

print(build_study_prompt("Recursion"))`,
    testing_instructions: 'Verify structured prompt fields and test fallback validation when parsing output JSON.',
    milestones: [
      { key: 'prompt-template', title: 'Role-Grounded Prompt Builder', description: 'Include level, constraints, and output schema.', acceptance_criterion: 'Produces deterministic prompt dicts.' },
      { key: 'validator', title: 'JSON Output Validator', description: 'Validate parsed flashcards safely.', acceptance_criterion: 'Rejects malformed responses cleanly.' },
    ],
  },
  {
    slug: 'rag-application',
    title: 'Campus Knowledge RAG Application',
    summary: 'Build a complete chunking + cosine similarity retrieval pipeline over study notes.',
    difficulty: 'advanced',
    category: 'Generative AI & AI Engineering',
    skills_required: ['Chunking', 'Cosine Similarity', 'Grounded Context'],
    prerequisites: ['generative-ai-fundamentals'],
    estimated_hours: 8,
    xp_reward: 350,
    language: 'python',
    starter_code: `def chunk_text(text, chunk_size=120, overlap=20):
    chunks = []
    start = 0
    while start < len(text):
        chunks.append(text[start:start + chunk_size])
        start += max(1, chunk_size - overlap)
    return chunks

print(len(chunk_text("Amrita Sai CodeQuest helps students learn Python, SQL, Web Dev, and AI step by step." * 3)))`,
    testing_instructions: 'Test chunk overlap and top-k ranking inside the AI Lab or Python runner.',
    milestones: [
      { key: 'chunker', title: 'Overlapping Document Chunker', description: 'Split long notes without infinite loops.', acceptance_criterion: 'Preserves context across chunk boundaries.' },
      { key: 'retriever', title: 'Top-K Similarity Retriever', description: 'Rank chunks by similarity and return citations.', acceptance_criterion: 'Returns highest-scoring chunk first.' },
    ],
  },
  {
    slug: 'ai-agent-approved-tools',
    title: 'AI Agent with Approved Tools',
    summary: 'Implement a safe tool-dispatching loop with strict allowlists and argument validation.',
    difficulty: 'advanced',
    category: 'Generative AI & AI Engineering',
    skills_required: ['Tool Schemas', 'Input Validation', 'Guardrails'],
    prerequisites: ['generative-ai-fundamentals', 'data-structures-algorithms'],
    estimated_hours: 8,
    xp_reward: 380,
    language: 'python',
    starter_code: `ALLOWED_TOOLS = {
    "add": lambda args: args["a"] + args["b"],
    "word_count": lambda args: len(args["text"].split()),
}

def dispatch_tool(name, args):
    if name not in ALLOWED_TOOLS:
        return {"error": f"Blocked unapproved tool: {name}"}
    return {"result": ALLOWED_TOOLS[name](args)}

print(dispatch_tool("add", {"a": 12, "b": 30}))
print(dispatch_tool("delete_db", {}))`,
    testing_instructions: 'Verify unapproved tool names are rejected and malformed arguments fail safely.',
    milestones: [
      { key: 'allowlist', title: 'Tool Allowlist & Schema Guard', description: 'Reject unknown tools and bad parameter types.', acceptance_criterion: 'Unapproved tools never execute.' },
      { key: 'step-limit', title: 'Max-Step Loop Guardrail', description: 'Cap reasoning turns to prevent runaway loops.', acceptance_criterion: 'Agent halts cleanly at max_steps.' },
    ],
  },
];

export function getProjectBySlug(slug: string): ProjectDefinition | undefined {
  return (
    STUDIO_PROJECTS.find((p) => p.slug === slug) ??
    PROJECTS_CATALOG.find((p) => p.slug === slug)
  );
}
