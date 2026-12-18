import type { CourseDefinition } from '@/types/database';

export const PUBLISHED_COURSES: CourseDefinition[] = [
  {
    slug: 'python-programming',
    title: 'Python Programming',
    subtitle: 'Master variables, loops, functions, and data structures from scratch',
    description:
      'Start from zero and build rock-solid programming fluency in Python 3. Practice every concept immediately in an interactive Python WebAssembly runtime with automated test verification.',
    category: 'Programming Fundamentals',
    difficulty: 'beginner',
    status: 'published',
    estimated_hours: 8,
    xp_reward: 350,
    prerequisites: [],
    learning_objectives: [
      'Store and transform values with variables, numbers, and f-strings',
      'Control program flow using conditionals and for/while loops',
      'Write reusable, testable functions with parameters and return values',
      'Model real student and campus data using Python lists and dictionaries',
    ],
    completion_criteria: 'Complete all 4 interactive lessons and pass every coding exercise test suite.',
    primary_language: 'python',
    included_projects: ['interactive-calculator', 'quiz-application', 'student-management-system'],
    theory_topics: [
      {
        title: '1. What Is Programming & How Python Runs',
        summary: 'Understand how instructions flow from source code to CPU output using Python’s interpreter.',
        key_points: [
          'A program is a step-by-step recipe executed from top to bottom unless branched or looped.',
          'Python is dynamically typed and uses 4-space indentation instead of curly braces `{}`.',
          'Comments start with `#` and are ignored during execution—use them to explain why, not what.',
        ],
        code_snippet: '# First Python program\nprint("Hello, Amrita Sai!")',
        snippet_language: 'python',
      },
      {
        title: '2. Variables, Data Types & Operators',
        summary: 'Store text (`str`), whole numbers (`int`), decimals (`float`), and truth values (`bool`).',
        key_points: [
          'Variable names use `snake_case` (e.g., `student_name`, `total_marks`).',
          'Arithmetic operators: `+`, `-`, `*`, `/` (float division), `//` (integer division), `%` (remainder).',
          'Convert between types explicitly using `int()`, `float()`, and `str()`.',
        ],
        code_snippet: 'marks = 42\ntotal = 50\npercent = (marks / total) * 100\nprint(f"Score: {percent}%")',
        snippet_language: 'python',
      },
      {
        title: '3. Decisions (if / elif / else) & Loops (for / while)',
        summary: 'Control execution paths with boolean comparisons and repeat tasks cleanly.',
        key_points: [
          'Comparisons `==`, `!=`, `<`, `<=`, `>`, `>=` evaluate to `True` or `False`.',
          'Combine conditions with `and`, `or`, and `not`.',
          '`for x in range(start, stop)` loops a known number of times (`stop` is exclusive); `while` loops until a condition becomes false.',
        ],
        code_snippet: 'for n in range(1, 6):\n    label = "even" if n % 2 == 0 else "odd"\n    print(n, label)',
        snippet_language: 'python',
      },
      {
        title: '4. Reusable Functions & Collections (Lists & Dicts)',
        summary: 'Organize code into functions and model structured records with lists and dictionaries.',
        key_points: [
          'Use `def fn_name(params):` and `return` to send computed values back to callers.',
          'Lists `[a, b, c]` preserve order and support `.append()`, indexing `lst[0]`, and slicing `lst[1:3]`.',
          'Dictionaries `{"name": "Aarav", "cgpa": 8.9}` store fast key-to-value mappings.',
        ],
        code_snippet: 'def pass_count(scores):\n    return len([s for s in scores if s >= 50])\nprint(pass_count([45, 78, 91]))',
        snippet_language: 'python',
      },
    ],
    modules: [
      {
        slug: 'python-basics',
        title: 'Module 1: Foundations & Control Flow',
        description: 'Variables, expressions, branching logic, and iteration.',
        sort_order: 1,
      },
      {
        slug: 'python-structures',
        title: 'Module 2: Functions & Data Collections',
        description: 'Modular functions, lists, and dictionaries.',
        sort_order: 2,
      },
    ],
    lessons: [
      {
        slug: 'variables-and-fstrings',
        module_slug: 'python-basics',
        title: 'Variables, Types & F-Strings',
        concept_summary: 'Bind names to values and format clean output using Python f-strings.',
        content_markdown: `### Storing Data in Python
A **variable** gives a meaningful name to a value stored in memory. Unlike C or Java, Python infers the data type automatically:
- \`str\` for text (e.g., \`"CSE"\`)
- \`int\` for whole numbers (e.g., \`2\`)
- \`float\` for decimals (e.g., \`8.75\`)

With **f-strings** (\`f"..."\`), you can embed variables and expressions directly inside curly braces \`{}\`.`,
        example_code: `college = "Amrita Sai College"
credits = 20
gpa = 8.9
print(f"{college} | Credits: {credits} | GPA: {gpa:.1f}")`,
        example_explanation:
          'Variables `college`, `credits`, and `gpa` hold a string, integer, and float. Inside `f"..."`, `{gpa:.1f}` formats the decimal to 1 digit after the point.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 1,
        exercise: {
          id: 'py-vars-1',
          title: 'Build a Student Badge Formatter',
          prompt_markdown: `Create three variables:
1. \`student_name\` set to \`"Aarav"\`
2. \`branch\` set to \`"CSE-AIML"\`
3. \`year\` set to \`2\`

Print the exact line:
\`Aarav | CSE-AIML | Year 2\``,
          language: 'python',
          starter_code: `# Define the three variables below
student_name = "Aarav"
branch = ""
year = 0

# Print formatted badge using an f-string
`,
          solution_code: `student_name = "Aarav"
branch = "CSE-AIML"
year = 2
print(f"{student_name} | {branch} | Year {year}")`,
          solution_explanation:
            'Assign each variable with the requested value and use `print(f"{student_name} | {branch} | Year {year}")` to format them with pipes.',
          hints: [
            'Check spelling and capitalization of "CSE-AIML" and "Year 2".',
            'Use `print(f"{student_name} | {branch} | Year {year}")`.',
          ],
          xp_reward: 40,
          test_cases: [
            {
              id: 'py-vars-1-tc1',
              label: 'Prints exact formatted badge',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'Aarav | CSE-AIML | Year 2',
            },
            {
              id: 'py-vars-1-tc2',
              label: 'Uses variables in Python environment',
              test_type: 'python_assert',
              input_data: '',
              expected_output: 'assert student_name == "Aarav" and branch == "CSE-AIML" and year == 2',
            },
          ],
        },
      },
      {
        slug: 'conditions-and-loops',
        module_slug: 'python-basics',
        title: 'Conditions & Loops',
        concept_summary: 'Make decisions with if/elif/else and repeat work cleanly with for loops.',
        content_markdown: `### Branching & Iteration
Programs decide what to do next using \`if\`, \`elif\`, and \`else\`. Notice that Python uses **4-space indentation** instead of curly braces to define blocks.

When you want to process a range of numbers or every item in a sequence, use a \`for\` loop:
\`\`\`python
for n in range(1, 6):
    if n % 2 == 0:
        print(n, "is even")
\`\`\``,
        example_code: `total = 0
for mark in [72, 85, 91, 64]:
    if mark >= 75:
        total += 1
print(f"Distinction count: {total}")`,
        example_explanation:
          'The `for` loop inspects each mark in the list. Only marks `>= 75` increment `total`, resulting in `Distinction count: 2`.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'py-loops-1',
          title: 'Sum of Even Numbers',
          prompt_markdown: `Calculate the sum of all **even** numbers from \`1\` to \`20\` (inclusive) using a \`for\` loop and \`if\` condition. Store the result in \`even_sum\` and print \`even_sum\`.`,
          language: 'python',
          starter_code: `even_sum = 0
# Loop from 1 to 20 inclusive and add even numbers

print(even_sum)
`,
          solution_code: `even_sum = 0
for num in range(1, 21):
    if num % 2 == 0:
        even_sum += num
print(even_sum)`,
          solution_explanation:
            '`range(1, 21)` generates numbers 1 through 20. `num % 2 == 0` checks divisibility by 2. Their sum is `110`.',
          hints: [
            'Remember `range(1, 21)` stops at 20 because the upper bound is exclusive.',
            'Use the modulo operator `num % 2 == 0` to test for even numbers.',
          ],
          xp_reward: 50,
          test_cases: [
            {
              id: 'py-loops-1-tc1',
              label: 'Outputs 110',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '110',
            },
            {
              id: 'py-loops-1-tc2',
              label: 'Stores result in even_sum',
              test_type: 'python_assert',
              input_data: '',
              expected_output: 'assert even_sum == 110',
            },
          ],
        },
      },
      {
        slug: 'functions-and-return',
        module_slug: 'python-structures',
        title: 'Functions & Return Values',
        concept_summary: 'Encapsulate reusable logic with def, parameters, and return statements.',
        content_markdown: `### Why Functions Matter
Functions break large problems into small, testable building blocks. A function **receives inputs** (parameters), computes a result, and sends it back with \`return\`.

Unlike \`print()\`, \`return\` lets the caller store, combine, or test the computed value.`,
        example_code: `def calculate_percentage(obtained, total=100):
    return round((obtained / total) * 100, 1)

print(calculate_percentage(43, 50))`,
        example_explanation:
          '`calculate_percentage` takes `obtained` and an optional `total` defaulting to `100`, then returns the rounded percentage (`86.0`).',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'py-fn-1',
          title: 'Grade Classifier Function',
          prompt_markdown: `Write a function \`classify_grade(score)\` that returns:
- \`"A"\` if \`score >= 85\`
- \`"B"\` if \`score >= 70\`
- \`"C"\` if \`score >= 50\`
- \`"Needs Practice"\` otherwise

Print \`classify_grade(88)\` and \`classify_grade(62)\` on separate lines.`,
          language: 'python',
          starter_code: `def classify_grade(score):
    # Return the grade string
    pass

print(classify_grade(88))
print(classify_grade(62))
`,
          solution_code: `def classify_grade(score):
    if score >= 85:
        return "A"
    elif score >= 70:
        return "B"
    elif score >= 50:
        return "C"
    return "Needs Practice"

print(classify_grade(88))
print(classify_grade(62))`,
          solution_explanation:
            'Checking thresholds from highest to lowest ensures `88` returns `"A"` and `62` falls into `>= 50` to return `"C"`.',
          hints: [
            'Check the highest threshold (`score >= 85`) first.',
            'Use `return` instead of `print` inside `classify_grade`.',
          ],
          xp_reward: 55,
          test_cases: [
            {
              id: 'py-fn-1-tc1',
              label: 'Prints A and C for sample calls',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'A\nC',
            },
            {
              id: 'py-fn-1-tc2',
              label: 'Passes all boundary checks',
              test_type: 'python_assert',
              input_data: '',
              expected_output:
                'assert classify_grade(85) == "A" and classify_grade(70) == "B" and classify_grade(50) == "C" and classify_grade(49) == "Needs Practice"',
            },
          ],
        },
      },
      {
        slug: 'lists-and-dictionaries',
        module_slug: 'python-structures',
        title: 'Lists & Dictionaries',
        concept_summary: 'Organize ordered collections with lists and key-value records with dicts.',
        content_markdown: `### Modeling Structured Data
- **Lists** (\`[...]\`) store ordered sequences you can append to, slice, and loop over.
- **Dictionaries** (\`{key: value}\`) map unique keys to values for fast lookup.

Combining lists and dictionaries lets you represent datasets like student attendance, quiz scores, and API payloads.`,
        example_code: `scores = {"Alice": 82, "Bob": 91, "Chetan": 76}
top_student = max(scores, key=scores.get)
print(f"Top scorer: {top_student} ({scores[top_student]})")`,
        example_explanation:
          '`max(scores, key=scores.get)` finds the key whose mapped value is highest (`Bob`).',
        difficulty: 'intermediate',
        estimated_minutes: 18,
        xp_reward: 75,
        sort_order: 4,
        exercise: {
          id: 'py-dict-1',
          title: 'Filter High-Performing Students',
          prompt_markdown: `Write a function \`honor_roll(records)\` that takes a dictionary mapping student names to scores (e.g., \`{"Diya": 92, "Kiran": 68, "Meera": 85}\`) and returns a **sorted list** of names with score \`>= 80\`.

Print \`honor_roll({"Diya": 92, "Kiran": 68, "Meera": 85})\`.`,
          language: 'python',
          starter_code: `def honor_roll(records):
    # Return sorted list of names with score >= 80
    return []

sample = {"Diya": 92, "Kiran": 68, "Meera": 85}
print(honor_roll(sample))
`,
          solution_code: `def honor_roll(records):
    passed = [name for name, score in records.items() if score >= 80]
    return sorted(passed)

sample = {"Diya": 92, "Kiran": 68, "Meera": 85}
print(honor_roll(sample))`,
          solution_explanation:
            'Iterating `records.items()` lets us inspect both `name` and `score`, filter `score >= 80`, and return `sorted(passed)`.',
          hints: [
            'Use `for name, score in records.items():` to unpack key-value pairs.',
            'Wrap your result in `sorted(...)` before returning.',
          ],
          xp_reward: 65,
          test_cases: [
            {
              id: 'py-dict-1-tc1',
              label: "Prints ['Diya', 'Meera']",
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: "['Diya', 'Meera']",
            },
            {
              id: 'py-dict-1-tc2',
              label: 'Handles boundary score 80 and empty dicts',
              test_type: 'python_assert',
              input_data: '',
              expected_output:
                'assert honor_roll({"Zoya": 80, "Anil": 79, "Bala": 95}) == ["Bala", "Zoya"] and honor_roll({}) == []',
            },
          ],
        },
      },
    ],
  },

  {
    slug: 'problem-solving-fundamentals',
    title: 'Problem-Solving Fundamentals',
    subtitle: 'Think algorithmically, trace edge cases, and break down coding problems',
    description:
      'Bridge the gap between knowing syntax and solving unfamiliar programming challenges. Ideal for 1st- and 2nd-year students building logical reasoning before Data Structures & Algorithms.',
    category: 'Programming Fundamentals',
    difficulty: 'beginner',
    status: 'published',
    estimated_hours: 5,
    xp_reward: 240,
    prerequisites: ['python-programming'],
    learning_objectives: [
      'Translate word problems into step-by-step pseudocode',
      'Spot off-by-one and empty-input edge cases before running code',
      'Use frequency counters to solve array problems in linear time',
    ],
    completion_criteria: 'Solve both algorithmic thinking exercises and pass edge-case tests.',
    primary_language: 'python',
    included_projects: ['quiz-application', 'student-management-system'],
    theory_topics: [
      {
        title: '1. Breaking Problems into Input → Process → Output',
        summary: 'Turn ambiguous word problems into concrete test cases before writing a single line of code.',
        key_points: [
          'Clarify constraints: empty inputs, duplicates, negative numbers, and maximum size.',
          'Trace small examples by hand on paper before coding.',
          'Choose clear variable names representing each invariant.',
        ],
      },
      {
        title: '2. Frequency Maps & Single-Pass Efficiency',
        summary: 'Replace slow nested loops O(n²) with hash-map counting O(n).',
        key_points: [
          'Use `counts[x] = counts.get(x, 0) + 1` to count items in one pass.',
          'Always test boundary cases: `[]`, `[single]`, all-equal elements, and negative values.',
        ],
        code_snippet: 'counts = {}\nfor ch in "abca":\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts)',
        snippet_language: 'python',
      },
    ],
    modules: [
      {
        slug: 'algorithmic-patterns',
        title: 'Module 1: Patterns & Edge Cases',
        description: 'Counters, frequency maps, and boundary testing.',
        sort_order: 1,
      },
    ],
    lessons: [
      {
        slug: 'frequency-counting-pattern',
        module_slug: 'algorithmic-patterns',
        title: 'Frequency Counting Pattern',
        concept_summary: 'Use a dictionary to count occurrences in a single O(n) pass.',
        content_markdown: `### Solving Counting Problems Efficiently
Instead of scanning a list repeatedly with nested loops, walk through the input **once** and store counts in a dictionary:
\`\`\`python
counts = {}
for ch in text:
    counts[ch] = counts.get(ch, 0) + 1
\`\`\`
This pattern powers anagram checks, vote tallies, and log analysis.`,
        example_code: `words = ["code", "ai", "code", "data", "ai", "code"]
freq = {}
for w in words:
    freq[w] = freq.get(w, 0) + 1
print(freq)`,
        example_explanation:
          '`freq.get(w, 0)` safely defaults unseen keys to `0` so we never trigger a `KeyError`.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 1,
        exercise: {
          id: 'ps-freq-1',
          title: 'Find the First Non-Repeating Character',
          prompt_markdown: `Implement \`first_unique_char(text)\` returning the **first character** in \`text\` that appears exactly once (case-sensitive). If none exists, return \`None\`.

Print \`first_unique_char("amritasai")\` and \`first_unique_char("aabb")\`.`,
          language: 'python',
          starter_code: `def first_unique_char(text):
    # Count frequencies, then find first char with count == 1
    return None

print(first_unique_char("amritasai"))
print(first_unique_char("aabb"))
`,
          solution_code: `def first_unique_char(text):
    counts = {}
    for ch in text:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in text:
        if counts[ch] == 1:
            return ch
    return None

print(first_unique_char("amritasai"))
print(first_unique_char("aabb"))`,
          solution_explanation:
            'In `"amritasai"`, `a` and `i` appear multiple times, while `m` is the first character with count 1.',
          hints: [
            'Pass 1: build `counts`. Pass 2: iterate `text` in original order and check `counts[ch] == 1`.',
          ],
          xp_reward: 60,
          test_cases: [
            {
              id: 'ps-freq-1-tc1',
              label: 'Outputs m and None',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'm\nNone',
            },
            {
              id: 'ps-freq-1-tc2',
              label: 'Handles empty string and single char',
              test_type: 'python_assert',
              input_data: '',
              expected_output:
                'assert first_unique_char("") is None and first_unique_char("z") == "z" and first_unique_char("swiss") == "w"',
            },
          ],
        },
      },
      {
        slug: 'edge-case-debugging',
        module_slug: 'algorithmic-patterns',
        title: 'Debugging & Boundary Cases',
        concept_summary: 'Test empty inputs, negative numbers, and off-by-one loops systematically.',
        content_markdown: `### Think Like a Test Engineer
Most bugs happen at boundaries:
- Empty list \`[]\` or string \`""\`
- All negative values (initializing \`max_val = 0\` fails!)
- Off-by-one indexing (\`len(arr)\` vs \`len(arr) - 1\`)

Always initialize running maximums with \`arr[0]\` after checking \`if not arr:\`.`,
        example_code: `def safe_max(nums):
    if not nums:
        return None
    best = nums[0]
    for n in nums[1:]:
        if n > best:
            best = n
    return best

print(safe_max([-12, -4, -19]))`,
        example_explanation:
          'Initializing `best = nums[0]` avoids the classic bug where `best = 0` wrongly beats negative numbers.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'ps-edge-1',
          title: 'Second Largest Unique Number',
          prompt_markdown: `Implement \`second_largest(nums)\` returning the second largest **unique** integer in \`nums\`. If there are fewer than 2 unique numbers, return \`None\`.

Print \`second_largest([10, 20, 20, 8])\` and \`second_largest([-5, -2, -9])\`.`,
          language: 'python',
          starter_code: `def second_largest(nums):
    # Handle duplicates and fewer than 2 unique values
    return None

print(second_largest([10, 20, 20, 8]))
print(second_largest([-5, -2, -9]))
`,
          solution_code: `def second_largest(nums):
    unique = sorted(set(nums), reverse=True)
    if len(unique) < 2:
        return None
    return unique[1]

print(second_largest([10, 20, 20, 8]))
print(second_largest([-5, -2, -9]))`,
          solution_explanation:
            'Using `set(nums)` removes duplicates cleanly so `[10, 20, 20, 8]` becomes `{8, 10, 20}`, and sorting descending puts the second largest at index `1`.',
          hints: [
            'Convert `nums` to a `set` first to remove duplicate maximums.',
            'Check `if len(unique) < 2: return None`.',
          ],
          xp_reward: 60,
          test_cases: [
            {
              id: 'ps-edge-1-tc1',
              label: 'Prints 10 and -5',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '10\n-5',
            },
            {
              id: 'ps-edge-1-tc2',
              label: 'Handles duplicates and single-value arrays',
              test_type: 'python_assert',
              input_data: '',
              expected_output:
                'assert second_largest([5, 5, 5]) is None and second_largest([]) is None and second_largest([1, 2]) == 1',
            },
          ],
        },
      },
    ],
  },

  {
    slug: 'html-css-web',
    title: 'HTML & CSS Web Foundations',
    subtitle: 'Build accessible, responsive web layouts with semantic HTML5 and modern CSS',
    description:
      'Design real web interfaces in an isolated live browser preview sandbox. Learn semantic HTML landmarks, Flexbox alignment, and responsive component styling.',
    category: 'Web Development',
    difficulty: 'beginner',
    status: 'published',
    estimated_hours: 6,
    xp_reward: 260,
    prerequisites: [],
    learning_objectives: [
      'Structure accessible pages using semantic HTML5 elements',
      'Control spacing, borders, and typography with the CSS box model',
      'Align responsive card grids with Flexbox',
    ],
    completion_criteria: 'Complete all 3 HTML & CSS interactive sandbox lessons.',
    primary_language: 'html',
    included_projects: ['personal-portfolio-website', 'todo-application'],
    theory_topics: [
      {
        title: '1. HTML5 Document Anatomy & Semantic Landmarks',
        summary: 'Structure webpages meaningfully for browsers, SEO, and screen readers.',
        key_points: [
          'Every HTML document starts with `<!DOCTYPE html>`, `<html>`, `<head>`, and `<body>`.',
          'Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`) instead of generic `<div>` everywhere.',
          'Maintain strict heading hierarchy (`<h1>` once per page, followed by `<h2>`, `<h3>`).',
        ],
      },
      {
        title: '2. CSS Box Model, Colors & Responsive Flexbox',
        summary: 'Control spacing, alignment, and mobile responsiveness without horizontal overflow.',
        key_points: [
          'Every element is a box: `content -> padding -> border -> margin`.',
          'Use `display: flex; flex-wrap: wrap; gap: 16px;` for responsive multi-card rows.',
          'Keep readable text contrast against dark and light surfaces.',
        ],
        code_snippet: '.grid { display: flex; flex-wrap: wrap; gap: 16px; }\n.card { flex: 1 1 220px; padding: 16px; }',
        snippet_language: 'css',
      },
    ],
    modules: [
      {
        slug: 'html-css-core',
        title: 'Module 1: Semantic HTML & Modern CSS',
        description: 'Structure, styling, and Flexbox layout.',
        sort_order: 1,
      },
    ],
    lessons: [
      {
        slug: 'semantic-html-cards',
        module_slug: 'html-css-core',
        title: 'Semantic HTML5 & Campus Profile Card',
        concept_summary: 'Use meaningful tags like <main>, <article>, <header>, and <h1>–<h3>.',
        content_markdown: `### Meaningful Markup
Screen readers and search engines rely on semantic elements:
- \`<main>\` marks the primary content
- \`<article>\` wraps a self-contained card
- \`<header>\` groups titles and metadata

Avoid using generic \`<div>\` tags when a semantic element fits.`,
        example_code: `<main>
  <article>
    <header>
      <h1>Amrita Sai Robotics Club</h1>
      <p>Open Lab Every Friday</p>
    </header>
  </article>
</main>`,
        example_explanation:
          'Wrapping the card in `<main>` and `<article>` makes the page outline clear for assistive technologies.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 1,
        exercise: {
          id: 'html-sem-1',
          title: 'Create a Semantic Student Card',
          prompt_markdown: `Build a semantic HTML snippet inside \`<main>\` containing:
- An \`<article>\` element
- An \`<h1>\` with your project or club title
- A \`<p>\` describing what you are learning
- A \`<button>\` labeled \`Join Session\``,
          language: 'html',
          starter_code: `<main>
  <!-- Add an article with h1, p, and button -->
  
</main>
`,
          solution_code: `<main style="font-family: system-ui; padding: 24px; background: #0f172a; color: #f8fafc;">
  <article style="padding: 20px; border-radius: 12px; background: #1e293b; border: 1px solid #334155;">
    <h1>Amrita Sai AI Guild</h1>
    <p>Building interactive Python and web projects every week.</p>
    <button style="padding: 8px 16px; border-radius: 8px; background: #6366f1; color: white; border: none;">Join Session</button>
  </article>
</main>`,
          solution_explanation:
            'Combines `<main>`, `<article>`, `<h1>`, `<p>`, and `<button>` with clean inline styles.',
          hints: [
            'Make sure you include `<main>`, `<article>`, `<h1>`, `<p>`, and `<button>Join Session</button>`.',
          ],
          xp_reward: 45,
          test_cases: [
            {
              id: 'html-sem-1-tc1',
              label: 'Includes <main> and <article>',
              test_type: 'html_contains',
              input_data: '',
              expected_output: '<main|<article',
            },
            {
              id: 'html-sem-1-tc2',
              label: 'Includes <h1>, <p>, and Join Session button',
              test_type: 'html_contains',
              input_data: '',
              expected_output: '<h1|<p|Join Session',
            },
          ],
        },
      },
      {
        slug: 'css-flexbox-layout',
        module_slug: 'html-css-core',
        title: 'Responsive Flexbox Layouts',
        concept_summary: 'Arrange cards in flexible rows that wrap cleanly on smaller screens.',
        content_markdown: `### Flexbox in 3 Properties
Apply these to a parent container:
\`\`\`css
.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
\`\`\`
Children automatically align side-by-side and wrap neatly on phones.`,
        example_code: `<style>
  .row { display: flex; gap: 12px; flex-wrap: wrap; }
  .pill { padding: 10px 16px; background: #6366f1; color: #fff; border-radius: 8px; }
</style>
<div class="row">
  <span class="pill">Python</span>
  <span class="pill">SQL</span>
  <span class="pill">AI</span>
</div>`,
        example_explanation:
          '`display: flex` places items horizontally while `flex-wrap: wrap` prevents horizontal overflow on narrow viewports.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'html-flex-1',
          title: 'Build a 3-Card Skill Row',
          prompt_markdown: `Create a container with \`display: flex\` and \`gap\` inside \`<style>\`, containing 3 \`<div class="card">\` items inside \`<section class="skills">\`.`,
          language: 'html',
          starter_code: `<style>
  body { font-family: system-ui; background: #0f172a; color: #e2e8f0; padding: 20px; }
  .skills {
    /* Add display: flex, flex-wrap, and gap */
  }
  .card {
    background: #1e293b;
    padding: 16px;
    border-radius: 10px;
    border: 1px solid #334155;
    flex: 1 1 160px;
  }
</style>
<section class="skills">
  <div class="card">Python</div>
  <div class="card">Web Dev</div>
  <div class="card">AI Lab</div>
</section>
`,
          solution_code: `<style>
  body { font-family: system-ui; background: #0f172a; color: #e2e8f0; padding: 20px; }
  .skills {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  .card {
    background: #1e293b;
    padding: 16px;
    border-radius: 10px;
    border: 1px solid #334155;
    flex: 1 1 160px;
  }
</style>
<section class="skills">
  <div class="card">Python</div>
  <div class="card">Web Dev</div>
  <div class="card">AI Lab</div>
</section>`,
          solution_explanation:
            '`display: flex; flex-wrap: wrap; gap: 16px;` lays out the three `.card` panels cleanly and adapts to mobile.',
          hints: ['Add `display: flex;`, `flex-wrap: wrap;`, and `gap: 16px;` inside `.skills`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'html-flex-1-tc1',
              label: 'Uses display: flex and gap',
              test_type: 'html_contains',
              input_data: '',
              expected_output: 'display: flex|gap:',
            },
            {
              id: 'html-flex-1-tc2',
              label: 'Renders .skills container with cards',
              test_type: 'html_contains',
              input_data: '',
              expected_output: 'class="skills"|class="card"',
            },
          ],
        },
      },
    ],
  },

  {
    slug: 'javascript-programming',
    title: 'JavaScript Programming',
    subtitle: 'Write modern ES6+ JavaScript with arrow functions, arrays, and async logic',
    description:
      'Power interactive web applications using modern JavaScript. Execute code safely in an isolated Web Worker with instant console capture and unit test assertions.',
    category: 'Web Development',
    difficulty: 'beginner',
    status: 'published',
    estimated_hours: 7,
    xp_reward: 300,
    prerequisites: [],
    learning_objectives: [
      'Use const, let, template literals, and arrow functions',
      'Transform datasets cleanly with map, filter, and reduce',
      'Validate and process JSON-like object arrays',
    ],
    completion_criteria: 'Complete all JavaScript lessons and pass automated worker tests.',
    primary_language: 'javascript',
    included_projects: ['todo-application', 'weather-dashboard'],
    theory_topics: [
      {
        title: '1. Modern ES6+ Variables, Scope & Arrow Functions',
        summary: 'Write predictable JavaScript using `const`, `let`, template literals, and concise functions.',
        key_points: [
          'Default to `const`; use `let` only when a variable must be reassigned; avoid `var`.',
          'Template literals `` `Hello ${name}` `` interpolate expressions cleanly.',
          'Use `===` (strict equality) instead of `==` to avoid subtle type coercion bugs.',
        ],
      },
      {
        title: '2. Declarative Arrays (`map`, `filter`, `reduce`) & Immutability',
        summary: 'Transform collections cleanly without mutating original state.',
        key_points: [
          '`.filter()` selects matching items; `.map()` transforms each item; `.reduce()` aggregates into one value.',
          'Clone/update objects immutably with spread syntax `{ ...user, xp: user.xp + 10 }`.',
        ],
        code_snippet: 'const nums = [1, 2, 3, 4];\nconsole.log(nums.filter(n => n % 2 === 0).map(n => n * 10));',
        snippet_language: 'javascript',
      },
    ],
    modules: [
      {
        slug: 'js-es6-core',
        title: 'Module 1: Modern JS & Array Pipelines',
        description: 'Arrow functions, destructuring, and array transformations.',
        sort_order: 1,
      },
    ],
    lessons: [
      {
        slug: 'arrow-functions-and-arrays',
        module_slug: 'js-es6-core',
        title: 'Arrow Functions, Map & Filter',
        concept_summary: 'Transform arrays declaratively without mutating original data.',
        content_markdown: `### Declarative Array Pipelines
Modern JavaScript favors immutable array methods:
- \`.filter(fn)\` keeps elements where \`fn\` returns \`true\`
- \`.map(fn)\` transforms each element into a new value

\`\`\`js
const nums = [1, 2, 3, 4];
const doubledEvens = nums.filter((n) => n % 2 === 0).map((n) => n * 2);
// [4, 8]
\`\`\``,
        example_code: `const courses = [
  { name: "Python", xp: 350 },
  { name: "SQL", xp: 240 },
];
console.log(courses.map((c) => \`\${c.name}: \${c.xp} XP\`));`,
        example_explanation: '`.map()` turns each object into a formatted summary string.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 1,
        exercise: {
          id: 'js-arr-1',
          title: 'Active Student XP Total',
          prompt_markdown: `Write a function \`totalPassingXp(students)\` that takes an array of \`{ name, score, xp }\` objects, keeps only students with \`score >= 60\`, and returns the sum of their \`xp\`.

Log \`totalPassingXp([{name:"Riya",score:82,xp:100},{name:"Dev",score:45,xp:80},{name:"Sai",score:71,xp:150}])\`.`,
          language: 'javascript',
          starter_code: `function totalPassingXp(students) {
  // Filter score >= 60 and sum xp
  return 0;
}

const sample = [
  { name: "Riya", score: 82, xp: 100 },
  { name: "Dev", score: 45, xp: 80 },
  { name: "Sai", score: 71, xp: 150 },
];
console.log(totalPassingXp(sample));
`,
          solution_code: `function totalPassingXp(students) {
  return students
    .filter((s) => s.score >= 60)
    .reduce((sum, s) => sum + s.xp, 0);
}

const sample = [
  { name: "Riya", score: 82, xp: 100 },
  { name: "Dev", score: 45, xp: 80 },
  { name: "Sai", score: 71, xp: 150 },
];
console.log(totalPassingXp(sample));`,
          solution_explanation:
            '`.filter((s) => s.score >= 60)` excludes Dev (45), and `.reduce(...)` sums Riya (100) + Sai (150) = `250`.',
          hints: [
            'Chain `.filter((s) => s.score >= 60)` followed by `.reduce((sum, s) => sum + s.xp, 0)`.',
          ],
          xp_reward: 60,
          test_cases: [
            {
              id: 'js-arr-1-tc1',
              label: 'Logs 250',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '250',
            },
            {
              id: 'js-arr-1-tc2',
              label: 'Passes edge cases via JS assert',
              test_type: 'js_assert',
              input_data: '',
              expected_output:
                'if (totalPassingXp([]) !== 0 || totalPassingXp([{name:"A",score:60,xp:40}]) !== 40) throw new Error("Boundary failed");',
            },
          ],
        },
      },
      {
        slug: 'objects-and-destructuring',
        module_slug: 'js-es6-core',
        title: 'Objects, Destructuring & Spread',
        concept_summary: 'Extract fields cleanly and build updated copies of objects.',
        content_markdown: `### Clean Object Handling
Destructuring pulls properties directly into variables:
\`\`\`js
const { fullName, branch } = student;
\`\`\`
And the spread operator \`{ ...student, xp: student.xp + 50 }\` creates a new object without mutating the original.`,
        example_code: `const profile = { name: "Neha", branch: "CSE", xp: 120 };
const updated = { ...profile, xp: profile.xp + 50 };
console.log(updated.xp);`,
        example_explanation: '`updated` copies all fields of `profile` and overrides `xp` to `170`.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'js-obj-1',
          title: 'Award Bonus XP Immutably',
          prompt_markdown: `Write \`awardBonus(student, bonus)\` that returns a **new** object with \`xp\` increased by \`bonus\` (do not mutate the input object). Print the returned object's \`xp\`.`,
          language: 'javascript',
          starter_code: `function awardBonus(student, bonus) {
  // Return a new object with updated xp
  return student;
}

const s = { name: "Karthik", xp: 200 };
const next = awardBonus(s, 75);
console.log(next.xp);
`,
          solution_code: `function awardBonus(student, bonus) {
  return { ...student, xp: student.xp + bonus };
}

const s = { name: "Karthik", xp: 200 };
const next = awardBonus(s, 75);
console.log(next.xp);`,
          solution_explanation:
            'Using `{ ...student, xp: student.xp + bonus }` keeps the original `student` unchanged and returns a fresh object.',
          hints: ['Use object spread `{ ...student, xp: student.xp + bonus }`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'js-obj-1-tc1',
              label: 'Logs 275',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '275',
            },
            {
              id: 'js-obj-1-tc2',
              label: 'Does not mutate original object',
              test_type: 'js_assert',
              input_data: '',
              expected_output:
                'const orig = {name:"X",xp:10}; const res = awardBonus(orig, 25); if (orig.xp !== 10 || res.xp !== 35) throw new Error("Must not mutate input");',
            },
          ],
        },
      },
    ],
  },

  {
    slug: 'sql-fundamentals',
    title: 'SQL & Relational Databases',
    subtitle: 'Query real tables with SELECT, WHERE, GROUP BY, and JOIN inside SQLite WASM',
    description:
      'Practice real SQL queries in a local SQLite WebAssembly engine. Inspect query tables, aggregate branch performance, and join normalized student records.',
    category: 'Databases & Developer Tools',
    difficulty: 'beginner',
    status: 'published',
    estimated_hours: 6,
    xp_reward: 280,
    prerequisites: [],
    learning_objectives: [
      'Filter and sort records with SELECT, WHERE, and ORDER BY',
      'Summarize grouped records using COUNT, AVG, and GROUP BY',
      'Combine normalized tables with INNER JOIN',
    ],
    completion_criteria: 'Complete all 3 SQL query lessons against the campus database.',
    primary_language: 'sql',
    included_projects: ['expense-tracker'],
    theory_topics: [
      {
        title: '1. Relational Tables, Primary Keys & Foreign Keys',
        summary: 'Understand how data is organized into normalized tables with rows and typed columns.',
        key_points: [
          'Each table models an entity (e.g., `students`, `courses`) where each row has a unique Primary Key.',
          'Foreign keys link related tables without duplicating student names across every row.',
        ],
      },
      {
        title: '2. SQL Clause Execution Order & Aggregations',
        summary: 'Read and write queries in the exact order the database evaluates them.',
        key_points: [
          'Logical evaluation order: `FROM` -> `WHERE` -> `GROUP BY` -> `HAVING` -> `SELECT` -> `ORDER BY` -> `LIMIT`.',
          'Never concatenate untrusted user text into SQL strings—always use parameterized queries.',
        ],
        code_snippet: 'SELECT branch, COUNT(*) AS total, ROUND(AVG(xp), 1) AS avg_xp\nFROM students\nGROUP BY branch;',
        snippet_language: 'sql',
      },
    ],
    modules: [
      {
        slug: 'sql-queries',
        title: 'Module 1: Querying & Aggregating Data',
        description: 'SELECT, filtering, aggregation, and JOINs.',
        sort_order: 1,
      },
    ],
    lessons: [
      {
        slug: 'select-and-where',
        module_slug: 'sql-queries',
        title: 'SELECT, WHERE & ORDER BY',
        concept_summary: 'Retrieve specific columns and filter rows with conditions.',
        content_markdown: `### Querying Tables in SQL
Our campus SQLite sandbox comes pre-loaded with a \`students\` table (\`id\`, \`name\`, \`branch\`, \`year\`, \`xp\`).
\`\`\`sql
SELECT name, xp
FROM students
WHERE branch = 'CSE'
ORDER BY xp DESC;
\`\`\``,
        example_code: `SELECT name, branch, xp
FROM students
WHERE year >= 2
ORDER BY xp DESC;`,
        example_explanation:
          'Returns all 2nd, 3rd, and 4th year students sorted from highest XP to lowest.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 1,
        exercise: {
          id: 'sql-sel-1',
          title: 'Find High-XP CSE Students',
          prompt_markdown: `Write a SQL query that selects \`name\` and \`xp\` from \`students\` where \`branch = 'CSE'\` and \`xp >= 300\`, ordered by \`xp DESC\`.`,
          language: 'sql',
          starter_code: `-- Query students in CSE with xp >= 300
SELECT name, xp
FROM students
WHERE 1 = 1;
`,
          solution_code: `SELECT name, xp
FROM students
WHERE branch = 'CSE' AND xp >= 300
ORDER BY xp DESC;`,
          solution_explanation:
            '`WHERE branch = \'CSE\' AND xp >= 300` filters both conditions and `ORDER BY xp DESC` sorts highest first.',
          hints: [
            "Use `WHERE branch = 'CSE' AND xp >= 300`.",
            'Add `ORDER BY xp DESC;` at the end.',
          ],
          xp_reward: 50,
          test_cases: [
            {
              id: 'sql-sel-1-tc1',
              label: 'Returns 2 matching CSE students',
              test_type: 'sql_row_count',
              input_data: '',
              expected_output: '2',
            },
            {
              id: 'sql-sel-1-tc2',
              label: 'Includes Ananya and Vikram',
              test_type: 'sql_contains',
              input_data: '',
              expected_output: 'Ananya',
            },
          ],
        },
      },
      {
        slug: 'group-by-aggregations',
        module_slug: 'sql-queries',
        title: 'GROUP BY & Aggregate Functions',
        concept_summary: 'Compute counts and averages per branch using GROUP BY.',
        content_markdown: `### Summarizing Data
Aggregate functions collapse multiple rows into summary statistics:
- \`COUNT(*)\` counts rows in each group
- \`AVG(xp)\` computes average XP
- \`SUM(xp)\` totals XP per group`,
        example_code: `SELECT branch, COUNT(*) AS student_count, ROUND(AVG(xp), 1) AS avg_xp
FROM students
GROUP BY branch
ORDER BY avg_xp DESC;`,
        example_explanation:
          'Groups students by `branch` and calculates count and rounded average XP for each branch.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'sql-grp-1',
          title: 'Branch Student Summary',
          prompt_markdown: `Write a query returning \`branch\` and \`COUNT(*) AS total_students\` from \`students\`, grouped by \`branch\` and ordered by \`total_students DESC\`.`,
          language: 'sql',
          starter_code: `SELECT branch, COUNT(*) AS total_students
FROM students
-- Add GROUP BY and ORDER BY
;
`,
          solution_code: `SELECT branch, COUNT(*) AS total_students
FROM students
GROUP BY branch
ORDER BY total_students DESC;`,
          solution_explanation:
            '`GROUP BY branch` creates one summary row per department, and `ORDER BY total_students DESC` ranks largest first.',
          hints: ['Add `GROUP BY branch` before `ORDER BY total_students DESC`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'sql-grp-1-tc1',
              label: 'Returns 4 distinct branches',
              test_type: 'sql_row_count',
              input_data: '',
              expected_output: '4',
            },
            {
              id: 'sql-grp-1-tc2',
              label: 'Includes CSE-AIML group',
              test_type: 'sql_contains',
              input_data: '',
              expected_output: 'CSE-AIML',
            },
          ],
        },
      },
    ],
  },

  {
    slug: 'data-science-python',
    title: 'Data Science & ML Foundations',
    subtitle: 'Compute statistics, clean datasets, and implement core ML math in Python',
    description:
      'Build intuition for data science and machine learning by implementing descriptive statistics, normalization, and linear predictions directly in Python.',
    category: 'Data Science & Machine Learning',
    difficulty: 'intermediate',
    status: 'published',
    estimated_hours: 7,
    xp_reward: 320,
    prerequisites: ['python-programming'],
    learning_objectives: [
      'Compute mean, variance, and standard deviation from raw samples',
      'Apply min-max feature scaling for ML preprocessing',
      'Predict continuous targets with a linear regression model',
    ],
    completion_criteria: 'Complete all Data Science Python exercises.',
    primary_language: 'python',
    included_projects: ['data-analysis-notebook', 'house-price-prediction-model', 'spam-phishing-detection-model'],
    theory_topics: [
      {
        title: '1. Data Cleaning, Distributions & Summary Statistics',
        summary: 'Inspect messy datasets, handle missing values, and measure center and spread.',
        key_points: [
          'Mean is sensitive to extreme outliers; median is robust when data is skewed.',
          'Standard deviation measures how spread out values are around the mean.',
        ],
      },
      {
        title: '2. Feature Scaling & Train/Test Validation',
        summary: 'Prepare numerical features for ML models and prevent overfitting.',
        key_points: [
          'Min-Max scaling maps features into `[0, 1]`; guard against `max == min` division by zero.',
          'Always evaluate models on unseen test data—never judge generalization from training accuracy alone.',
        ],
      },
    ],
    modules: [
      {
        slug: 'ds-math-prep',
        title: 'Module 1: Statistics & Feature Scaling',
        description: 'Summary metrics and normalization for machine learning.',
        sort_order: 1,
      },
    ],
    lessons: [
      {
        slug: 'feature-normalization',
        module_slug: 'ds-math-prep',
        title: 'Min-Max Feature Normalization',
        concept_summary: 'Scale numerical features into [0, 1] so ML models train smoothly.',
        content_markdown: `### Why Scale Features?
When one column (like marks out of 100) has a much larger scale than another (like attendance 0–1), gradient-based ML models struggle. **Min-Max Normalization** maps every value $x$ to:
$$x_{scaled} = \\frac{x - x_{min}}{x_{max} - x_{min}}$$`,
        example_code: `def scale_value(x, lo, hi):
    return round((x - lo) / (hi - lo), 2)

print(scale_value(75, 50, 100))`,
        example_explanation: '`75` sits halfway between `50` and `100`, scaling to `0.5`.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 70,
        sort_order: 1,
        exercise: {
          id: 'ds-norm-1',
          title: 'Normalize a Feature Vector',
          prompt_markdown: `Implement \`min_max_scale(values)\` returning a list where each value is scaled to \`[0.0, 1.0]\` rounded to 2 decimals. If all values are identical (so \`max == min\`), return \`[0.0 for _ in values]\`.

Print \`min_max_scale([10, 20, 30, 50])\`.`,
          language: 'python',
          starter_code: `def min_max_scale(values):
    if not values:
        return []
    # Compute lo, hi, and scale each value
    return []

print(min_max_scale([10, 20, 30, 50]))
`,
          solution_code: `def min_max_scale(values):
    if not values:
        return []
    lo, hi = min(values), max(values)
    if hi == lo:
        return [0.0 for _ in values]
    return [round((v - lo) / (hi - lo), 2) for v in values]

print(min_max_scale([10, 20, 30, 50]))`,
          solution_explanation:
            'Checking `hi == lo` prevents ZeroDivisionError on constant columns; otherwise `(v - 10) / 40` produces `[0.0, 0.25, 0.5, 1.0]`.',
          hints: [
            'Check `if hi == lo:` before dividing by `(hi - lo)`.',
            'Use `round((v - lo) / (hi - lo), 2)`.',
          ],
          xp_reward: 70,
          test_cases: [
            {
              id: 'ds-norm-1-tc1',
              label: 'Outputs [0.0, 0.25, 0.5, 1.0]',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '[0.0, 0.25, 0.5, 1.0]',
            },
            {
              id: 'ds-norm-1-tc2',
              label: 'Handles constant lists safely',
              test_type: 'python_assert',
              input_data: '',
              expected_output:
                'assert min_max_scale([5, 5, 5]) == [0.0, 0.0, 0.0] and min_max_scale([]) == []',
            },
          ],
        },
      },
    ],
  },

  {
    slug: 'generative-ai-fundamentals',
    title: 'Generative AI & RAG Engineering',
    subtitle: 'Understand prompts, vector embeddings, cosine similarity, and RAG pipelines',
    description:
      'Go beyond hype and build the core mathematical and software building blocks of modern AI engineering: structured prompting, similarity search, and retrieval-augmented generation.',
    category: 'Generative AI & AI Engineering',
    difficulty: 'intermediate',
    status: 'published',
    estimated_hours: 6,
    xp_reward: 340,
    prerequisites: ['python-programming'],
    learning_objectives: [
      'Design deterministic, role-grounded prompts with clear output schemas',
      'Implement vector cosine similarity from scratch in Python',
      'Rank and retrieve relevant knowledge chunks for RAG',
    ],
    completion_criteria: 'Complete all Generative AI & RAG engineering exercises.',
    primary_language: 'python',
    included_projects: ['ai-study-assistant', 'rag-application', 'ai-agent-approved-tools'],
    theory_topics: [
      {
        title: '1. How LLMs, Tokens & Context Windows Work',
        summary: 'Understand next-token prediction, prompt structure, and why grounding matters.',
        key_points: [
          'LLMs process text as subword tokens (~4 characters per token in English).',
          'System instructions define role/constraints; user prompts provide the task and input.',
          'Never trust raw LLM outputs blindly—validate structured JSON and guard untrusted inputs.',
        ],
      },
      {
        title: '2. Embeddings, Cosine Similarity & RAG Architecture',
        summary: 'Ground LLM answers in your own documents via vector retrieval.',
        key_points: [
          'Split documents into overlapping chunks, embed them, and rank top-k chunks via cosine similarity.',
          'Attach retrieved excerpts as cited context so the model answers from verified sources.',
        ],
      },
    ],
    modules: [
      {
        slug: 'rag-mechanics',
        title: 'Module 1: Embeddings & Semantic Retrieval',
        description: 'Vector similarity and top-k chunk retrieval.',
        sort_order: 1,
      },
    ],
    lessons: [
      {
        slug: 'cosine-similarity-for-rag',
        module_slug: 'rag-mechanics',
        title: 'Cosine Similarity for Semantic Search',
        concept_summary: 'Measure how closely two embedding vectors align in direction.',
        content_markdown: `### How RAG Finds the Right Context
In a Retrieval-Augmented Generation (RAG) system, documents and user queries are converted into numerical vectors (embeddings). **Cosine similarity** measures the cosine of the angle between vectors $A$ and $B$:
$$\\text{similarity} = \\frac{A \\cdot B}{\\|A\\| \\|B\\|}$$
Values near \`1.0\` mean high semantic similarity.`,
        example_code: `import math

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

print(dot([1, 2], [3, 4]))`,
        example_explanation: '`zip(a, b)` pairs matching dimensions and sums their products (`1*3 + 2*4 = 11`).',
        difficulty: 'intermediate',
        estimated_minutes: 18,
        xp_reward: 80,
        sort_order: 1,
        exercise: {
          id: 'ai-cos-1',
          title: 'Implement Cosine Similarity',
          prompt_markdown: `Implement \`cosine_similarity(a, b)\` returning the cosine similarity rounded to 3 decimal places. If either vector has magnitude \`0\`, return \`0.0\`.

Print \`cosine_similarity([1, 0, 1], [1, 0, 1])\` and \`cosine_similarity([1, 0], [0, 1])\`.`,
          language: 'python',
          starter_code: `import math

def cosine_similarity(a, b):
    # Compute dot product and vector norms
    return 0.0

print(cosine_similarity([1, 0, 1], [1, 0, 1]))
print(cosine_similarity([1, 0], [0, 1]))
`,
          solution_code: `import math

def cosine_similarity(a, b):
    dot_prod = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return round(dot_prod / (norm_a * norm_b), 3)

print(cosine_similarity([1, 0, 1], [1, 0, 1]))
print(cosine_similarity([1, 0], [0, 1]))`,
          solution_explanation:
            'Identical directions produce `1.0`, while orthogonal vectors `[1, 0]` and `[0, 1]` produce `0.0`.',
          hints: [
            '`norm_a = math.sqrt(sum(x * x for x in a))`',
            'Return `0.0` if `norm_a == 0 or norm_b == 0` before dividing.',
          ],
          xp_reward: 80,
          test_cases: [
            {
              id: 'ai-cos-1-tc1',
              label: 'Prints 1.0 and 0.0',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '1.0\n0.0',
            },
          {
            id: 'ai-cos-1-tc2',
            label: 'Handles arbitrary vectors and zero vector',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert cosine_similarity([0, 0], [1, 2]) == 0.0 and cosine_similarity([1, 2], [2, 4]) == 1.0',
          },
        ],
      },
    },
  ],
},

