import type { AssessmentQuestion, AssessmentTopic } from '@/types/database';

export const ASSESSMENT_TOPICS: AssessmentTopic[] = [
  'Programming Fundamentals',
  'Logical Reasoning',
  'Variables & Data Types',
  'Conditions & Loops',
  'Functions',
  'Problem Solving',
  'Data Structures & Algorithms',
  'Web Development',
  'Database Fundamentals',
  'AI & Machine Learning',
];

export const ASSESSMENT_QUESTION_BANK: AssessmentQuestion[] = [
  // 1. Programming Fundamentals
  {
    id: 'q-fund-1',
    topic: 'Programming Fundamentals',
    difficulty: 'beginner',
    question_type: 'mcq',
    prompt: 'What is the primary purpose of an algorithm before writing code in any language?',
    options: [
      { id: 'a', label: 'A clear, finite sequence of steps to solve a problem' },
      { id: 'b', label: 'A tool that compiles code into machine binary' },
      { id: 'c', label: 'A database table storing user passwords' },
      { id: 'd', label: 'A graphical theme for an editor' },
    ],
    correct_answer: 'a',
    explanation: 'An algorithm is a step-by-step procedure for solving a problem, independent of programming language syntax.',
    weight: 1,
  },
  {
    id: 'q-fund-2',
    topic: 'Programming Fundamentals',
    difficulty: 'beginner',
    question_type: 'mcq',
    prompt: 'Which statement accurately describes a syntax error versus a logic error?',
    options: [
      { id: 'a', label: 'Syntax errors break language grammar rules; logic errors run but produce wrong results' },
      { id: 'b', label: 'Logic errors prevent the file from saving; syntax errors only happen in databases' },
      { id: 'c', label: 'Both terms mean the exact same thing' },
      { id: 'd', label: 'Syntax errors only occur in HTML' },
    ],
    correct_answer: 'a',
    explanation: 'Parsers reject invalid syntax before execution, whereas logic errors execute validly but compute unintended outputs.',
    weight: 1,
  },

  // 2. Logical Reasoning
  {
    id: 'q-logic-1',
    topic: 'Logical Reasoning',
    difficulty: 'beginner',
    question_type: 'mcq',
    prompt: 'A lab printer only prints if `is_logged_in` is True AND (`has_pages` is True OR `is_admin` is True). If `is_logged_in = True`, `has_pages = False`, and `is_admin = False`, will it print?',
    options: [
      { id: 'a', label: 'Yes' },
      { id: 'b', label: 'No' },
      { id: 'c', label: 'Only on weekends' },
      { id: 'd', label: 'Cannot be determined' },
    ],
    correct_answer: 'b',
    explanation: '(`False OR False`) evaluates to `False`, and `True AND False` evaluates to `False`.',
    weight: 1,
  },
  {
    id: 'q-logic-2',
    topic: 'Logical Reasoning',
    difficulty: 'intermediate',
    question_type: 'mcq',
    prompt: 'What is the next number in the algorithmic sequence: `2, 6, 12, 20, 30, ?`',
    options: [
      { id: 'a', label: '40' },
      { id: 'b', label: '42' },
      { id: 'c', label: '36' },
      { id: 'd', label: '44' },
    ],
    correct_answer: 'b',
    explanation: 'The differences increase by 2 each step: +4, +6, +8, +10, +12 -> 30 + 12 = 42 (or n*(n+1)).',
    weight: 1,
  },

  // 3. Variables & Data Types
  {
    id: 'q-var-1',
    topic: 'Variables & Data Types',
    difficulty: 'beginner',
    question_type: 'code_output',
    prompt: 'What does this Python snippet print?',
    code_snippet: `x = "5"
y = 3
print(x * y)`,
    options: [
      { id: 'a', label: '8' },
      { id: 'b', label: '15' },
      { id: 'c', label: '555' },
      { id: 'd', label: 'TypeError' },
    ],
    correct_answer: 'c',
    explanation: 'In Python, multiplying a string `"5"` by integer `3` repeats the string 3 times: `"555"`.',
    weight: 1,
  },
  {
    id: 'q-var-2',
    topic: 'Variables & Data Types',
    difficulty: 'beginner',
    question_type: 'mcq',
    prompt: 'Which data type is best for representing whether a student has verified their email (`True` or `False`)?',
    options: [
      { id: 'a', label: 'Float' },
      { id: 'b', label: 'Boolean' },
      { id: 'c', label: 'Array' },
      { id: 'd', label: 'Character' },
    ],
    correct_answer: 'b',
    explanation: 'Booleans represent binary truth values (`True` / `False`).',
    weight: 1,
  },

  // 4. Conditions & Loops
  {
    id: 'q-loop-1',
    topic: 'Conditions & Loops',
    difficulty: 'beginner',
    question_type: 'code_output',
    prompt: 'What is printed by the following Python loop?',
    code_snippet: `total = 0
for i in range(1, 5):
    if i % 2 == 1:
        total += i
print(total)`,
    options: [
      { id: 'a', label: '4' },
      { id: 'b', label: '6' },
      { id: 'c', label: '9' },
      { id: 'd', label: '10' },
    ],
    correct_answer: 'a',
    explanation: '`range(1, 5)` produces 1, 2, 3, 4. Only odd values (1 and 3) are added, giving `1 + 3 = 4`.',
    weight: 1,
  },
  {
    id: 'q-loop-2',
    topic: 'Conditions & Loops',
    difficulty: 'intermediate',
    question_type: 'debugging',
    prompt: 'Spot the bug in this Python countdown function:',
    code_snippet: `n = 5
while n > 0:
    print(n)`,
    options: [
      { id: 'a', label: 'Infinite loop because `n` is never decremented inside the loop' },
      { id: 'b', label: 'Missing semicolon after `while n > 0:`' },
      { id: 'c', label: '`print(n)` cannot print integers' },
      { id: 'd', label: '`while` loops cannot compare against `0`' },
    ],
    correct_answer: 'a',
    explanation: 'Because `n` stays `5` forever, `n > 0` never becomes `False`. Add `n -= 1` inside the loop.',
    weight: 1,
  },

  // 5. Functions
  {
    id: 'q-fn-1',
    topic: 'Functions',
    difficulty: 'beginner',
    question_type: 'code_output',
    prompt: 'What does this code print?',
    code_snippet: `def add_bonus(score, bonus=10):
    return score + bonus

print(add_bonus(75))`,
    options: [
      { id: 'a', label: '75' },
      { id: 'b', label: '85' },
      { id: 'c', label: 'None' },
      { id: 'd', label: 'Error: missing argument' },
    ],
    correct_answer: 'b',
    explanation: '`bonus` has a default parameter value of `10`, so `add_bonus(75)` returns `75 + 10 = 85`.',
    weight: 1,
  },
  {
    id: 'q-fn-2',
    topic: 'Functions',
    difficulty: 'intermediate',
    question_type: 'short_coding',
    prompt: 'Write a single-line Python `return` statement inside `def double_if_even(n):` that returns `n * 2` if `n` is even, otherwise `n` (type just the return expression or full line, e.g. `return n * 2 if n % 2 == 0 else n`).',
    code_snippet: `def double_if_even(n):
    # your single return statement`,
    correct_answer: 'return n * 2 if n % 2 == 0 else n',
    acceptable_patterns: ['n * 2', 'n % 2 == 0', 'else'],
    explanation: 'Python conditional expressions let you write `return n * 2 if n % 2 == 0 else n` cleanly.',
    weight: 2,
  },

  // 6. Problem Solving
  {
    id: 'q-ps-1',
    topic: 'Problem Solving',
    difficulty: 'intermediate',
    question_type: 'debugging',
    prompt: 'A student wrote this function to find the maximum value in a list of temperatures, including negative winter temperatures like `[-5, -2, -10]`. Why does it return the wrong answer `0`?',
    code_snippet: `def max_temp(temps):
    best = 0
    for t in temps:
        if t > best:
            best = t
    return best`,
    options: [
      { id: 'a', label: '`best` should be initialized to `temps[0]` (after checking empty list), not `0`' },
      { id: 'b', label: '`for t in temps:` skips the first element' },
      { id: 'c', label: 'Python lists cannot store negative numbers' },
      { id: 'd', label: '`>` should be `<`' },
    ],
    correct_answer: 'a',
    explanation: 'Initializing `best = 0` fails whenever every number in the input is negative.',
    weight: 2,
  },
  {
    id: 'q-ps-2',
    topic: 'Problem Solving',
    difficulty: 'intermediate',
    question_type: 'mcq',
    prompt: 'You need to check whether two strings are anagrams (same letters with same counts). Which approach is both simple and efficient ($O(n)$ time)?',
    options: [
      { id: 'a', label: 'Compare character frequency dictionaries of both strings' },
      { id: 'b', label: 'Generate all permutations of the first string and search for the second' },
      { id: 'c', label: 'Check only whether their first characters match' },
      { id: 'd', label: 'Reverse one string and compare lengths' },
    ],
    correct_answer: 'a',
    explanation: 'Counting character frequencies takes linear $O(n)$ time, whereas generating permutations is factorial $O(n!)$.',
    weight: 2,
  },

  // 7. Data Structures & Algorithms
  {
    id: 'q-dsa-1',
    topic: 'Data Structures & Algorithms',
    difficulty: 'intermediate',
    question_type: 'mcq',
    prompt: 'Which data structure follows Last-In, First-Out (LIFO) order and is ideal for checking balanced parentheses?',
    options: [
      { id: 'a', label: 'Queue' },
      { id: 'b', label: 'Stack' },
      { id: 'c', label: 'Binary Search Tree' },
      { id: 'd', label: 'Graph' },
    ],
    correct_answer: 'b',
    explanation: 'A stack pushes opening brackets and pops on matching closers in LIFO order.',
    weight: 2,
  },
  {
    id: 'q-dsa-2',
    topic: 'Data Structures & Algorithms',
    difficulty: 'advanced',
    question_type: 'mcq',
    prompt: 'In the worst case, how many comparisons does Binary Search perform on a sorted array of 1,024 elements?',
    options: [
      { id: 'a', label: 'About 10–11 comparisons ($O(\\log_2 n)$)' },
      { id: 'b', label: '512 comparisons ($O(n/2)$)' },
      { id: 'c', label: '1,024 comparisons ($O(n)$)' },
      { id: 'd', label: '1 comparison ($O(1)$)' },
    ],
    correct_answer: 'a',
    explanation: 'Because $2^{10} = 1024$, halving the search space takes at most ~10–11 steps.',
    weight: 2,
  },

  // 8. Web Development
  {
    id: 'q-web-1',
    topic: 'Web Development',
    difficulty: 'beginner',
    question_type: 'mcq',
    prompt: 'Which HTML element best wraps the primary unique content of a web page for accessibility?',
    options: [
      { id: 'a', label: '<div class="content">' },
      { id: 'b', label: '<main>' },
      { id: 'c', label: '<span>' },
      { id: 'd', label: '<br>' },
    ],
    correct_answer: 'b',
    explanation: 'The semantic `<main>` landmark helps screen readers jump directly to primary content.',
    weight: 1,
  },
  {
    id: 'q-web-2',
    topic: 'Web Development',
    difficulty: 'intermediate',
    question_type: 'code_output',
    prompt: 'What does this JavaScript snippet log?',
    code_snippet: `const nums = [2, 5, 8];
console.log(nums.filter(n => n > 4).length);`,
    options: [
      { id: 'a', label: '1' },
      { id: 'b', label: '2' },
      { id: 'c', label: '3' },
      { id: 'd', label: '[5, 8]' },
    ],
    correct_answer: 'b',
    explanation: '`filter` keeps `[5, 8]`, and `.length` is `2`.',
    weight: 1,
  },

  // 9. Database Fundamentals
  {
    id: 'q-db-1',
    topic: 'Database Fundamentals',
    difficulty: 'beginner',
    question_type: 'short_coding',
    prompt: 'Write a SQL query to select the `name` column from table `students` where `year = 2`.',
    code_snippet: `-- Table: students(id, name, branch, year)`,
    correct_answer: 'SELECT name FROM students WHERE year = 2;',
    acceptable_patterns: ['select', 'name', 'from students', 'where', 'year'],
    explanation: 'A standard SQL filter query uses `SELECT name FROM students WHERE year = 2;`.',
    weight: 1,
  },
  {
    id: 'q-db-2',
    topic: 'Database Fundamentals',
    difficulty: 'intermediate',
    question_type: 'mcq',
    prompt: 'Why should you NEVER interpolate raw user input directly into SQL query strings?',
    options: [
      { id: 'a', label: 'It opens the database to SQL injection attacks; use parameterized queries instead' },
      { id: 'b', label: 'Strings cannot be stored in SQL databases' },
      { id: 'c', label: 'It slows down CSS rendering' },
      { id: 'd', label: 'SQL does not support WHERE clauses with text' },
    ],
    correct_answer: 'a',
    explanation: 'Parameterized queries separate SQL syntax from user-supplied values, preventing SQL injection.',
    weight: 2,
  },

  // 10. AI & Machine Learning
  {
    id: 'q-ai-1',
    topic: 'AI & Machine Learning',
    difficulty: 'beginner',
    question_type: 'mcq',
    prompt: 'In Machine Learning, why do we split data into separate training and test sets?',
    options: [
      { id: 'a', label: 'To evaluate how well the model generalizes to unseen data instead of memorizing training rows' },
      { id: 'b', label: 'To delete half of the dataset permanently' },
      { id: 'c', label: 'Because Python lists have a 50-row limit' },
      { id: 'd', label: 'To convert text into HTML' },
    ],
    correct_answer: 'a',
    explanation: 'Testing on held-out unseen data reveals overfitting that training accuracy hides.',
    weight: 1,
  },
  {
    id: 'q-ai-2',
    topic: 'AI & Machine Learning',
    difficulty: 'intermediate',
    question_type: 'mcq',
    prompt: 'What does Retrieval-Augmented Generation (RAG) add to a Large Language Model?',
    options: [
      { id: 'a', label: 'Retrieving relevant external documents at query time to ground the model response in real facts' },
      { id: 'b', label: 'Re-training the entire neural network from scratch on every prompt' },
      { id: 'c', label: 'Compressing images into ZIP archives' },
      { id: 'd', label: 'Replacing databases with CSS stylesheets' },
    ],
    correct_answer: 'a',
    explanation: 'RAG fetches relevant knowledge chunks (often via embeddings + vector search) and includes them in context so answers stay grounded.',
    weight: 2,
  },
];
