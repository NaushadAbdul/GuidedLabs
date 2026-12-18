import type {
  CourseModuleDefinition,
  CourseTheoryTopic,
  LessonDefinition,
} from '@/types/database';

export interface CourseSyllabusSupplement {
  theory_topics: CourseTheoryTopic[];
  modules: CourseModuleDefinition[];
  additional_lessons: LessonDefinition[];
}

export const COURSE_SYLLABI_A: Record<string, CourseSyllabusSupplement> = {
  'problem-solving-fundamentals': {
    theory_topics: [
      {
        title: '1. Breaking Problems into Input → Process → Output',
        summary: 'Convert word problems into concrete test cases and edge constraints before coding.',
        key_points: [
          'Check empty lists, duplicates, negative values, and single-element bounds first.',
          'Trace small examples on paper before translating steps into Python.',
        ],
      },
      {
        title: '2. Frequency Maps & Hash-Based Counting',
        summary: 'Replace O(n²) nested loops with single-pass dictionary counting.',
        key_points: [
          'Use `counts[x] = counts.get(x, 0) + 1` to tally items in O(n) time.',
          'Preserves original traversal order when searching for first unique items.',
        ],
        code_snippet: 'counts = {}\nfor ch in "abca":\n    counts[ch] = counts.get(ch, 0) + 1',
        snippet_language: 'python',
      },
      {
        title: '3. Two-Pointer & Sliding-Window Thinking',
        summary: 'Scan sorted arrays and contiguous subarrays without redundant slices.',
        key_points: [
          'Move `left` and `right` pointers inward on sorted sequences in O(n) time.',
          'Reuse window sums by adding the incoming element and subtracting the outgoing element.',
        ],
      },
      {
        title: '4. Dry-Run Verification & Boundary Debugging',
        summary: 'Catch off-by-one (`range(len(a)-1)`) and integer overflow or division bugs early.',
        key_points: [
          'Separate pure logic functions from `print()` output so functions remain easy to test.',
          'Assert expected invariants on minimal and maximal cases.',
        ],
      },
    ],
    modules: [
      {
        slug: 'algorithmic-patterns',
        title: 'Module 1: Frequency Maps & Boundary Cases',
        description: 'Counters, invariants, and defensive edge-case checks.',
        sort_order: 1,
      },
      {
        slug: 'ps-two-pointers',
        title: 'Module 2: Two Pointers & Pair Searching',
        description: 'Linear scans over ordered collections without nested loops.',
        sort_order: 2,
      },
      {
        slug: 'ps-sliding-window',
        title: 'Module 3: Sliding Windows & Cumulative Logic',
        description: 'Fixed-width subarray analysis and step-by-step tracing.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'two-pointer-palindrome-check',
        module_slug: 'ps-two-pointers',
        title: 'Two-Pointer Sequence Verification',
        concept_summary: 'Verify symmetry in O(n) time and O(1) extra space using inward pointers.',
        content_markdown:
          '### Inward Pointers\nCompare `s[left]` and `s[right]` while moving both indices toward the center.',
        example_code: 's = "level"\nprint(s[0] == s[-1])',
        example_explanation: 'Left index starts at `0`, right index starts at `len(s) - 1`.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 3,
        exercise: {
          id: 'ps-tp-1',
          title: 'Two-Pointer Palindrome Checker',
          prompt_markdown:
            'Implement `is_palindrome(text)` ignoring case and check `"Racecar"` and `"Amrita"`.',
          language: 'python',
          starter_code:
            'def is_palindrome(text):\n    s = text.lower()\n    return False\n\nprint(is_palindrome("Racecar"), is_palindrome("Amrita"))\n',
          solution_code:
            'def is_palindrome(text):\n    s = text.lower()\n    l, r = 0, len(s) - 1\n    while l < r:\n        if s[l] != s[r]:\n            return False\n        l += 1\n        r -= 1\n    return True\n\nprint(is_palindrome("Racecar"), is_palindrome("Amrita"))\n',
          solution_explanation: 'Converging pointers verify symmetry without allocating a reversed copy.',
          hints: ['Move `l += 1` and `r -= 1` inside `while l < r:`.'],
          xp_reward: 50,
          test_cases: [
            {
              id: 'ps-tp-tc1',
              label: 'Prints True False',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'True False',
            },
          ],
        },
      },
      {
        slug: 'fixed-window-max-sum',
        module_slug: 'ps-sliding-window',
        title: 'Fixed-Size Sliding Window Sum',
        concept_summary: 'Maintain a running window sum cleanly instead of summing slices repeatedly.',
        content_markdown:
          '### Reusable Window State\nSubtract `nums[i - k]` and add `nums[i]` as the window slides right by one step.',
        example_code: 'nums = [2, 5, 1, 8]\nprint(sum(nums[:2]))',
        example_explanation: 'Initializes the first window of size `k = 2`.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 4,
        exercise: {
          id: 'ps-sw-1',
          title: 'Maximum Sum of Subarray of Size K',
          prompt_markdown:
            'Implement `max_window_sum(nums, k)` and print `max_window_sum([2, 1, 5, 1, 3, 2], 3)`.',
          language: 'python',
          starter_code:
            'def max_window_sum(nums, k):\n    return 0\n\nprint(max_window_sum([2, 1, 5, 1, 3, 2], 3))\n',
          solution_code:
            'def max_window_sum(nums, k):\n    curr = sum(nums[:k])\n    best = curr\n    for i in range(k, len(nums)):\n        curr += nums[i] - nums[i - k]\n        if curr > best:\n            best = curr\n    return best\n\nprint(max_window_sum([2, 1, 5, 1, 3, 2], 3))\n',
          solution_explanation: 'Window `[5, 1, 3]` yields the maximum sum `9`.',
          hints: ['Update `curr += nums[i] - nums[i - k]`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'ps-sw-tc1',
              label: 'Outputs 9',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '9',
            },
          ],
        },
      },
    ],
  },

  'html-css-web': {
    theory_topics: [
      {
        title: '1. HTML5 Document Anatomy & Semantic Landmarks',
        summary: 'Use `<header>`, `<main>`, `<section>`, `<article>`, and `<footer>` for clarity and accessibility.',
        key_points: [
          'Maintain strict heading order (`h1` once, followed by `h2` and `h3`).',
          'Provide `alt` text on images and `<label for="...">` for form inputs.',
        ],
        code_snippet: '<main>\n  <article><h2>Course Card</h2><p>Accessible HTML5 markup.</p></article>\n</main>',
        snippet_language: 'html',
      },
      {
        title: '2. CSS Box Model, Selectors & Spacing',
        summary: 'Understand content, `padding`, `border`, `margin`, and `box-sizing: border-box`.',
        key_points: [
          '`padding` creates space inside borders; `margin` separates neighboring elements.',
          'Specificity orders inline > `#id` > `.class` > `element` selectors.',
        ],
      },
      {
        title: '3. Responsive Flexbox & CSS Grid Systems',
        summary: 'Compose clean horizontal navigation bars, adaptive card grids, and mobile stacks.',
        key_points: [
          '`display: flex; gap: 16px; flex-wrap: wrap;` adapts cleanly across screen widths.',
          '`grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))` builds mobile-first grids.',
        ],
      },
      {
        title: '4. Forms, Typography Hierarchy & Accessible Contrast',
        summary: 'Design readable line lengths, crisp focus rings, and AA-compliant color contrast.',
        key_points: [
          'Keep body text readable (`15–17px`, `line-height: 1.6`).',
          'Preserve visible `:focus-visible` indicators for keyboard navigation.',
        ],
      },
    ],
    modules: [
      {
        slug: 'html-css-core',
        title: 'Module 1: Semantic HTML & Responsive Layouts',
        description: 'Document structure, CSS Box Model, and Flexbox alignment.',
        sort_order: 1,
      },
      {
        slug: 'html-css-grid',
        title: 'Module 2: CSS Grid & Adaptive Design',
        description: 'Multi-column grids and clean card typography.',
        sort_order: 2,
      },
      {
        slug: 'html-css-forms',
        title: 'Module 3: Accessible Forms & Interactive States',
        description: 'Labels, buttons, focus states, and academic form design.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'css-grid-course-board',
        module_slug: 'html-css-grid',
        title: 'CSS Grid Academic Course Board',
        concept_summary: 'Arrange course modules cleanly using two-dimensional CSS Grid rows and columns.',
        content_markdown:
          '### Two-Dimensional Layout\nSet `display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;` to align panels cleanly.',
        example_code: '<section style="display:grid;grid-template-columns:1fr 1fr;gap:12px;"><div>A</div><div>B</div></section>',
        example_explanation: 'Grid divides available width into two equal `1fr` columns.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 50,
        sort_order: 3,
        exercise: {
          id: 'web-grid-1',
          title: 'Build a 2-Column Syllabus Grid',
          prompt_markdown:
            'Render a `<section class="grid">` containing `<article>C</article>` and `<article>Python</article>` styled with `display: grid`.',
          language: 'html',
          starter_code:
            '<style>\n  .grid { display: block; gap: 12px; }\n</style>\n<section class="grid">\n  <article>C</article>\n</section>\n',
          solution_code:
            '<style>\n  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }\n  article { padding: 12px; border: 1px solid #dce4de; border-radius: 8px; }\n</style>\n<section class="grid">\n  <article>C</article>\n  <article>Python</article>\n</section>\n',
          solution_explanation: 'Applies `display: grid` with two `<article>` cards.',
          hints: ['Change `display: block;` to `display: grid;` and add the second `<article>`.'],
          xp_reward: 50,
          test_cases: [
            {
              id: 'web-grid-tc1',
              label: 'Uses display: grid and both cards',
              test_type: 'html_contains',
              input_data: '',
              expected_output: 'display: grid',
            },
          ],
        },
      },
      {
        slug: 'accessible-student-form',
        module_slug: 'html-css-forms',
        title: 'Accessible Form Labels & Submit Button',
        concept_summary: 'Connect every `<label>` with `for` and input `id` for screen-reader usability.',
        content_markdown:
          '### Accessible Forms\nExplicit `<label for="roll">Roll Number</label>` improves click targets and assistive technology.',
        example_code: '<form><label for="name">Name</label><input id="name" type="text" /></form>',
        example_explanation: 'Matching `for` and `id` associates the label with the text input.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 55,
        sort_order: 4,
        exercise: {
          id: 'web-form-1',
          title: 'Create an Accessible Roll Input Form',
          prompt_markdown:
            'Build a `<form>` containing `<label for="roll">Roll Number</label>`, `<input id="roll" required />`, and `<button type="submit">Register</button>`.',
          language: 'html',
          starter_code: '<form>\n  <!-- Add label, input#roll, and submit button -->\n</form>\n',
          solution_code:
            '<form>\n  <label for="roll">Roll Number</label>\n  <input id="roll" type="text" required />\n  <button type="submit">Register</button>\n</form>\n',
          solution_explanation: 'Provides accessible labeling, required attribute, and semantic submit button.',
          hints: ['Include `for="roll"` and `id="roll"`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'web-form-tc1',
              label: 'Includes label for roll and button',
              test_type: 'html_contains',
              input_data: '',
              expected_output: 'for="roll"',
            },
          ],
        },
      },
    ],
  },

  'javascript-programming': {
    theory_topics: [
      {
        title: '1. Modern ES6+ Variables, Scope & Closures',
        summary: 'Understand block scope (`const`/`let`), lexical closures, and `===` strict equality.',
        key_points: [
          'Default to `const`; use `let` only when reassignment is required.',
          'Closures let inner functions retain access to outer function state.',
        ],
        code_snippet: 'const makeAdder = (n) => (x) => n + x;\nconsole.log(makeAdder(10)(5));',
        snippet_language: 'javascript',
      },
      {
        title: '2. Declarative Array Pipelines (`map`, `filter`, `reduce`)',
        summary: 'Transform and aggregate student arrays cleanly without mutating originals.',
        key_points: [
          '`filter` picks matching elements; `map` transforms each item; `reduce` computes totals.',
          'Immutable updates (`[...arr, item]`, `{ ...obj, key: val }`) prevent UI side effects.',
        ],
      },
      {
        title: '3. Objects, Destructuring & Optional Chaining',
        summary: 'Extract nested API response fields safely using `?.` and `??` nullish coalescing.',
        key_points: [
          '`const { name, xp = 0 } = student;` assigns defaults cleanly.',
          '`profile?.branch ?? "CSE"` guards missing properties gracefully.',
        ],
      },
      {
        title: '4. Asynchronous JavaScript, Promises & `async/await`',
        summary: 'Coordinate non-blocking API calls, JSON parsing, and `try/catch` error handling.',
        key_points: [
          '`await fetch(url)` yields control until network resolution.',
          'Always check `if (!res.ok)` before reading JSON payloads.',
        ],
      },
    ],
    modules: [
      {
        slug: 'js-es6-core',
        title: 'Module 1: Modern ES6+ Variables, Arrays & Objects',
        description: 'Immutable array pipelines, destructuring, and scope.',
        sort_order: 1,
      },
      {
        slug: 'js-closures-functions',
        title: 'Module 2: Closures & Higher-Order Functions',
        description: 'Function factories, callbacks, and grouping logic.',
        sort_order: 2,
      },
      {
        slug: 'js-async-validation',
        title: 'Module 3: Defensive Data Validation & Promises',
        description: 'Safe API response parsing and error guards.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'closures-xp-multiplier',
        module_slug: 'js-closures-functions',
        title: 'Closures & Configurable Calculators',
        concept_summary: 'Return specialized functions that capture configuration variables cleanly.',
        content_markdown:
          '### Lexical Closures\nA function returned from an outer function remembers outer parameters even after the outer call finishes.',
        example_code:
          'function makeMultiplier(factor) {\n  return (val) => val * factor;\n}\nconsole.log(makeMultiplier(3)(10));',
        example_explanation: 'Captures `factor = 3` cleanly inside the returned arrow function.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 55,
        sort_order: 3,
        exercise: {
          id: 'js-clos-1',
          title: 'Build a Score Scaler Closure',
          prompt_markdown:
            'Write `makeScaler(bonus)` returning a function `(score) => score + bonus`. Log `makeScaler(5)(82)`.',
          language: 'javascript',
          starter_code:
            'function makeScaler(bonus) {\n  // return inner arrow function\n}\nconsole.log(makeScaler(5)(82));\n',
          solution_code:
            'function makeScaler(bonus) {\n  return (score) => score + bonus;\n}\nconsole.log(makeScaler(5)(82));\n',
          solution_explanation: 'Captures `bonus` via closure and outputs `87`.',
          hints: ['Return `(score) => score + bonus;` from `makeScaler`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'js-clos-tc1',
              label: 'Outputs 87',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '87',
            },
          ],
        },
      },
      {
        slug: 'promise-chain-validation',
        module_slug: 'js-async-validation',
        title: 'Safe JSON Payload Extraction & Guards',
        concept_summary: 'Handle missing fields with optional chaining (`?.`) and fallback values (`??`).',
        content_markdown:
          '### Nullish Coalescing\nUse `obj?.user?.branch ?? "Unassigned"` instead of `||` so valid `0` values are preserved.',
        example_code: 'const payload = { user: { xp: 0 } };\nconsole.log(payload.user?.xp ?? 10);',
        example_explanation: '`??` keeps `0` because `0` is neither `null` nor `undefined`.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 4,
        exercise: {
          id: 'js-guard-1',
          title: 'Safely Read Nested Student Profile',
          prompt_markdown:
            'Implement `getBranch(res)` returning `res?.student?.branch ?? "General"` and print results for `{ student: { branch: "CSE" } }` and `{}`.',
          language: 'javascript',
          starter_code:
            'const getBranch = (res) => {\n  return "General";\n};\nconsole.log(getBranch({ student: { branch: "CSE" } }), getBranch({}));\n',
          solution_code:
            'const getBranch = (res) => res?.student?.branch ?? "General";\nconsole.log(getBranch({ student: { branch: "CSE" } }), getBranch({}));\n',
          solution_explanation: 'Returns `"CSE General"` without throwing TypeErrors on `{}`.',
          hints: ['Combine optional chaining `res?.student?.branch` with `?? "General"`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'js-guard-tc1',
              label: 'Outputs CSE General',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'CSE General',
            },
          ],
        },
      },
    ],
  },

  'sql-fundamentals': {
    theory_topics: [
      {
        title: '1. Relational Tables, Primary Keys & Foreign Keys',
        summary: 'Model entities as normalized rows with unique primary keys and foreign key references.',
        key_points: [
          '`PRIMARY KEY` uniquely identifies every row; `NOT NULL` prevents empty required attributes.',
          'Foreign keys enforce valid parent-child links across tables.',
        ],
        code_snippet: 'CREATE TABLE students (roll_no TEXT PRIMARY KEY, name TEXT NOT NULL, branch TEXT);',
        snippet_language: 'sql',
      },
      {
        title: '2. SELECT, Filtering (`WHERE`), Sorting (`ORDER BY`) & Limits',
        summary: 'Retrieve exact slices of table data cleanly and deterministically.',
        key_points: [
          'Logical order: `FROM` → `WHERE` → `SELECT` → `ORDER BY` → `LIMIT`.',
          'Use `AND`, `OR`, `IN (...)`, and `LIKE` inside `WHERE`.',
        ],
      },
      {
        title: '3. Aggregate Functions, `GROUP BY` & `HAVING`',
        summary: 'Compute department counts, sums, and averages across grouped records.',
        key_points: [
          '`WHERE` filters rows BEFORE grouping; `HAVING` filters groups AFTER aggregation.',
          '`COUNT(*)`, `AVG(col)`, `MAX(col)`, `SUM(col)` summarize grouped rows.',
        ],
      },
      {
        title: '4. Multi-Table `JOIN`s, Subqueries & Constraints',
        summary: 'Combine related tables cleanly with `INNER JOIN` and `LEFT JOIN`.',
        key_points: [
          '`INNER JOIN` keeps matching rows across both tables.',
          '`LEFT JOIN` preserves unmatched left-table rows with `NULL` right columns.',
        ],
      },
    ],
    modules: [
      {
        slug: 'sql-queries',
        title: 'Module 1: SELECT, Filtering & Sorting',
        description: 'Core read queries, conditional predicates, and sorting.',
        sort_order: 1,
      },
      {
        slug: 'sql-joins-relations',
        title: 'Module 2: Multi-Table JOINs & Relationships',
        description: 'Combining normalized student and enrollment records.',
        sort_order: 2,
      },
      {
        slug: 'sql-ddl-constraints',
        title: 'Module 3: Schema Design, Constraints & DML',
        description: 'CREATE TABLE, INSERT, UPDATE, and PRIMARY KEY rules.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'inner-join-enrollments',
        module_slug: 'sql-joins-relations',
        title: 'Combining Tables with INNER JOIN',
        concept_summary: 'Join `students` and `enrollments` on shared IDs without duplicating student rows.',
        content_markdown:
          '### Relational Joins\n`SELECT s.name, c.course FROM students s INNER JOIN enrollments c ON s.id = c.student_id;` connects normalized tables.',
        example_code:
          'CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT);\nINSERT INTO courses VALUES (1, "Python");\nSELECT title FROM courses;',
        example_explanation: 'Defines and queries a normalized table in SQLite.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'sql-join-1',
          title: 'Join Students with Courses',
          prompt_markdown:
            'Query student `name` paired with course `title` by joining `enrollments` onto `students` using `id`. Return sorted by `name` ascending.',
          language: 'sql',
          starter_code:
            'CREATE TABLE stu (id INTEGER PRIMARY KEY, name TEXT);\nCREATE TABLE enr (student_id INTEGER, title TEXT);\nINSERT INTO stu VALUES (1, "Ananya"), (2, "Rohan");\nINSERT INTO enr VALUES (1, "C Programming"), (2, "SQL");\n-- Write JOIN query below\n',
          solution_code:
            'CREATE TABLE stu (id INTEGER PRIMARY KEY, name TEXT);\nCREATE TABLE enr (student_id INTEGER, title TEXT);\nINSERT INTO stu VALUES (1, "Ananya"), (2, "Rohan");\nINSERT INTO enr VALUES (1, "C Programming"), (2, "SQL");\nSELECT stu.name, enr.title FROM stu INNER JOIN enr ON stu.id = enr.student_id ORDER BY stu.name ASC;\n',
          solution_explanation: 'Joins both tables on `stu.id = enr.student_id`.',
          hints: ['Use `INNER JOIN enr ON stu.id = enr.student_id`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'sql-join-tc1',
              label: 'Returns 2 joined rows',
              test_type: 'sql_row_count',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
      {
        slug: 'ddl-insert-and-update',
        module_slug: 'sql-ddl-constraints',
        title: 'Creating Tables, Inserting & Filtering Records',
        concept_summary: 'Create normalized schemas with `PRIMARY KEY` and query updated rows.',
        content_markdown:
          '### Data Manipulation\nUse `INSERT INTO ... VALUES ...` and `UPDATE table SET col = val WHERE ...` with explicit `WHERE` clauses.',
        example_code:
          'CREATE TABLE labs (id INT PRIMARY KEY, topic TEXT);\nINSERT INTO labs VALUES (1, "Joins");\nSELECT * FROM labs;',
        example_explanation: 'Inserts one verified record into `labs`.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 55,
        sort_order: 4,
        exercise: {
          id: 'sql-ddl-1',
          title: 'Create and Query an Exam Scores Table',
          prompt_markdown:
            'Create `scores(roll TEXT PRIMARY KEY, marks INT)`, insert 3 rows, update one score, and `SELECT * FROM scores WHERE marks >= 80;` returning 2 rows.',
          language: 'sql',
          starter_code:
            'CREATE TABLE scores (roll TEXT PRIMARY KEY, marks INT);\nINSERT INTO scores VALUES ("R1", 72), ("R2", 88), ("R3", 91);\n-- Optional update, then SELECT marks >= 80\n',
          solution_code:
            'CREATE TABLE scores (roll TEXT PRIMARY KEY, marks INT);\nINSERT INTO scores VALUES ("R1", 72), ("R2", 88), ("R3", 91);\nSELECT * FROM scores WHERE marks >= 80 ORDER BY marks DESC;\n',
          solution_explanation: 'Selects rows `R3` (91) and `R2` (88).',
          hints: ['Filter with `WHERE marks >= 80`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'sql-ddl-tc1',
              label: 'Returns 2 high-scoring rows',
              test_type: 'sql_row_count',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
    ],
  },

  'data-structures-algorithms': {
    theory_topics: [
      {
        title: '1. Asymptotic Complexity (Big-O Time & Space)',
        summary: 'Compare O(1), O(log n), O(n), O(n log n), and O(n²) growth cleanly.',
        key_points: [
          'Hash-map lookup runs in O(1) average time; Binary Search runs in O(log n).',
          'Always verify auxiliary memory vs in-place space tradeoffs.',
        ],
      },
      {
        title: '2. Stacks, Queues & Linked Lists',
        summary: 'Apply LIFO stacks for bracket validation and FIFO queues for breadth-first traversal.',
        key_points: [
          'Use `collections.deque` for O(1) queue `append`/`popleft`.',
          'Stacks track nested scopes, undo history, and balanced expressions.',
        ],
        code_snippet: 'stack = []\nstack.append("(")\nprint(stack.pop())',
        snippet_language: 'python',
      },
      {
        title: '3. Searching, Sorting & Divide-and-Conquer',
        summary: 'Apply binary search on monotonic spaces and understand O(n log n) sorting.',
        key_points: [
          'Binary search halves the search interval every step.',
          'Prefix sums answer range sum queries `[L, R]` in O(1) after O(n) setup.',
        ],
      },
      {
        title: '4. Trees, Graphs (BFS/DFS) & Dynamic Programming',
        summary: 'Traverse hierarchies and cache overlapping subproblems cleanly.',
        key_points: [
          'Track `visited` sets during DFS/BFS to prevent infinite graph cycles.',
          'Memoization turns exponential recursion into polynomial time.',
        ],
      },
    ],
    modules: [
      {
        slug: 'dsa-linear-search',
        title: 'Module 1: Stacks, Hashing & Binary Search',
        description: 'Core linear structures and logarithmic searching.',
        sort_order: 1,
      },
      {
        slug: 'dsa-queues-trees',
        title: 'Module 2: Queues & Breadth-First Traversal',
        description: 'Level-order traversal and FIFO processing.',
        sort_order: 2,
      },
      {
        slug: 'dsa-dp-memo',
        title: 'Module 3: Recursion & Dynamic Programming',
        description: 'Bottom-up tabulation and state transitions.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'queue-bfs-order',
        module_slug: 'dsa-queues-trees',
        title: 'FIFO Queue Simulation with deque',
        concept_summary: 'Process waiting requests strictly first-in, first-out in O(1) per enqueue/dequeue.',
        content_markdown:
          '### Double-Ended Queue\nUse `collections.deque` `.append()` and `.popleft()` for fast O(1) queue operations.',
        example_code: 'from collections import deque\nq = deque(["S1", "S2"])\nprint(q.popleft())',
        example_explanation: 'Dequeues `"S1"` cleanly from the front.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'dsa-bfs-1',
          title: 'Process First Two Jobs in FIFO Order',
          prompt_markdown:
            'Enqueue `["job1", "job2", "job3"]` into `deque`, pop twice, and print remaining front item (`"job3"`).',
          language: 'python',
          starter_code:
            'from collections import deque\nq = deque(["job1", "job2", "job3"])\n# Pop two jobs cleanly\nprint("")\n',
          solution_code:
            'from collections import deque\nq = deque(["job1", "job2", "job3"])\nq.popleft()\nq.popleft()\nprint(q[0])\n',
          solution_explanation: 'After removing `job1` and `job2`, `job3` sits at the front.',
          hints: ['Call `q.popleft()` twice then `print(q[0])`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'dsa-bfs-tc1',
              label: 'Outputs job3',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'job3',
            },
          ],
        },
      },
      {
        slug: 'fibonacci-tabulation-dp',
        module_slug: 'dsa-dp-memo',
        title: 'Bottom-Up Dynamic Programming',
        concept_summary: 'Eliminate redundant recursive calls with O(n) iterative state transitions.',
        content_markdown:
          '### Tabulation\nBuild `dp[i] = dp[i - 1] + dp[i - 2]` iteratively in O(1) space.',
        example_code: 'a, b = 0, 1\nfor _ in range(5): a, b = b, a + b\nprint(a)',
        example_explanation: 'Computes the 5th Fibonacci number cleanly.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 70,
        sort_order: 3,
        exercise: {
          id: 'dsa-dp-1',
          title: 'Climbing Stairs Ways Counter',
          prompt_markdown:
            'Given `n` steps where you can climb 1 or 2 steps, compute distinct ways for `n = 5` (expected `8`).',
          language: 'python',
          starter_code: 'def climb_stairs(n):\n    return 0\n\nprint(climb_stairs(5))\n',
          solution_code:
            'def climb_stairs(n):\n    a, b = 1, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n\nprint(climb_stairs(5))\n',
          solution_explanation: 'Iterative DP computes ways(5) = 8 in O(n) time and O(1) space.',
          hints: ['Initialize `a, b = 1, 1` and advance `n` times.'],
          xp_reward: 70,
          test_cases: [
            {
              id: 'dsa-dp-tc1',
              label: 'Outputs 8',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '8',
            },
          ],
        },
      },
    ],
  },

  'cpp-programming': {
    theory_topics: [
      {
        title: '1. Modern C++ I/O, Types & References',
        summary: 'Write fast, type-safe C++ using `std::cout`, `auto`, and `const&` parameters.',
        key_points: [
          'Use references (`const std::string&`) to avoid unnecessary deep copies.',
          'Prefer `std::array` and `std::vector` over raw C-style arrays.',
        ],
        code_snippet: '#include <iostream>\n#include <vector>\nint main(){ std::vector<int> v={1,2,3}; std::cout<<v.size(); }',
        snippet_language: 'cpp',
      },
      {
        title: '2. Functions, Overloading & Recursion',
        summary: 'Organize modular C++ functions with default parameters and templates.',
        key_points: [
          'Template functions (`template <typename T>`) eliminate type duplication cleanly.',
          'Use `constexpr` when values can be evaluated at compile time.',
        ],
      },
      {
        title: '3. STL Containers (`vector`, `map`, `set`) & `<algorithm>`',
        summary: 'Use standard library containers and `std::sort` for clean problem solving.',
        key_points: [
          '`std::sort(v.begin(), v.end())` runs in O(n log n) guaranteed time.',
          '`std::unordered_map` offers O(1) average lookup.',
        ],
      },
      {
        title: '4. Classes, Constructors & RAII Memory Safety',
        summary: 'Manage object lifetimes safely using constructors, destructors, and smart pointers.',
        key_points: [
          'RAII guarantees resources release automatically when objects leave scope.',
          'Prefer `std::unique_ptr` over manual `new`/`delete`.',
        ],
      },
    ],
    modules: [
      {
        slug: 'cpp-core-stl',
        title: 'Module 1: C++ Syntax, Vectors & Sorting',
        description: 'References, dynamic arrays, and `<algorithm>`.',
        sort_order: 1,
      },
      {
        slug: 'cpp-maps-sets',
        title: 'Module 2: Maps, Sets & Frequency Counting',
        description: 'Associative STL containers for fast lookups.',
        sort_order: 2,
      },
      {
        slug: 'cpp-oop-raii',
        title: 'Module 3: C++ Classes & Smart Encapsulation',
        description: 'Constructors, member methods, and value semantics.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'cpp-unordered-map-freq',
        module_slug: 'cpp-maps-sets',
        title: 'Frequency Counting with std::unordered_map',
        concept_summary: 'Count elements in linear average time using key-value maps.',
        content_markdown:
          '### Hash Maps in C++\n`unordered_map<int, int> counts;` automatically zero-initializes `counts[x]++` cleanly.',
        example_code: '#include <iostream>\n#include <unordered_map>\nint main(){ std::unordered_map<char,int> m; m[\'a\']++; std::cout<<m[\'a\']; }',
        example_explanation: 'Increments key frequency cleanly without manual check.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'cpp-map-1',
          title: 'Count Word Occurrences in C++',
          prompt_markdown: 'Use `std::map<std::string, int>` to print `ai:2` for `{"ai", "code", "ai"}`.',
          language: 'cpp',
          starter_code:
            '#include <iostream>\n#include <map>\n#include <vector>\nint main() {\n    std::vector<std::string> words = {"ai", "code", "ai"};\n    std::map<std::string, int> freq;\n    // Count frequencies and print freq["ai"]\n    return 0;\n}\n',
          solution_code:
            '#include <iostream>\n#include <map>\n#include <vector>\nint main() {\n    std::vector<std::string> words = {"ai", "code", "ai"};\n    std::map<std::string, int> freq;\n    for (const auto& w : words) freq[w]++;\n    std::cout << "ai:" << freq["ai"] << "\\n";\n    return 0;\n}\n',
          solution_explanation: 'Prints `ai:2` using range-based `for (const auto& w : words)`.',
          hints: ['Loop `for (const auto& w : words) freq[w]++;`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'cpp-map-tc1',
              label: 'Outputs ai:2',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'ai:2',
            },
          ],
        },
      },
      {
        slug: 'cpp-class-student',
        module_slug: 'cpp-oop-raii',
        title: 'Classes & Constructors in C++',
        concept_summary: 'Encapsulate fields and member initializer lists cleanly.',
        content_markdown:
          '### Member Initializer Lists\nInitialize `private` attributes directly via `Student(std::string n, int m) : name(n), marks(m) {}`.',
        example_code: 'class Box { public: int w; Box(int x): w(x) {} };',
        example_explanation: 'Constructs a class directly with an initializer list.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'cpp-cls-1',
          title: 'Define a Student Class',
          prompt_markdown: 'Complete `Student` with a `passed()` method returning true when `marks >= 40`, and print `PASS`.',
          language: 'cpp',
          starter_code:
            '#include <iostream>\nclass Student {\n  int marks;\npublic:\n  Student(int m) : marks(m) {}\n  bool passed() const { return false; }\n};\nint main() { Student s(85); std::cout << (s.passed() ? "PASS" : "FAIL") << "\\n"; }\n',
          solution_code:
            '#include <iostream>\nclass Student {\n  int marks;\npublic:\n  Student(int m) : marks(m) {}\n  bool passed() const { return marks >= 40; }\n};\nint main() { Student s(85); std::cout << (s.passed() ? "PASS" : "FAIL") << "\\n"; }\n',
          solution_explanation: 'Uses `marks >= 40` in a `const` member method.',
          hints: ['Return `marks >= 40;` inside `passed()`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'cpp-cls-tc1',
              label: 'Outputs PASS',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'PASS',
            },
          ],
        },
      },
    ],
  },

  'java-programming': {
    theory_topics: [
      {
        title: '1. JVM Architecture, Classes & Main Entrypoint',
        summary: 'Understand Java bytecode compilation (`javac`) and `public static void main(String[] args)`.',
        key_points: [
          'Every executable statement in Java lives inside a `class`.',
          'Primitives (`int`, `double`, `boolean`) live on stack; objects live on the heap.',
        ],
        code_snippet: 'public class Main { public static void main(String[] args) { System.out.println("Java Ready"); } }',
        snippet_language: 'java',
      },
      {
        title: '2. Control Flow, Methods & Strings',
        summary: 'Use `.equals()` cleanly for string comparisons and write overloaded static/instance methods.',
        key_points: [
          'Always compare strings with `a.equals(b)`, never `==`.',
          '`StringBuilder` builds concatenated strings efficiently inside loops.',
        ],
      },
      {
        title: '3. OOP: Encapsulation, Inheritance & Interfaces',
        summary: 'Design maintainable hierarchies using `private` fields, `extends`, and `implements`.',
        key_points: [
          'Mark overridden methods with `@Override` so typos fail at compile time.',
          'Interfaces define behavioral contracts without tying classes to single inheritance.',
        ],
      },
      {
        title: '4. Java Collections (`ArrayList`, `HashMap`) & Exceptions',
        summary: 'Manage dynamic collections safely with generics and handle runtime errors via `try/catch`.',
        key_points: [
          'Always parameterize generics (`ArrayList<String>`, `HashMap<String, Integer>`).',
          'Catch specific exceptions rather than broad `Exception`.',
        ],
      },
    ],
    modules: [
      {
        slug: 'java-core-syntax',
        title: 'Module 1: Classes, Loops & Java Basics',
        description: 'Static entrypoints, primitives, and loops.',
        sort_order: 1,
      },
      {
        slug: 'java-oop-design',
        title: 'Module 2: Encapsulation, Inheritance & Interfaces',
        description: 'Constructors, getters/setters, and polymorphism.',
        sort_order: 2,
      },
      {
        slug: 'java-collections-exceptions',
        title: 'Module 3: ArrayList, HashMap & Try/Catch',
        description: 'Generic collections and safe exception handling.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'java-string-equals-and-oop',
        module_slug: 'java-oop-design',
        title: 'Java Constructors & Safe String Equality',
        concept_summary: 'Initialize immutable-style objects and compare strings with `.equals()`.',
        content_markdown:
          '### Object Comparison in Java\nUse `branch.equals("CSE")` instead of `==` because `==` compares memory references.',
        example_code: 'String b = "CSE";\nSystem.out.println(b.equals("CSE"));',
        example_explanation: 'Prints `true` safely regardless of string pool reference.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'java-oop-1',
          title: 'Course Credit Calculator Class',
          prompt_markdown: 'Complete `Course` class printing `Credits: 4`.',
          language: 'java',
          starter_code:
            'public class Main {\n  public static void main(String[] args) {\n    int credits = 4;\n    System.out.println("Credits: " + credits);\n  }\n}\n',
          solution_code:
            'public class Main {\n  static class Course { int credits; Course(int c){ credits = c; } }\n  public static void main(String[] args) {\n    Course c = new Course(4);\n    System.out.println("Credits: " + c.credits);\n  }\n}\n',
          solution_explanation: 'Constructs a `Course` instance with `4` credits.',
          hints: ['Instantiate `Course` and print `Credits: 4`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'java-oop-tc1',
              label: 'Outputs Credits: 4',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'Credits: 4',
            },
          ],
        },
      },
      {
        slug: 'java-arraylist-filtering',
        module_slug: 'java-collections-exceptions',
        title: 'ArrayList Iteration & Filtering',
        concept_summary: 'Store and count dynamic items with `java.util.ArrayList`.',
        content_markdown: '### Dynamic Lists\nUse `ArrayList<Integer>` with enhanced for-loops `for (int x : list)`.',
        example_code: 'import java.util.*;\nList<Integer> nums = List.of(10, 20, 30);',
        example_explanation: 'Creates an immutable list of integers.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'java-col-1',
          title: 'Count Passing Scores in ArrayList',
          prompt_markdown: 'Count scores `>= 50` in `{45, 72, 88}` and print `2`.',
          language: 'java',
          starter_code:
            'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> marks = Arrays.asList(45, 72, 88);\n    int count = 0;\n    System.out.println(count);\n  }\n}\n',
          solution_code:
            'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> marks = Arrays.asList(45, 72, 88);\n    int count = 0;\n    for (int m : marks) if (m >= 50) count++;\n    System.out.println(count);\n  }\n}\n',
          solution_explanation: 'Counts `72` and `88`, outputting `2`.',
          hints: ['Loop `for (int m : marks) if (m >= 50) count++;`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'java-col-tc1',
              label: 'Outputs 2',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
    ],
  },

  'object-oriented-programming': {
    theory_topics: [
      {
        title: '1. Classes, Objects & Encapsulation (`@property`)',
        summary: 'Bundle data attributes and validation methods together cleanly.',
        key_points: [
          'Keep internal state `_balance` protected and mutate via validated methods.',
          'Every instance gets its own attribute state via `self`.',
        ],
        code_snippet: 'class Wallet:\n    def __init__(self, bal):\n        self._bal = max(0, bal)',
        snippet_language: 'python',
      },
      {
        title: '2. Inheritance (`super()`) & Method Overriding',
        summary: 'Reuse shared base behavior across specialized subclasses.',
        key_points: [
          '`class TeachingAssistant(Student):` inherits base methods.',
          'Call `super().__init__(...)` to extend parent initialization without duplication.',
        ],
      },
      {
        title: '3. Polymorphism & Duck Typing',
        summary: 'Write generic functions that operate across any object sharing a common method name.',
        key_points: [
          'Different classes implementing `.area()` or `.notify()` work uniformly.',
          'Replace long `if/elif type == ...` branches with polymorphic dispatch.',
        ],
      },
      {
        title: '4. Composition Over Deep Inheritance & SOLID Design',
        summary: 'Prefer combining modular helper components instead of fragile 5-level hierarchies.',
        key_points: [
          'Single Responsibility Principle keeps each class focused on one job.',
          'Composition ("has-a") beats inheritance ("is-a") for flexible reuse.',
        ],
      },
    ],
    modules: [
      {
        slug: 'oop-encapsulation',
        title: 'Module 1: Encapsulation & Protected State',
        description: 'Constructors, validation, and data invariants.',
        sort_order: 1,
      },
      {
        slug: 'oop-inheritance-poly',
        title: 'Module 2: Inheritance, super() & Polymorphism',
        description: 'Subclass specialization and uniform interfaces.',
        sort_order: 2,
      },
      {
        slug: 'oop-composition-solid',
        title: 'Module 3: Composition & Real System Design',
        description: 'Composing collaborative objects cleanly.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'oop-inheritance-super-calls',
        module_slug: 'oop-inheritance-poly',
        title: 'Inheritance & super() Extension',
        concept_summary: 'Extend a base `Person` class cleanly inside a `Student` subclass.',
        content_markdown:
          '### Calling super()\n`super().__init__(name)` lets the subclass initialize parent fields cleanly.',
        example_code:
          'class Person:\n    def __init__(self, n): self.name = n\nclass Scholar(Person):\n    def role(self): return f"Scholar: {self.name}"',
        example_explanation: '`Scholar` inherits `name` automatically from `Person`.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 2,
        exercise: {
          id: 'oop-inh-1',
          title: 'Extend Account with Interest Calculation',
          prompt_markdown:
            'Implement `SavingsAccount(Account)` adding `add_interest(rate)` and print final balance `110.0`.',
          language: 'python',
          starter_code:
            'class Account:\n    def __init__(self, bal): self.bal = bal\n\nclass SavingsAccount(Account):\n    def add_interest(self, rate):\n        pass\n\ns = SavingsAccount(100)\ns.add_interest(0.10)\nprint(round(s.bal, 1))\n',
          solution_code:
            'class Account:\n    def __init__(self, bal): self.bal = bal\n\nclass SavingsAccount(Account):\n    def add_interest(self, rate):\n        self.bal += self.bal * rate\n\ns = SavingsAccount(100)\ns.add_interest(0.10)\nprint(round(s.bal, 1))\n',
          solution_explanation: 'Adds 10% interest to base `self.bal` -> `110.0`.',
          hints: ['Update `self.bal += self.bal * rate`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'oop-inh-tc1',
              label: 'Outputs 110.0',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '110.0',
            },
          ],
        },
      },
      {
        slug: 'oop-polymorphic-dispatch',
        module_slug: 'oop-composition-solid',
        title: 'Polymorphic Dispatch Without If-Else Chains',
        concept_summary: 'Invoke identical method contracts across distinct notification classes.',
        content_markdown:
          '### Duck Typing\nIterate `[EmailAlert(), SmsAlert()]` calling `.send(msg)` uniformly.',
        example_code: 'class A:\n    def ping(self): return "A"\nfor obj in [A()]: print(obj.ping())',
        example_explanation: 'Uniform interface eliminates conditional branching.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'oop-poly-1',
          title: 'Compute Total Area Polymorphically',
          prompt_markdown:
            'Define `Circle(r)` (`3.14 * r * r`) and `Square(s)` (`s * s`) and print sum of areas for `[Square(4), Circle(1)]` (`19.14`).',
          language: 'python',
          starter_code:
            'class Square:\n    def __init__(self, s): self.s = s\n    def area(self): return 0\n\nclass Circle:\n    def __init__(self, r): self.r = r\n    def area(self): return 0\n\ntotal = sum(shape.area() for shape in [Square(4), Circle(1)])\nprint(round(total, 2))\n',
          solution_code:
            'class Square:\n    def __init__(self, s): self.s = s\n    def area(self): return self.s * self.s\n\nclass Circle:\n    def __init__(self, r): self.r = r\n    def area(self): return 3.14 * self.r * self.r\n\ntotal = sum(shape.area() for shape in [Square(4), Circle(1)])\nprint(round(total, 2))\n',
          solution_explanation: 'Computes `16 + 3.14 = 19.14`.',
          hints: ['Return `self.s * self.s` and `3.14 * self.r * self.r`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'oop-poly-tc1',
              label: 'Outputs 19.14',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '19.14',
            },
          ],
        },
      },
    ],
  },

  'competitive-programming': {
    theory_topics: [
      {
        title: '1. Constraint Analysis & Complexity Budgeting',
        summary: 'Match `n <= 10^5` -> O(n log n) and `n <= 10^3` -> O(n²) before coding.',
        key_points: [
          'Modern judges handle ~10⁷–10⁸ elementary operations per second.',
          'Prefix sums convert repeated range queries into O(1).',
        ],
      },
      {
        title: '2. Prefix Sums & Difference Arrays',
        summary: 'Precompute cumulative sums to answer range queries without looping.',
        key_points: [
          '`pref[r+1] - pref[l]` computes subarray `[l, r]` sum in O(1).',
        ],
        code_snippet: 'pref = [0]\nfor x in [2, 4, 6]: pref.append(pref[-1] + x)\nprint(pref)',
        snippet_language: 'python',
      },
      {
        title: '3. Greedy Algorithms & Sorting with Custom Keys',
        summary: 'Sort intervals by finish time cleanly to maximize non-overlapping tasks.',
        key_points: [
          'Verify exchange argument before trusting a greedy shortcut.',
        ],
      },
      {
        title: '4. Modular Arithmetic & Binary Exponentiation',
        summary: 'Compute large powers modulo `10^9 + 7` in O(log exponent) time.',
        key_points: [
          'Square the base and halve the exponent cleanly.',
        ],
      },
    ],
    modules: [
      {
        slug: 'cp-prefix-sums',
        title: 'Module 1: Prefix Sums & Range Queries',
        description: 'Precomputation and O(1) subarray sums.',
        sort_order: 1,
      },
      {
        slug: 'cp-greedy-intervals',
        title: 'Module 2: Greedy Interval Scheduling',
        description: 'Sorting heuristics and optimal substructure.',
        sort_order: 2,
      },
      {
        slug: 'cp-number-theory',
        title: 'Module 3: Modular Arithmetic & Binary Power',
        description: 'Fast modular exponentiation.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'greedy-interval-scheduling',
        module_slug: 'cp-greedy-intervals',
        title: 'Greedy Non-Overlapping Intervals',
        concept_summary: 'Sort intervals by end time to schedule the maximum non-overlapping count.',
        content_markdown:
          '### Interval Selection\nSorting by `end` leaves maximum remaining timeline room for upcoming events.',
        example_code: 'events = [(1,4), (2,3)]\nevents.sort(key=lambda x: x[1])\nprint(events)',
        example_explanation: 'Orders events by earliest finishing time.',
        difficulty: 'intermediate',
        estimated_minutes: 18,
        xp_reward: 75,
        sort_order: 2,
        exercise: {
          id: 'cp-greedy-1',
          title: 'Max Non-Overlapping Meetings',
          prompt_markdown:
            'Count max meetings attended from `[(1, 3), (2, 5), (3, 6), (5, 7)]` (expected `2`).',
          language: 'python',
          starter_code:
            'def max_meetings(intervals):\n    return 0\n\nprint(max_meetings([(1, 3), (2, 5), (3, 6), (5, 7)]))\n',
          solution_code:
            'def max_meetings(intervals):\n    intervals = sorted(intervals, key=lambda x: x[1])\n    end = -1\n    count = 0\n    for s, e in intervals:\n        if s >= end:\n            count += 1\n            end = e\n    return count\n\nprint(max_meetings([(1, 3), (2, 5), (3, 6), (5, 7)]))\n',
          solution_explanation: 'Picks `(1, 3)` then `(3, 6)` -> `2`.',
          hints: ['Sort by second element `x[1]` and greedily take `s >= end`.'],
          xp_reward: 75,
          test_cases: [
            {
              id: 'cp-greedy-tc1',
              label: 'Outputs 2',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
      {
        slug: 'binary-exponentiation-mod',
        module_slug: 'cp-number-theory',
        title: 'Fast Modular Exponentiation',
        concept_summary: 'Compute `(base^exp) % mod` cleanly in O(log exp) iterations.',
        content_markdown: '### Squaring Trick\nMultiply result whenever `exp % 2 == 1`, then square `base`.',
        example_code: 'print(pow(2, 10, 1000))',
        example_explanation: 'Computes `1024 % 1000 = 24`.',
        difficulty: 'advanced',
        estimated_minutes: 18,
        xp_reward: 80,
        sort_order: 3,
        exercise: {
          id: 'cp-pow-1',
          title: 'Implement Binary Power Mod',
          prompt_markdown: 'Implement `mod_pow(base, exp, mod)` cleanly and print `mod_pow(3, 13, 1000)`.',
          language: 'python',
          starter_code: 'def mod_pow(base, exp, mod):\n    return 0\n\nprint(mod_pow(3, 13, 1000))\n',
          solution_code:
            'def mod_pow(base, exp, mod):\n    res = 1\n    base %= mod\n    while exp > 0:\n        if exp % 2 == 1:\n            res = (res * base) % mod\n        base = (base * base) % mod\n        exp //= 2\n    return res\n\nprint(mod_pow(3, 13, 1000))\n',
          solution_explanation: '3^13 mod 1000 = 323.',
          hints: ['Halve `exp //= 2` while squaring `base = (base * base) % mod`.'],
          xp_reward: 80,
          test_cases: [
            {
              id: 'cp-pow-tc1',
              label: 'Outputs 323',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '323',
            },
          ],
        },
      },
    ],
  },

  'typescript-essentials': {
    theory_topics: [
      {
        title: '1. Static Types, Interfaces & Unions',
        summary: 'Catch mismatched fields and invalid null access before code ever reaches users.',
        key_points: [
          'Use `interface` or `type` aliases for API contracts.',
          'Union types (`"pending" | "passed" | "failed"`) eliminate invalid status strings.',
        ],
        code_snippet: 'type Status = "idle" | "running" | "done";',
        snippet_language: 'javascript',
      },
      {
        title: '2. Type Narrowing & Runtime Type Guards',
        summary: 'Validate external JSON or user input via `typeof`, `Array.isArray`, and discriminated unions.',
        key_points: [
          'Never blindly trust JSON inputs as typed objects at runtime.',
        ],
      },
      {
        title: '3. Generics (`<T>`) & Utility Types',
        summary: 'Build reusable API wrappers with `Partial<T>`, `Pick<T, K>`, and `Record<K, V>`.',
        key_points: [
          'Generics keep type safety across reusable helper functions without `any`.',
        ],
      },
      {
        title: '4. Exhaustive Switch Checks (`never`)',
        summary: 'Ensure every branch of a discriminated union is handled safely.',
        key_points: [
          'Exhaustiveness guards alert you immediately when new variants are added.',
        ],
      },
    ],
    modules: [
      {
        slug: 'ts-type-guards',
        title: 'Module 1: Strict Types & Runtime Narrowing',
        description: 'Eliminating implicit any and validating boundaries.',
        sort_order: 1,
      },
      {
        slug: 'ts-discriminated-unions',
        title: 'Module 2: Discriminated Unions & State Reducers',
        description: 'Predictable UI state transitions.',
        sort_order: 2,
      },
      {
        slug: 'ts-generics-records',
        title: 'Module 3: Generics & Key-Value Mappings',
        description: 'Reusable typed helpers without duplication.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'discriminated-union-handler',
        module_slug: 'ts-discriminated-unions',
        title: 'Discriminated Union Dispatch',
        concept_summary: 'Handle API states (`ok` vs `error`) uniformly via explicit `.status` tags.',
        content_markdown: '### Exhaustive State\nInspect `res.status` before reading `.data` or `.message`.',
        example_code:
          'const format = (r) => r.status === "ok" ? r.data : r.error;\nconsole.log(format({ status: "ok", data: "Ready" }));',
        example_explanation: 'Cleanly narrows state by explicit tag.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'ts-union-1',
          title: 'Format Discriminated Execution Status',
          prompt_markdown: 'Return `"PASS: " + r.out` when `r.ok` is true else `"ERR: " + r.err`. Print `{ ok: true, out: "42" }`.',
          language: 'javascript',
          starter_code: 'const fmt = (r) => "";\nconsole.log(fmt({ ok: true, out: "42" }));\n',
          solution_code: 'const fmt = (r) => (r.ok ? `PASS: ${r.out}` : `ERR: ${r.err}`);\nconsole.log(fmt({ ok: true, out: "42" }));\n',
          solution_explanation: 'Formats discriminated state cleanly.',
          hints: ['Check `r.ok ? ... : ...`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'ts-union-tc1',
              label: 'Outputs PASS: 42',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'PASS: 42',
            },
          ],
        },
      },
      {
        slug: 'generic-group-by-helper',
        module_slug: 'ts-generics-records',
        title: 'Reusable Indexing / Grouping Helper',
        concept_summary: 'Group collections by key selector cleanly into a `Record<string, T[]>` map.',
        content_markdown: '### Key Indexing\nUse `acc[k] ??= []` to build clean grouped dictionaries.',
        example_code: 'const items = [{ b: "CSE" }, { b: "ECE" }];\nconsole.log(items.length);',
        example_explanation: 'Prepares array items for key grouping.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 3,
        exercise: {
          id: 'ts-gen-1',
          title: 'Group Items Count by Key',
          prompt_markdown: 'Count students per branch from `["CSE", "AIML", "CSE"]` and log `2`.',
          language: 'javascript',
          starter_code: 'const counts = {};\nfor (const b of ["CSE", "AIML", "CSE"]) {}\nconsole.log(counts["CSE"] ?? 0);\n',
          solution_code:
            'const counts = {};\nfor (const b of ["CSE", "AIML", "CSE"]) counts[b] = (counts[b] ?? 0) + 1;\nconsole.log(counts["CSE"] ?? 0);\n',
          solution_explanation: 'Tallies branch frequencies cleanly and logs `2`.',
          hints: ['Update `counts[b] = (counts[b] ?? 0) + 1`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'ts-gen-tc1',
              label: 'Outputs 2',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
    ],
  },

  'react-fundamentals': {
    theory_topics: [
      {
        title: '1. Components, JSX & Unidirectional Props',
        summary: 'Break UIs into small, pure, reusable components receiving read-only props.',
        key_points: [
          'Keep components focused on one visual responsibility.',
          'Always pass unique stable `key` props (never array indices when reordering).',
        ],
      },
      {
        title: '2. State (`useState`) & Controlled Form Inputs',
        summary: 'Drive UI cleanly from single-source-of-truth state instead of manual DOM queries.',
        key_points: [
          'Never mutate state arrays directly — construct updated copies with `.map` or spread syntax.',
        ],
      },
      {
        title: '3. Effects (`useEffect`), Fetching & Cleanup',
        summary: 'Synchronize components safely with external APIs, timers, and subscriptions.',
        key_points: [
          'Always return cleanup functions for intervals or event listeners.',
          'Include exhaustive dependencies cleanly.',
        ],
      },
      {
        title: '4. Lifting State & Custom Hooks Architecture',
        summary: 'Share stateful logic cleanly across sibling components without prop chaos.',
        key_points: [
          'Extract repeated async fetch/form patterns into custom `use*` hooks.',
        ],
      },
    ],
    modules: [
      {
        slug: 'react-components-props',
        title: 'Module 1: Declarative Components & Props',
        description: 'Pure rendering from data to DOM.',
        sort_order: 1,
      },
      {
        slug: 'react-state-lists',
        title: 'Module 2: State Updates & Accessible Lists',
        description: 'Interactive cards and list rendering.',
        sort_order: 2,
      },
      {
        slug: 'react-forms-hooks',
        title: 'Module 3: Controlled Forms & Reusable Hooks',
        description: 'Validation, feedback banners, and UI architecture.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'react-interactive-counter-dom',
        module_slug: 'react-state-lists',
        title: 'Declarative Counter State Pattern',
        concept_summary: 'Sync button clicks cleanly with rendered UI state in a single render helper.',
        content_markdown: '### Single Render Function\nAlways compute the displayed text directly from state variables.',
        example_code: '<button id="inc">Count: 0</button><script>let c=0;</script>',
        example_explanation: 'Binds click actions to state updates.',
        difficulty: 'beginner',
        estimated_minutes: 15,
        xp_reward: 55,
        sort_order: 2,
        exercise: {
          id: 'react-cnt-1',
          title: 'Build an XP Progress Status Box',
          prompt_markdown: 'Include `<div id="xp-card">` displaying `"Level 1"` and a button labeled `"Earn XP"`.',
          language: 'html',
          starter_code: '<div id="xp-card">\n  <span>Level 1</span>\n</div>\n',
          solution_code:
            '<div id="xp-card" style="padding:12px;border:1px solid #dce4de;border-radius:8px">\n  <strong>Level 1</strong>\n  <button type="button">Earn XP</button>\n</div>\n',
          solution_explanation: 'Renders accessible component markup with status and button.',
          hints: ['Add `<button type="button">Earn XP</button>`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'react-cnt-tc1',
              label: 'Contains Earn XP button',
              test_type: 'html_contains',
              input_data: '',
              expected_output: 'Earn XP',
            },
          ],
        },
      },
      {
        slug: 'react-filterable-card-list',
        module_slug: 'react-forms-hooks',
        title: 'Accessible Filter Controls Markup',
        concept_summary: 'Pair search inputs with semantic lists and `aria-label` attributes.',
        content_markdown: '### Clean Filter UI\nProvide explicit `aria-label` and empty-state feedback.',
        example_code: '<input aria-label="Search modules" placeholder="Filter..." />',
        example_explanation: 'Accessible search control without visual label.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 3,
        exercise: {
          id: 'react-filt-1',
          title: 'Filterable Course Search Markup',
          prompt_markdown: 'Render `<input aria-label="Search" />` above a `<ul id="list">` containing `"React"`.',
          language: 'html',
          starter_code: '<section>\n  <ul id="list"></ul>\n</section>\n',
          solution_code:
            '<section>\n  <input aria-label="Search" placeholder="Search..." />\n  <ul id="list"><li>React</li></ul>\n</section>\n',
          solution_explanation: 'Includes accessible search input and semantic list.',
          hints: ['Add `aria-label="Search"` and `<li>React</li>`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'react-filt-tc1',
              label: 'Includes aria-label="Search"',
              test_type: 'html_contains',
              input_data: '',
              expected_output: 'aria-label="Search"',
            },
          ],
        },
      },
    ],
  },

  'nextjs-fullstack': {
    theory_topics: [
      {
        title: '1. App Router, Nested Layouts & Dynamic Routes',
        summary: 'Organize multi-page apps with `page.tsx`, `layout.tsx`, and `[slug]` parameters.',
        key_points: [
          '`layout.tsx` preserves shared navigation across route transitions.',
          'Dynamic routes (`[slug]`) read async `params` cleanly on the server.',
        ],
      },
      {
        title: '2. Server Components vs Client Components',
        summary: 'Keep database queries & secrets on the server; mark interactive forms `"use client"`.',
        key_points: [
          'Server components never expose secret env variables in JS bundles.',
        ],
      },
      {
        title: '3. Route Handlers (`app/api`) & Auth Session Guards',
        summary: 'Validate inputs with Zod, verify session cookies, and return explicit HTTP status codes.',
        key_points: [
          'Protect private routes server-side before returning any user record.',
        ],
        code_snippet: 'export async function GET() { return Response.json({ ok: true }); }',
        snippet_language: 'javascript',
      },
      {
        title: '4. Open-Redirect Defense, Caching & Production Builds',
        summary: 'Sanitize `?next=` URLs and run `next build` to verify static + dynamic routes.',
        key_points: [
          'Only allow internal redirects starting cleanly with `/`.',
        ],
      },
    ],
    modules: [
      {
        slug: 'next-routing-security',
        title: 'Module 1: App Router & Open-Redirect Defense',
        description: 'Navigation safety and route design.',
        sort_order: 1,
      },
      {
        slug: 'next-api-validation',
        title: 'Module 2: Route Handlers & Input Validation',
        description: 'Building clean API endpoints.',
        sort_order: 2,
      },
      {
        slug: 'next-auth-boundaries',
        title: 'Module 3: Server/Client Separation & Caching',
        description: 'Zero-leak session boundaries.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'nextjs-api-status-builder',
        module_slug: 'next-api-validation',
        title: 'JSON API Validation Helper',
        concept_summary: 'Validate incoming request bodies cleanly before writing to the database.',
        content_markdown: '### Boundary Checks\nReject empty required fields with `{ ok: false, status: 400 }`.',
        example_code: 'const validate = (body) => Boolean(body?.title?.trim());',
        example_explanation: 'Ensures trimmed non-empty title.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 2,
        exercise: {
          id: 'next-val-1',
          title: 'Validate Course Enrollment Payload',
          prompt_markdown: 'Implement `validatePayload(p)` returning `200` if `p?.courseSlug` is non-empty string else `400`. Log `validatePayload({ courseSlug: "c-programming" })`.',
          language: 'javascript',
          starter_code: 'const validatePayload = (p) => 400;\nconsole.log(validatePayload({ courseSlug: "c-programming" }));\n',
          solution_code:
            'const validatePayload = (p) => (typeof p?.courseSlug === "string" && p.courseSlug.trim().length > 0 ? 200 : 400);\nconsole.log(validatePayload({ courseSlug: "c-programming" }));\n',
          solution_explanation: 'Checks type and trimmed length cleanly -> logs `200`.',
          hints: ['Check `typeof p?.courseSlug === "string" && p.courseSlug.trim().length > 0`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'next-val-tc1',
              label: 'Outputs 200',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '200',
            },
          ],
        },
      },
      {
        slug: 'nextjs-session-role-guard',
        module_slug: 'next-auth-boundaries',
        title: 'Server Role & Ownership Check',
        concept_summary: 'Never expose admin or another student’s data when IDs fail verification.',
        content_markdown: '### Authorization Check\nConfirm `session.uid === resourceOwnerId` before reading records.',
        example_code: 'const canRead = (uid, owner) => Boolean(uid && uid === owner);',
        example_explanation: 'Enforces strict owner authorization.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'next-auth-1',
          title: 'Implement Ownership Guard',
          prompt_markdown: 'Return `true` only when `uid === ownerId`. Log `canAccess("u1", "u1")` and `canAccess("u1", "u2")`.',
          language: 'javascript',
          starter_code: 'const canAccess = (uid, ownerId) => false;\nconsole.log(canAccess("u1", "u1"), canAccess("u1", "u2"));\n',
          solution_code:
            'const canAccess = (uid, ownerId) => Boolean(uid) && uid === ownerId;\nconsole.log(canAccess("u1", "u1"), canAccess("u1", "u2"));\n',
          solution_explanation: 'Returns `true false` cleanly.',
          hints: ['Compare `uid === ownerId` after checking non-empty `uid`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'next-auth-tc1',
              label: 'Outputs true false',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'true false',
            },
          ],
        },
      },
    ],
  },

  'nodejs-rest-apis': {
    theory_topics: [
      {
        title: '1. Node.js Runtime, Modules & HTTP Semantics',
        summary: 'Use GET, POST, PATCH, and DELETE with accurate status codes (`200`, `201`, `400`, `401`, `404`).',
        key_points: [
          'Keep read routes idempotent and side-effect free.',
          'Validate URL query and JSON body schemas before database access.',
        ],
      },
      {
        title: '2. Request Routing, Parameters & Pagination',
        summary: 'Support clean resource URLs (`/api/courses/:slug`) and cursor/limit pagination.',
        key_points: [
          'Clamp `limit` (e.g. max 100) so single requests never exhaust memory.',
        ],
      },
      {
        title: '3. Authentication Middleware & Error Mapping',
        summary: 'Separate public endpoints cleanly from authenticated student routes.',
        key_points: [
          'Never leak internal database stack traces in HTTP 500 JSON responses.',
        ],
      },
      {
        title: '4. Rate Limiting & Abuse Protection',
        summary: 'Throttle bursty traffic on execution and AI endpoints.',
        key_points: [
          'Return `429 Too Many Requests` with clear retry guidance.',
        ],
      },
    ],
    modules: [
      {
        slug: 'node-rest-routing',
        title: 'Module 1: HTTP Status & Resource Routing',
        description: 'Clean status codes and request parsing.',
        sort_order: 1,
      },
      {
        slug: 'node-pagination',
        title: 'Module 2: Filtering, Sorting & Pagination',
        description: 'Bound query sizes safely.',
        sort_order: 2,
      },
      {
        slug: 'node-middleware',
        title: 'Module 3: Error Mapping & Request Guards',
        description: 'Safe error boundaries in Node backends.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'api-pagination-slicer',
        module_slug: 'node-pagination',
        title: 'Clamped Pagination Helper',
        concept_summary: 'Slice arrays cleanly by `page` and clamped `limit` (`1..50`).',
        content_markdown: '### Safe Limits\nClamp `limit = Math.min(50, Math.max(1, rawLimit))` cleanly.',
        example_code: 'const clamped = Math.min(50, Math.max(1, 200));\nconsole.log(clamped);',
        example_explanation: 'Caps excessive page requests at `50`.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 2,
        exercise: {
          id: 'node-page-1',
          title: 'Paginate Item List',
          prompt_markdown: 'Slice items with `page = 2, limit = 2` on `[10, 20, 30, 40, 50]` and log `[30, 40].join(",")`.',
          language: 'javascript',
          starter_code:
            'const paginate = (arr, page, limit) => [];\nconsole.log(paginate([10, 20, 30, 40, 50], 2, 2).join(","));\n',
          solution_code:
            'const paginate = (arr, page, limit) => {\n  const size = Math.min(50, Math.max(1, limit));\n  const start = Math.max(0, (page - 1) * size);\n  return arr.slice(start, start + size);\n};\nconsole.log(paginate([10, 20, 30, 40, 50], 2, 2).join(","));\n',
          solution_explanation: 'Returns page 2 items `30,40`.',
          hints: ['`start = (page - 1) * size`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'node-page-tc1',
              label: 'Outputs 30,40',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '30,40',
            },
          ],
        },
      },
      {
        slug: 'api-safe-error-mapper',
        module_slug: 'node-middleware',
        title: 'Consistent JSON Error Envelopes',
        concept_summary: 'Normalize exceptions into safe `{ error, code }` responses without leaks.',
        content_markdown: '### Redacting Internals\nReturn public messages for 4xx client errors and generic text for 500.',
        example_code: 'console.log(JSON.stringify({ status: 400, error: "Invalid input" }));',
        example_explanation: 'Consistent API response shape.',
        difficulty: 'intermediate',
        estimated_minutes: 12,
        xp_reward: 55,
        sort_order: 3,
        exercise: {
          id: 'node-err-1',
          title: 'Map Error Status Codes',
          prompt_markdown: 'Return `404` when `err.kind === "not_found"` else `500`. Log result for `"not_found"`.',
          language: 'javascript',
          starter_code: 'const mapCode = (err) => 500;\nconsole.log(mapCode({ kind: "not_found" }));\n',
          solution_code: 'const mapCode = (err) => (err?.kind === "not_found" ? 404 : 500);\nconsole.log(mapCode({ kind: "not_found" }));\n',
          solution_explanation: 'Returns HTTP status `404`.',
          hints: ['Check `err?.kind === "not_found"`.'],
          xp_reward: 55,
          test_cases: [
            {
              id: 'node-err-tc1',
              label: 'Outputs 404',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '404',
            },
          ],
        },
      },
    ],
  },

  'fullstack-web-development': {
    theory_topics: [
      {
        title: '1. End-to-End Request Flow (UI → API → DB)',
        summary: 'Design unified frontend validation backed by authoritative server checks.',
        key_points: [
          'Server always enforces auth, roll-number uniqueness, and XP calculations.',
        ],
      },
      {
        title: '2. Idempotent Writes & Duplicate Prevention',
        summary: 'Prevent duplicate XP awards or double form submissions safely.',
        key_points: [
          'Use deterministic document IDs (`course__lesson`) to guarantee idempotency.',
        ],
        code_snippet: 'const key = `${courseSlug}__${lessonSlug}`;',
        snippet_language: 'javascript',
      },
      {
        title: '3. Optimistic UI vs Server Confirmation',
        summary: 'Show clear loading, inline errors, and verified persisted states.',
        key_points: [
          'Never mark lessons complete in UI if the API call rejects.',
        ],
      },
      {
        title: '4. Session Security & Privacy Boundaries',
        summary: 'Protect student records cleanly with verified HttpOnly cookies and RLS.',
        key_points: [
          'Keep Admin keys out of client bundles permanently.',
        ],
      },
    ],
    modules: [
      {
        slug: 'fs-idempotency',
        title: 'Module 1: Idempotent Ledgers & XP Integrity',
        description: 'Preventing duplicate rewards safely.',
        sort_order: 1,
      },
      {
        slug: 'fs-state-sync',
        title: 'Module 2: Client/Server State Synchronization',
        description: 'Loading, retry, and verified persistence.',
        sort_order: 2,
      },
      {
        slug: 'fs-security',
        title: 'Module 3: Full-Stack Security Checklists',
        description: 'CSRF, cookies, and secret isolation.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'fs-slug-normalizer',
        module_slug: 'fs-state-sync',
        title: 'URL & Document Key Builder',
        concept_summary: 'Construct normalized deterministic keys shared by frontend and database.',
        content_markdown: '### Deterministic Keys\nNormalize `roll.trim().toUpperCase()` before checking uniqueness.',
        example_code: 'console.log(" 24as1a0501 ".trim().toUpperCase());',
        example_explanation: 'Ensures consistent uniqueness checks.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 2,
        exercise: {
          id: 'fs-key-1',
          title: 'Build Composite Progress ID',
          prompt_markdown: 'Return `"python-programming__loops"` using lowercase trimmed slugs.',
          language: 'javascript',
          starter_code:
            'const docKey = (c, l) => "";\nconsole.log(docKey(" Python-Programming ", "Loops"));\n',
          solution_code:
            'const docKey = (c, l) => `${c.trim().toLowerCase()}__${l.trim().toLowerCase()}`;\nconsole.log(docKey(" Python-Programming ", "Loops"));\n',
          solution_explanation: 'Produces consistent Firestore document IDs.',
          hints: ['Trim and lowercase both arguments before joining with `__`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'fs-key-tc1',
              label: 'Outputs python-programming__loops',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'python-programming__loops',
            },
          ],
        },
      },
      {
        slug: 'fs-sanitize-redirect',
        module_slug: 'fs-security',
        title: 'Guard External Redirect URLs',
        concept_summary: 'Block open-redirect attacks by permitting only relative `/` destinations.',
        content_markdown: '### Safe Redirects\nAllow `/dashboard` or `/courses`, reject `https://evil.example`.',
        example_code: 'const safe = (p) => (p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard");',
        example_explanation: 'Prevents protocol-relative or external host redirects.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 3,
        exercise: {
          id: 'fs-redir-1',
          title: 'Sanitize Post-Login Redirect Path',
          prompt_markdown: 'Log result of `safeNext("https://evil.com")` (expected `"/dashboard"`).',
          language: 'javascript',
          starter_code: 'const safeNext = (p) => p;\nconsole.log(safeNext("https://evil.com"));\n',
          solution_code:
            'const safeNext = (p) => (typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard");\nconsole.log(safeNext("https://evil.com"));\n',
          solution_explanation: 'Blocks external URL and defaults safely to `"/dashboard"`.',
          hints: ['Check `p.startsWith("/") && !p.startsWith("//")`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'fs-redir-tc1',
              label: 'Outputs /dashboard',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '/dashboard',
            },
          ],
        },
      },
    ],
  },

  'postgresql-deep-dive': {
    theory_topics: [
      {
        title: '1. Relational Schemas, Foreign Keys & Constraints',
        summary: 'Enforce uniqueness, `CHECK`, and referential integrity inside the database.',
        key_points: [
          'Use `UNIQUE` and `FOREIGN KEY REFERENCES` so bad records are rejected automatically.',
        ],
      },
      {
        title: '2. Joins, Subqueries & Common Table Expressions (CTEs)',
        summary: 'Write readable multi-step queries using `WITH` CTEs.',
        key_points: [
          'CTEs break complex nested subqueries into clean named tables.',
        ],
      },
      {
        title: '3. Aggregations, `HAVING` & Window Functions',
        summary: 'Rank cohort rows with `ROW_NUMBER() OVER (...)` without collapsing rows.',
        key_points: [
          'Unlike `GROUP BY`, window functions preserve individual row identities.',
        ],
        code_snippet: 'SELECT branch, COUNT(*) FROM enrollments GROUP BY branch HAVING COUNT(*) >= 2;',
        snippet_language: 'sql',
      },
      {
        title: '4. Indexing (`CREATE INDEX`), `EXPLAIN` & Transactions',
        summary: 'Speed up lookups and guarantee atomic multi-step ACID updates.',
        key_points: [
          'Wrap multi-table updates inside `BEGIN ... COMMIT;` transactions.',
        ],
      },
    ],
    modules: [
      {
        slug: 'pg-having-agg',
        title: 'Module 1: HAVING & Group Analytics',
        description: 'Filtering aggregated cohorts.',
        sort_order: 1,
      },
      {
        slug: 'pg-cte-subquery',
        title: 'Module 2: CTEs (WITH) & Subqueries',
        description: 'Readable multi-step SQL queries.',
        sort_order: 2,
      },
      {
        slug: 'pg-indexing-constraints',
        title: 'Module 3: Indexes & Relational Constraints',
        description: 'Check constraints and lookup efficiency.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'pg-cte-top-earners',
        module_slug: 'pg-cte-subquery',
        title: 'Filtering with Common Table Expressions',
        concept_summary: 'Stage intermediate aggregates with `WITH branch_avg AS (...)`.',
        content_markdown: '### CTE Syntax\nDefine `WITH summary AS (SELECT ...)` above the outer `SELECT`.',
        example_code: 'WITH nums AS (SELECT 10 AS v UNION ALL SELECT 20) SELECT SUM(v) FROM nums;',
        example_explanation: 'Computes `30` cleanly using a CTE.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 65,
        sort_order: 2,
        exercise: {
          id: 'pg-cte-1',
          title: 'Use a CTE to Select Top Scorers',
          prompt_markdown: 'Select students with `xp >= 200` via a `WITH active_xp AS (...)` CTE returning 2 rows.',
          language: 'sql',
          starter_code:
            'CREATE TABLE learners (name TEXT, xp INT);\nINSERT INTO learners VALUES ("Ananya", 250), ("Rohan", 120), ("Kavya", 310);\n-- Write CTE query returning 2 rows\n',
          solution_code:
            'CREATE TABLE learners (name TEXT, xp INT);\nINSERT INTO learners VALUES ("Ananya", 250), ("Rohan", 120), ("Kavya", 310);\nWITH active_xp AS (SELECT name, xp FROM learners WHERE xp >= 200) SELECT * FROM active_xp ORDER BY xp DESC;\n',
          solution_explanation: 'CTE extracts Kavya and Ananya (2 rows).',
          hints: ['Define `WITH active_xp AS (SELECT name, xp FROM learners WHERE xp >= 200)`.'],
          xp_reward: 65,
          test_cases: [
            {
              id: 'pg-cte-tc1',
              label: 'Returns 2 rows',
              test_type: 'sql_row_count',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
      {
        slug: 'pg-unique-index-design',
        module_slug: 'pg-indexing-constraints',
        title: 'Indexing Columns for Fast Lookups',
        concept_summary: 'Add `CREATE INDEX` and `CHECK` constraints to keep queries fast and valid.',
        content_markdown: '### B-Tree Indexes\nCreate indexes on frequently filtered columns such as `branch` or `roll_no`.',
        example_code: 'CREATE TABLE roster (roll TEXT PRIMARY KEY, branch TEXT);\nCREATE INDEX idx_branch ON roster(branch);',
        example_explanation: 'Speeds up branch filtering without scanning full table.',
        difficulty: 'intermediate',
        estimated_minutes: 15,
        xp_reward: 60,
        sort_order: 3,
        exercise: {
          id: 'pg-idx-1',
          title: 'Query Indexed CSE Cohort',
          prompt_markdown: 'Create an index on `branch` and query `CSE` students (returning 2 rows).',
          language: 'sql',
          starter_code:
            'CREATE TABLE roster (roll TEXT PRIMARY KEY, name TEXT, branch TEXT);\nINSERT INTO roster VALUES ("1", "Sai", "CSE"), ("2", "Asha", "ECE"), ("3", "Vikram", "CSE");\n-- Create index & select CSE students\n',
          solution_code:
            'CREATE TABLE roster (roll TEXT PRIMARY KEY, name TEXT, branch TEXT);\nINSERT INTO roster VALUES ("1", "Sai", "CSE"), ("2", "Asha", "ECE"), ("3", "Vikram", "CSE");\nCREATE INDEX idx_roster_branch ON roster(branch);\nSELECT name FROM roster WHERE branch = "CSE";\n',
          solution_explanation: 'Indexes `branch` and returns 2 CSE students.',
          hints: ['Run `CREATE INDEX ...` followed by `SELECT name FROM roster WHERE branch = "CSE";`.'],
          xp_reward: 60,
          test_cases: [
            {
              id: 'pg-idx-tc1',
              label: 'Returns 2 rows',
              test_type: 'sql_row_count',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
    ],
  },

  'git-and-github': {
    theory_topics: [
      {
        title: '1. Commits, Snapshots & Staging Area',
        summary: 'Understand working tree -> `git add` staging -> `git commit` immutable snapshots.',
        key_points: [
          'Keep commits focused, atomic, and paired with descriptive messages.',
          'Never commit `.env.local` or API keys — always list secrets in `.gitignore`.',
        ],
      },
      {
        title: '2. Branching & Merging Workflows',
        summary: 'Develop features safely on feature branches without destabilizing `main`.',
        key_points: [
          '`git checkout -b feat/login` isolates work cleanly.',
        ],
      },
      {
        title: '3. Rebasing, Stashing & Merge Conflict Resolution',
        summary: 'Keep commit history linear and resolve `<<<<<<<` conflict markers confidently.',
        key_points: [
          'Inspect both incoming and current code before committing resolved files.',
        ],
      },
      {
        title: '4. Pull Requests, Code Reviews & CI Checks',
        summary: 'Automate lint, tests, and build verification before merging into `main`.',
        key_points: [
          'Run `npm run typecheck` and `npm test` before every push.',
        ],
      },
    ],
    modules: [
      {
        slug: 'git-snapshots',
        title: 'Module 1: Commit Graphs & Snapshots',
        description: 'Understanding parent links and staging.',
        sort_order: 1,
      },
      {
        slug: 'git-branches-ignore',
        title: 'Module 2: Gitignore Safety & Secrets Hygiene',
        description: 'Filtering tracked files cleanly.',
        sort_order: 2,
      },
      {
        slug: 'git-conflicts-pr',
        title: 'Module 3: Merge Conflict Markers & PR Hygiene',
        description: 'Resolving conflicts accurately.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'git-ignore-secret-guard',
        module_slug: 'git-branches-ignore',
        title: 'Detecting Ignored Files Before Commit',
        concept_summary: 'Verify secret files (`.env`, `.key`) are filtered out prior to `git add`.',
        content_markdown: '### Secret Hygiene\nFilter out paths ending in `.env` or `.local` cleanly.',
        example_code: 'files = ["app.py", ".env.local"]\nprint([f for f in files if not f.startswith(".env")])',
        example_explanation: 'Skips environment secret files cleanly.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 2,
        exercise: {
          id: 'git-ign-1',
          title: 'Filter Safe Trackable Files',
          prompt_markdown: 'Return list excluding `".env"` and `".env.local"` from `["src/a.ts", ".env.local", "README.md"]`.',
          language: 'python',
          starter_code:
            'files = ["src/a.ts", ".env.local", "README.md"]\nsafe = []\nprint(safe)\n',
          solution_code:
            'files = ["src/a.ts", ".env.local", "README.md"]\nsafe = [f for f in files if not f.startswith(".env")]\nprint(safe)\n',
          solution_explanation: 'Outputs `[\'src/a.ts\', \'README.md\']`.',
          hints: ['Exclude items where `f.startswith(".env")`.'],
          xp_reward: 50,
          test_cases: [
            {
              id: 'git-ign-tc1',
              label: 'Excludes .env.local',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: "['src/a.ts', 'README.md']",
            },
          ],
        },
      },
      {
        slug: 'git-conflict-marker-check',
        module_slug: 'git-conflicts-pr',
        title: 'Scanning Files for Merge Conflict Markers',
        concept_summary: 'Detect leftover `<<<<<<<` or `>>>>>>>` markers automatically before committing.',
        content_markdown: '### Automated Hygiene\nCI checks scan modified source files for conflict markers.',
        example_code: 'line = "<<<<<<< HEAD"\nprint(line.startswith("<<<<<<<"))',
        example_explanation: 'Flags unresolved Git conflict markers.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 3,
        exercise: {
          id: 'git-conf-1',
          title: 'Verify Clean Source Text',
          prompt_markdown: 'Implement `has_conflict(text)` returning `True` if `"<<<<<<<"` appears in `text`. Test `"a\\n<<<<<<< HEAD"` and `"clean code"`.',
          language: 'python',
          starter_code: 'def has_conflict(text):\n    return False\n\nprint(has_conflict("a\\n<<<<<<< HEAD"), has_conflict("clean code"))\n',
          solution_code: 'def has_conflict(text):\n    return "<<<<<<<" in text or ">>>>>>>" in text\n\nprint(has_conflict("a\\n<<<<<<< HEAD"), has_conflict("clean code"))\n',
          solution_explanation: 'Prints `True False`.',
          hints: ['Check `"<<<<<<<" in text`.'],
          xp_reward: 50,
          test_cases: [
            {
              id: 'git-conf-tc1',
              label: 'Outputs True False',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: 'True False',
            },
          ],
        },
      },
    ],
  },

  'linux-fundamentals': {
    theory_topics: [
      {
        title: '1. Shell Navigation, Streams (`stdin/stdout/stderr`) & Pipes',
        summary: 'Chain commands cleanly with `|` pipes and `>` output redirection.',
        key_points: [
          '`grep pattern file.log | wc -l` counts matching lines without temporary files.',
        ],
      },
      {
        title: '2. POSIX File Permissions (`rwx` & `chmod`)',
        summary: 'Understand Owner / Group / Other permission bits (`4=read, 2=write, 1=exec`).',
        key_points: [
          '`chmod 755 script.sh` grants owner `rwx`, group `r-x`, others `r-x`.',
        ],
        code_snippet: '# 7 = 4+2+1 (rwx), 5 = 4+1 (r-x)',
        snippet_language: 'python',
      },
      {
        title: '3. Process Management, Signals & Ports',
        summary: 'Inspect running services (`ps`, `ss`) and stop cleanly with SIGTERM before SIGKILL.',
        key_points: [
          'Never leave orphan background processes holding application ports.',
        ],
      },
      {
        title: '4. Environment Variables & Log Inspection',
        summary: 'Separate configuration (`PORT`, `NODE_ENV`) from application source code cleanly.',
        key_points: [
          'Use `tail -n 50 app.log` to diagnose production crashes quickly.',
        ],
      },
    ],
    modules: [
      {
        slug: 'linux-perms',
        title: 'Module 1: Permissions & Octal Modes',
        description: 'Decoding rwx permission masks.',
        sort_order: 1,
      },
      {
        slug: 'linux-logs-grep',
        title: 'Module 2: Log Filtering & Stream Pipelines',
        description: 'Extracting ERROR entries cleanly.',
        sort_order: 2,
      },
      {
        slug: 'linux-env-ports',
        title: 'Module 3: Environment Config & Processes',
        description: 'Parsing PATH and config pairs.',
        sort_order: 3,
      },
    ],
    additional_lessons: [
      {
        slug: 'linux-log-error-counter',
        module_slug: 'linux-logs-grep',
        title: 'Filtering Server Log Streams',
        concept_summary: 'Filter `[ERROR]` lines from application logs cleanly like `grep -c`.',
        content_markdown: '### Log Grep Pattern\nScan lines cleanly to summarize errors by count.',
        example_code: 'logs = ["INFO ok", "ERROR timeout"]\nprint(sum(1 for l in logs if "ERROR" in l))',
        example_explanation: 'Counts error lines cleanly.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 2,
        exercise: {
          id: 'linux-log-1',
          title: 'Count Error Entries in Log',
          prompt_markdown: 'Count lines containing `"ERROR"` in `["INFO start", "ERROR db down", "ERROR timeout", "INFO retry"]`. Print `2`.',
          language: 'python',
          starter_code:
            'lines = ["INFO start", "ERROR db down", "ERROR timeout", "INFO retry"]\nprint(0)\n',
          solution_code:
            'lines = ["INFO start", "ERROR db down", "ERROR timeout", "INFO retry"]\nprint(sum(1 for l in lines if "ERROR" in l))\n',
          solution_explanation: 'Counts matching log lines -> `2`.',
          hints: ['Use `sum(1 for l in lines if "ERROR" in l)`.'],
          xp_reward: 50,
          test_cases: [
            {
              id: 'linux-log-tc1',
              label: 'Outputs 2',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '2',
            },
          ],
        },
      },
      {
        slug: 'linux-path-splitter',
        module_slug: 'linux-env-ports',
        title: 'Splitting POSIX PATH Entries',
        concept_summary: 'Parse colon-separated `$PATH` directories and check lookup order.',
        content_markdown: '### Binary Lookup\nShell searches directories left-to-right on `:`.',
        example_code: 'print("/usr/bin:/bin".split(":"))',
        example_explanation: 'Splits POSIX PATH into ordered directories.',
        difficulty: 'beginner',
        estimated_minutes: 12,
        xp_reward: 50,
        sort_order: 3,
        exercise: {
          id: 'linux-path-1',
          title: 'Count Directories in PATH',
          prompt_markdown: 'Split `"/usr/local/bin:/usr/bin:/bin"` on `":"` and print the count `3`.',
          language: 'python',
          starter_code: 'path = "/usr/local/bin:/usr/bin:/bin"\nprint(0)\n',
          solution_code: 'path = "/usr/local/bin:/usr/bin:/bin"\nprint(len([p for p in path.split(":") if p]))\n',
          solution_explanation: 'Splits cleanly on `:` -> `3`.',
          hints: ['Use `path.split(":")` and `len(...)`.'],
          xp_reward: 50,
          test_cases: [
            {
              id: 'linux-path-tc1',
              label: 'Outputs 3',
              test_type: 'stdout_exact',
              input_data: '',
              expected_output: '3',
            },
          ],
        },
      },
    ],
  },
};