{
  slug: 'data-structures-algorithms',
  title: 'Data Structures & Algorithms',
  subtitle: 'Master stacks, queues, two pointers, binary search, and complexity analysis',
  description:
    'Strengthen your interview and competitive programming skills with interactive Python implementations of stacks, balanced brackets, and binary search.',
  category: 'Programming Fundamentals',
  difficulty: 'intermediate',
  status: 'published',
  estimated_hours: 10,
  xp_reward: 400,
  prerequisites: ['python-programming', 'problem-solving-fundamentals'],
  learning_objectives: [
    'Analyze time and space complexity using Big-O notation',
    'Use stacks (LIFO) for matching brackets and expression parsing',
    'Locate targets in O(log n) time with binary search',
  ],
  completion_criteria: 'Pass all interactive DSA algorithm test suites.',
  primary_language: 'python',
  included_projects: ['student-management-system', 'ai-agent-approved-tools'],
  theory_topics: [
    {
      title: '1. Time & Space Complexity (Big-O Notation)',
      summary: 'Measure how an algorithm’s runtime and memory scale as input size n grows.',
      key_points: [
        'O(1) constant lookup (dict/array index) beats O(n) linear scan and O(n²) nested loops.',
        'O(log n) algorithms like Binary Search halve the remaining search space every step.',
      ],
    },
    {
      title: '2. Stacks, Queues & Binary Search Patterns',
      summary: 'Select the right linear structure for parsing, scheduling, and fast search.',
      key_points: [
        'Stacks (LIFO: push/pop at the end) solve balanced brackets, undo history, and DFS.',
        'Binary Search requires a sorted sequence and careful `left <= right` loop bounds.',
      ],
    },
  ],
  modules: [
    {
      slug: 'dsa-linear-search',
      title: 'Module 1: Stacks & Binary Search',
      description: 'Core algorithmic patterns for technical interviews.',
      sort_order: 1,
    },
  ],
  lessons: [
    {
      slug: 'valid-parentheses-stack',
      module_slug: 'dsa-linear-search',
      title: 'Stacks & Balanced Brackets',
      concept_summary: 'Validate nested delimiters in O(n) time using a LIFO stack.',
      content_markdown: `### Last-In, First-Out (LIFO)
A **stack** pushes opening brackets (\`(\`, \`[\`, \`{\`) onto the top and pops whenever a matching closing bracket arrives. If the stack is empty at the end and every closer matched the top opener, the string is balanced.`,
      example_code: `stack = []
for ch in "([])":
    if ch in "([":
        stack.append(ch)
    else:
        stack.pop()
print("Balanced:", len(stack) == 0)`,
      example_explanation: 'Each closer cancels the most recent opener on the stack.',
      difficulty: 'intermediate',
      estimated_minutes: 18,
      xp_reward: 80,
      sort_order: 1,
      exercise: {
        id: 'dsa-stack-1',
        title: 'Check Balanced Brackets',
        prompt_markdown: `Write \`is_balanced(s)\` returning \`True\` if brackets \`()\`, \`[]\`, \`{}\` in \`s\` are properly nested and balanced, otherwise \`False\`.

Print \`is_balanced("({[]})")\` and \`is_balanced("([)]")\`.`,
        language: 'python',
        starter_code: `def is_balanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    # Implement stack check
    return False

print(is_balanced("({[]})"))
print(is_balanced("([)]"))
`,
        solution_code: `def is_balanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()
    return len(stack) == 0

print(is_balanced("({[]})"))
print(is_balanced("([)]"))`,
        solution_explanation:
          'When encountering a closer, we verify `stack` is non-empty and its top equals `pairs[ch]` before popping.',
        hints: [
          'Check `if not stack or stack[-1] != pairs[ch]: return False`.',
          'Return `len(stack) == 0` at the end.',
        ],
        xp_reward: 80,
        test_cases: [
          {
            id: 'dsa-stack-1-tc1',
            label: 'Prints True and False',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'True\nFalse',
          },
          {
            id: 'dsa-stack-1-tc2',
            label: 'Handles empty string and unmatched closer',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert is_balanced("") is True and is_balanced("]") is False and is_balanced("([]{})") is True',
          },
        ],
      },
    },
    {
      slug: 'binary-search-pattern',
      module_slug: 'dsa-linear-search',
      title: 'Binary Search in O(log n)',
      concept_summary: 'Halve a sorted search space at every step instead of scanning linearly.',
      content_markdown: `### Divide & Conquer on Sorted Arrays
Instead of checking every element ($O(n)$), compare \`target\` with \`nums[mid]\`. Discard half the array each iteration.`,
      example_code: `nums = [2, 5, 8, 12, 16, 23]
print("Mid index:", len(nums) // 2, "Value:", nums[len(nums) // 2])`,
      example_explanation: 'Picking `mid = (left + right) // 2` splits the remaining interval evenly.',
      difficulty: 'intermediate',
      estimated_minutes: 18,
      xp_reward: 80,
      sort_order: 2,
      exercise: {
        id: 'dsa-bsearch-1',
        title: 'Implement Binary Search',
        prompt_markdown: `Write \`binary_search(nums, target)\` that returns the index of \`target\` in sorted list \`nums\`, or \`-1\` if not found.

Print \`binary_search([3, 7, 11, 18, 25], 18)\` and \`binary_search([3, 7, 11, 18, 25], 9)\`.`,
        language: 'python',
        starter_code: `def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        # Compute mid and adjust bounds
        break
    return -1

print(binary_search([3, 7, 11, 18, 25], 18))
print(binary_search([3, 7, 11, 18, 25], 9))
`,
        solution_code: `def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

print(binary_search([3, 7, 11, 18, 25], 18))
print(binary_search([3, 7, 11, 18, 25], 9))`,
        solution_explanation:
          'When `nums[mid] < target`, move `left = mid + 1`; when greater, move `right = mid - 1`.',
        hints: ['Use `while left <= right:` and update `left = mid + 1` or `right = mid - 1`.'],
        xp_reward: 80,
        test_cases: [
          {
            id: 'dsa-bsearch-1-tc1',
            label: 'Prints 3 and -1',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: '3\n-1',
          },
          {
            id: 'dsa-bsearch-1-tc2',
            label: 'Works on empty and 1-element lists',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert binary_search([], 5) == -1 and binary_search([4], 4) == 0 and binary_search([1, 2, 3], 1) == 0',
          },
        ],
      },
    },
  ],
},
];
