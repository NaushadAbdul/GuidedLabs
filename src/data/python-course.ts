import type { CourseDefinition } from '@/types/database';

export const PYTHON_PROGRAMMING_COURSE: CourseDefinition = {
  slug: 'python-programming',
  title: 'Python Programming (Complete Handbook: Basics to OOP)',
  subtitle:
    'Learn Python 3 from scratch following Chapters 1–13: variables, strings, collections, loops, functions, file I/O, OOP, inheritance, exceptions & functional tools',
  description:
    'Complete interactive Python curriculum grounded in The Ultimate Python Handbook (Chapters 1–13), enriched with Amrita Sai College student scenarios, visual IPO & OOP diagrams, line-by-line walkthroughs, flowcharts, quizzes, and live browser Python execution.',
  category: 'Programming Fundamentals',
  difficulty: 'beginner',
  status: 'published',
  estimated_hours: 16,
  xp_reward: 650,
  prerequisites: [],
  learning_objectives: [
    'Use Python modules, variables, 5 core data types, typecasting, input(), and string slicing cleanly',
    'Organize structured data using lists, tuples, dictionaries, and sets with control-flow loops',
    'Design reusable functions, recursive solutions, and safe file I/O workflows',
    'Architect real-world Object-Oriented systems with classes, __init__, inheritance, @property, polymorphism, and exception handling',
  ],
  completion_criteria:
    'Complete all 10 interactive lessons across Modules 1–3 and pass every coding test suite and quiz.',
  primary_language: 'python',
  included_projects: [
    'student-marks-grade-calculator',
    'shopping-bill-calculator',
    'simple-banking-application',
    'employee-management-system',
    'student-management-system',
  ],
  theory_topics: [
    {
      title: 'Module 1: Foundations, Data Types, Operators & Strings (Handbook Ch 1–3)',
      summary:
        'Covers what programming is, Python features, modules & pip, REPL, comments, 5 primary data types, arithmetic/logical operators, typecasting, input(), string slicing, and escape sequences.',
      key_points: [
        'PDF Ch 1: Modules (`os`, `random`, external `flask`), `pip`, `#` single-line & `""" """` multi-line comments.',
        'PDF Ch 2: `int`, `float`, `str`, `bool`, `None`; identifier naming rules; `input()` always returns a `str`.',
        'PDF Ch 3: Zero-based & negative indexing (`-1`), slicing `s[start:end:step]`, `len()`, `find()`, `replace()`, `\\n` & `\\t`.',
      ],
      code_snippet:
        'name = "Amrita Sai"\nprint(name[0:6], name[-3:])\nprint(f"Length: {len(name)}")',
      snippet_language: 'python',
    },
    {
      title: 'Module 2: Collections, Branching, Loops, Functions & File I/O (Handbook Ch 4–9)',
      summary:
        'Covers mutable lists & immutable tuples (`(1,)`), key-value dicts & unique sets, `if/elif/else`, `while`/`for` with `range()`, `break`/`continue`/`pass`, `def`/recursion, and `with open()` File I/O.',
      key_points: [
        'PDF Ch 4–5: `list` (`append`, `sort`, `pop`) vs `tuple` (`count`, `index`); `dict.get()` vs `set.union()`/`intersection()`.',
        'PDF Ch 6–7: Decision trees with `if/elif/else`, loop control statements, and `for ... else`.',
        'PDF Ch 8–9: Reusable functions, default parameters, recursive Factorial tree, and safe file context managers (`with open()`).',
      ],
      code_snippet:
        'def grade(score: int) -> str:\n    return "A" if score >= 90 else "Pass" if score >= 50 else "Retry"\nprint(grade(92))',
      snippet_language: 'python',
    },
    {
      title: 'Module 3: Object-Oriented & Modern Functional Python (Handbook Ch 10–13)',
      summary:
        'Covers OOP blueprints (`class`, objects, `__init__`, `self`, `@staticmethod`), Inheritance (`super()`, Single/Multiple/Multilevel), Encapsulation (`@property`), Polymorphism (`__add__`, `__str__`), Exceptions (`try/except/finally`), Comprehensions, and `lambda`/`map`/`filter`/`reduce`.',
      key_points: [
        'PDF Ch 10–11: DRY OOP design, instance attribute lookup over class attributes, `super()`, `@property` validation, dunder overloading.',
        'PDF Ch 12–13: Exception safety (`try/except/else/finally`), type hints, `enumerate()`, list comprehensions, `map/filter/reduce`.',
      ],
      code_snippet:
        'class Student:\n    def __init__(self, name: str, cgpa: float):\n        self.name = name\n        self.cgpa = cgpa\n    def summary(self) -> str:\n        return f"{self.name}: {self.cgpa}"\nprint(Student("Diya", 9.1).summary())',
      snippet_language: 'python',
    },
  ],
  modules: [
    {
      slug: 'py-module-1',
      title: 'Module 1: Foundations, Data Types & Strings',
      description:
        'Handbook Intro & Chapters 1–3: Python environment, modules, comments, variables, data types, operators, typecasting, input(), and string slicing.',
      sort_order: 1,
    },
    {
      slug: 'py-module-2',
      title: 'Module 2: Collections, Loops, Functions & File I/O',
      description:
        'Handbook Chapters 4–9: Lists, tuples, dictionaries, sets, if/elif/else, while/for loops, functions, recursion, and File I/O.',
      sort_order: 2,
    },
    {
      slug: 'py-module-3',
      title: 'Module 3: OOP & Modern Python Power Tools',
      description:
        'Handbook Chapters 10–13: Classes, __init__, self, Inheritance, super(), @property Encapsulation, Polymorphism, Exceptions, and map/filter/reduce.',
      sort_order: 3,
    },
  ],
  lessons: [
    // =========================================================================
    // LESSON 1: Intro + Ch 1 — Syntax, Modules, Comments & pip
    // =========================================================================
    {
      slug: 'python-syntax-modules-pip',
      module_slug: 'py-module-1',
      title: 'Python Syntax, Modules, Comments & REPL',
      concept_summary:
        'Write clean first Python programs using comments, built-in vs external modules (`pip`), and formatted console output.',
      content_markdown: `### Handbook Intro & Chapter 1: Modules, Comments & pip
- **Programming** tells a computer step-by-step how to process inputs into useful output.
- **Python** is a simple, readable, cross-platform, open-source high-level language created by Guido van Rossum.
- A **Module** is a file containing tested Python code written by someone else that you can ` + '`import`' + `:
  - **Built-in Modules** ship inside Python (e.g., ` + '`math`' + `, ` + '`os`' + `, ` + '`random`' + `).
  - **External Modules** are installed via ` + '`pip install <package>`' + ` (e.g., ` + '`flask`' + `, ` + '`numpy`' + `).
- **Comments**: ` + '`#`' + ` creates a single-line comment; triple quotes ` + '`""" ... """`' + ` document multi-line notes.`,
      example_code: `# Built-in math module example (Handbook Ch 1)
import math

college = "Amrita Sai Institute"
radius = 7
area = round(math.pi * radius * radius, 2)
print(college)
print("Lab Circle Area:", area)`,
      example_explanation:
        '`import math` loads Python’s built-in mathematics library without external `pip` installation. `print()` displays text and computed values line by line.',
      difficulty: 'beginner',
      estimated_minutes: 15,
      xp_reward: 50,
      sort_order: 1,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Intro & Chapter 1 (Modules, Comments & pip, pp. 6–9)',
        what_you_will_learn: [
          'Why Python prioritizes readable English-like syntax and clean indentation',
          'Difference between Built-in Modules (`math`, `os`, `random`) and External `pip` packages (`flask`)',
          'How to write single-line (`#`) and multi-line comments (`"""..."""`)',
          'How to print text and computed calculations with `print()`',
        ],
        simple_explanation:
          'Imagine cooking in a hostel kitchen: instead of growing spices yourself, you open jars already prepared in the rack (`import math`). Modules let your Python program borrow battle-tested tools in one line so you write less code with fewer bugs.',
        real_life_example: {
          scenario: 'Campus Event Welcome & Seating Banner',
          story:
            'When the coding club prints a welcome banner for freshers along with a quick circular stage area calculation, Python loads `math` for `pi` and skips any `#` organizer notes.',
          code_connection:
            '`import math` provides accurate `math.pi`, `#` notes stay invisible in output, and `print(...)` displays the formatted result.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Module Import & Execution Pipeline',
          caption: 'Python reads from top to bottom, ignoring comments and loading requested modules.',
          input: ['Source file banner.py', 'Built-in math module'],
          process: ['Skip # comments', 'Load math.pi constant', 'Compute area = pi * r * r'],
          output: ['Console line 1: Amrita Sai Institute', 'Console line 2: Lab Circle Area: 153.94'],
        },
        code_walkthrough: [
          { line: '# Built-in math module example', explanation: 'Comment ignored by Python; explains intent to humans.' },
          { line: 'import math', explanation: 'Loads Python’s built-in math library into memory.' },
          { line: 'college = "Amrita Sai Institute"', explanation: 'Stores text in a variable named `college`.' },
          { line: 'area = round(math.pi * radius * radius, 2)', explanation: 'Multiplies pi * r^2 and rounds to 2 decimals.' },
          { line: 'print("Lab Circle Area:", area)', explanation: 'Displays label and calculated value.' },
        ],
        expected_output: `Amrita Sai Institute
Lab Circle Area: 153.94`,
        suggested_modifications: [
          'Change `radius` to `10` and verify the new area.',
          'Import `random` and print `random.randint(1, 6)` like a dice roll.',
        ],
        common_mistakes: [
          {
            wrong: 'Print("Hello")',
            why: 'Python is case-sensitive; `Print` with a capital `P` raises a `NameError`.',
            fix: 'Always write `print("Hello")` in lowercase.',
          },
          {
            wrong: 'Import flask without installing it in an offline environment',
            why: 'External modules require `pip install` unless already installed.',
            fix: 'Use Python’s built-in standard library modules (`math`, `random`, `datetime`) when no package install is needed.',
          },
        ],
        quick_quiz: [
          {
            id: 'py1-q1',
            prompt: 'Which command installs an external Python module like `flask` from the terminal?',
            options: ['import pip flask', 'pip install flask', 'python add flask', 'include flask'],
            correctIndex: 1,
            explanation: 'As taught in Chapter 1, `pip` is Python’s package manager: run `pip install flask`.',
          },
          {
            id: 'py1-q2',
            prompt: 'Which symbol starts a single-line comment in Python?',
            options: ['//', '/*', '#', '--'],
            correctIndex: 2,
            explanation: 'Python uses `#` for single-line comments (unlike C/Java which use `//`).',
          },
        ],
        challenge_problem: {
          title: 'Multi-Line Campus Greeting',
          prompt: 'Use triple-quoted strings (`"""..."""`) inside `print()` to print a 2-line greeting cleanly.',
          starter_code: `print("""Welcome to ASIST Guided Labs!
Track: Python Programming""")`,
          expected_hint: 'Triple double quotes `"""..."""` preserve line breaks automatically inside `print()`.',
        },
        summary_points: [
          'Python programs execute line by line through the interpreter.',
          'Built-in modules (`math`, `os`, `random`) come pre-installed; external packages use `pip`.',
          'Use `#` comments to explain why your code exists.',
        ],
      },
      exercise: {
        id: 'py-mod-1',
        title: 'Print Campus Lab Welcome & Square Root',
        prompt_markdown: `Import Python's built-in \`math\` module. Print two exact lines:
1. \`ASIST Python Lab\`
2. \`Sqrt(144) = 12.0\` (computed using \`math.sqrt(144)\`).`,
        language: 'python',
        starter_code: `import math

# Print the welcome line and square root of 144
`,
        solution_code: `import math

print("ASIST Python Lab")
print(f"Sqrt(144) = {math.sqrt(144)}")`,
        solution_explanation:
          '`math.sqrt(144)` returns `12.0` as a float, and the f-string formats it cleanly beside `Sqrt(144) =`.',
        hints: [
          'Call `print("ASIST Python Lab")` on the first output line.',
          'Compute `math.sqrt(144)` inside an f-string: `print(f"Sqrt(144) = {math.sqrt(144)}")`.',
        ],
        xp_reward: 50,
        test_cases: [
          {
            id: 'py-mod-1-tc1',
            label: 'Prints lab header and sqrt(144) = 12.0',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'ASIST Python Lab\nSqrt(144) = 12.0',
          },
          {
            id: 'py-mod-1-tc2',
            label: 'Imports math module',
            test_type: 'code_pattern',
            input_data: '',
            expected_output: 'import math',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 2: Ch 2 — Variables, 5 Data Types, Operators, Typecasting & input()
    // =========================================================================
    {
      slug: 'variables-datatypes-operators-input',
      module_slug: 'py-module-1',
      title: 'Variables, Data Types, Operators & input()',
      concept_summary:
        'Store student marks and text in variables across Python’s 5 primary types, convert `input()` strings with `int()`/`float()`, and compute results with operators.',
      content_markdown: `### Handbook Chapter 2: Variables, Types & Operators
- A **Variable** names a container in memory (\`student_name = "Kavya"\`).
- **Five Primary Data Types**:
  1. ` + '`int`' + ` (whole numbers: ` + '`85`' + `, ` + '`-4`' + `)
  2. ` + '`float`' + ` (decimals: ` + '`9.25`' + `)
  3. ` + '`str`' + ` (text: ` + '`"CSE-AIML"`' + `)
  4. ` + '`bool`' + ` (` + '`True`' + ` or ` + '`False`' + `)
  5. ` + '`None`' + ` (empty / missing value)
- **Typecasting & ` + '`input()`' + `**: ` + '`input()`' + ` **always returns a ` + '`str`' + `**, even if the student types ` + '`90`' + `! Convert it using ` + '`int(...)`' + ` or ` + '`float(...)`' + ` before adding numbers.`,
      example_code: `# Student Marks Calculator (Real-Life Example + Handbook Ch 2)
student = input("Student Name: ")
math_marks = int(input("Math Marks: "))
python_marks = int(input("Python Marks: "))

total = math_marks + python_marks
average = total / 2
passed = average >= 40

print(f"{student} -> Total: {total}, Average: {average:.1f}, Passed: {passed}")`,
      example_explanation:
        'Notice `int(input(...))` converts typed text like `"84"` into an integer `84` so `+` performs addition instead of gluing strings together (`"84" + "90" = "8490"`).',
      difficulty: 'beginner',
      estimated_minutes: 18,
      xp_reward: 65,
      sort_order: 2,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapter 2 (Variables, Data Types, Operators & input(), pp. 10–12)',
        what_you_will_learn: [
          'How to follow Python identifier rules (letters, digits, underscore; cannot start with a digit)',
          'All 5 core Python types (`int`, `float`, `str`, `bool`, `None`) and inspecting with `type()`',
          'Arithmetic (`+`, `-`, `*`, `/`, `//`, `%`), Assignment (`+=`), Comparison (`==`, `>=`), and Logical (`and`, `or`, `not`) operators',
          'Why `input()` returns `str` and how `int()` / `float()` typecasting prevents concatenation bugs',
        ],
        simple_explanation:
          'Think of `int("84")` like unwrapping a number written on a paper slip (`"84"`) and placing it onto a calculator. Without `int()`, adding two slips simply tapes `"84"` next to `"90"` to make `"8490"`.',
        real_life_example: {
          scenario: 'Semester Subject Marks Calculator',
          story:
            'A B.Tech student enters their name and two subject scores. The program converts both scores into integers, adds them, divides by 2 for the average, and computes a boolean pass check.',
          code_connection:
            '`total = math_marks + python_marks`, `average = total / 2`, and `passed = average >= 40` mirror real exam evaluation.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Marks Input -> Typecast -> Result Flow',
          input: ['Name: "Rohan" (str)', 'Math: "84" (str)', 'Python: "90" (str)'],
          process: ['int("84") -> 84', 'int("90") -> 90', 'total = 174, avg = 87.0', '87.0 >= 40 -> True'],
          output: ['Rohan -> Total: 174, Average: 87.0, Passed: True'],
        },
        variable_boxes: [
          { name: 'raw_mark', type: 'str', before: '(empty)', after: '"84"', explanation: 'input() always produces text first' },
          { name: 'math_marks', type: 'int', before: 'raw text', after: '84', explanation: 'int() converts string to whole number' },
          { name: 'average', type: 'float', before: '174 / 2', after: '87.0', explanation: 'Division (/) always produces a float' },
          { name: 'passed', type: 'bool', before: 'average >= 40', after: 'True', explanation: 'Comparison returns bool' },
        ],
        code_walkthrough: [
          { line: 'math_marks = int(input("Math Marks: "))', explanation: 'Reads input text and converts immediately to integer.' },
          { line: 'total = math_marks + python_marks', explanation: 'Adds two integers mathematically.' },
          { line: 'average = total / 2', explanation: 'Single slash `/` always yields a floating-point decimal.' },
          { line: 'passed = average >= 40', explanation: 'Evaluates comparison to `True` or `False`.' },
        ],
        expected_output: `Rohan -> Total: 174, Average: 87.0, Passed: True`,
        suggested_modifications: [
          'Use `//` (floor division) instead of `/` to see whole-number quotient `87`.',
          'Add a third subject `c_marks` and divide `total / 3`.',
        ],
        common_mistakes: [
          {
            wrong: 'a = input("Score 1: "); b = input("Score 2: "); print(a + b)',
            why: 'Without `int()`, typing `50` and `40` prints `5040` (string concatenation) instead of `90`!',
            fix: 'Convert inputs with `int(input(...))` or `float(input(...))`.',
          },
          {
            wrong: '1student = "Asha"',
            why: 'Identifiers cannot start with a digit or contain spaces.',
            fix: 'Rename to `student_1 = "Asha"`.',
          },
        ],
        quick_quiz: [
          {
            id: 'py2-q1',
            prompt: 'What data type does `input("Enter age: ")` return if the user types `19`?',
            options: ['int', 'float', 'str', 'bool'],
            correctIndex: 2,
            explanation: '`input()` ALWAYS returns a `str` (`"19"`), so you must cast with `int()` for math.',
          },
          {
            id: 'py2-q2',
            prompt: 'Which variable name is INVALID in Python?',
            options: ['_roll_no', 'year2', '2nd_year', 'student_gpa'],
            correctIndex: 2,
            explanation: 'Variable identifiers cannot begin with a digit (`2nd_year` causes a SyntaxError).',
          },
        ],
        challenge_problem: {
          title: 'Remainder & Average Check',
          prompt: 'Print both the remainder when `89` is divided by `10` (`%`) and `type(average)`.',
          starter_code: `score = 89
print("Last digit:", score % 10)
avg = score / 2
print("Type:", type(avg))`,
          expected_hint: 'Use `%` (modulo) for remainder and `type(avg)` to inspect `<class \'float\'>`.',
        },
        summary_points: [
          'Python has 5 core types: `int`, `float`, `str`, `bool`, `None`.',
          'Always wrap `input()` in `int()` or `float()` before arithmetic.',
          '`=` assigns values, while `==` compares equality.',
        ],
      },
      exercise: {
        id: 'py-var-2',
        title: 'Calculate Student Total & Percentage',
        prompt_markdown: `Write a function \`calculate_report(name, m1, m2, m3)\` that computes \`total = m1 + m2 + m3\` and \`percent = round((total / 300) * 100, 1)\` and returns the formatted string:
\`"<name>: <total>/300 (<percent>%)"\`

Call and print \`calculate_report("Ananya", 85, 90, 95)\`.`,
        language: 'python',
        starter_code: `def calculate_report(name, m1, m2, m3):
    # Compute total and percentage, then return formatted string
    pass

print(calculate_report("Ananya", 85, 90, 95))
`,
        solution_code: `def calculate_report(name, m1, m2, m3):
    total = int(m1) + int(m2) + int(m3)
    percent = round((total / 300) * 100, 1)
    return f"{name}: {total}/300 ({percent}%)"

print(calculate_report("Ananya", 85, 90, 95))`,
        solution_explanation:
          'Casting ensures even string inputs work safely, `(total / 300) * 100` computes percentage, and `round(..., 1)` formats one decimal place.',
        hints: [
          'Compute `total = int(m1) + int(m2) + int(m3)`.',
          'Return `f"{name}: {total}/300 ({percent}%)"`.',
        ],
        xp_reward: 65,
        test_cases: [
          {
            id: 'py-var-2-tc1',
            label: 'Prints Ananya: 270/300 (90.0%)',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Ananya: 270/300 (90.0%)',
          },
          {
            id: 'py-var-2-tc2',
            label: 'Handles string or decimal inputs accurately',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert calculate_report("Vikram", "60", 60, 60) == "Vikram: 180/300 (60.0%)"',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 3: Ch 3 — Strings, Indexing, Slicing & Built-in String Methods
    // =========================================================================
    {
      slug: 'strings-slicing-escapes',
      module_slug: 'py-module-1',
      title: 'Strings, Slicing, Skip Indexing & Escapes',
      concept_summary:
        'Extract roll-number codes and clean student names using indexing, slicing `[start:end:step]`, built-in string methods, and escape sequences.',
      content_markdown: `### Handbook Chapter 3: Strings
- Strings can use single (` + "`'a'`" + `), double (` + '`"a"`' + `), or triple (` + '`"""a"""`' + `) quotes.
- **Indexing**: First character is at index ` + '`0`' + `; last character is ` + '`-1`' + `.
- **String Slicing**: ` + '`text[start:end]`' + ` includes ` + '`start`' + ` and **stops before ` + '`end`' + `**.
- **Slicing with Skip Value**: ` + '`text[start:end:step]`' + ` jumps by ` + '`step`' + ` characters (e.g., ` + '`"0123456"[1:6:2]`' + ` -> ` + '`"135"`' + `).
- **Key Functions**: ` + '`len(s)`' + `, ` + '`s.endswith(...)`' + `, ` + '`s.count(...)`' + `, ` + '`s.capitalize()`' + `, ` + '`s.find(...)`' + `, ` + '`s.replace(old, new)`' + `.
- **Escape Sequences**: ` + '`\\n`' + ` (newline), ` + '`\\t`' + ` (tab), ` + '`\\\'`' + ` (quote), ` + '`\\\\`' + ` (backslash).`,
      example_code: `roll = "24AS1A0501"
year_code = roll[:2]       # "24"
branch_code = roll[6:8]    # "05" (CSE)
serial = roll[-2:]         # "01"

print("Year:", year_code, "Branch:", branch_code, "Serial:", serial)
notice = "dear student,\\n\\tWelcome to Coding Lab!"
print(notice.capitalize())`,
      example_explanation:
        'Slices extract substrings cleanly without loops: `roll[:2]` starts at index `0` up to `2` (excluding `2`). Negative index `-2:` reads the last two characters.',
      difficulty: 'beginner',
      estimated_minutes: 16,
      xp_reward: 60,
      sort_order: 3,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapter 3 (Strings, Indexing, Slicing & Escapes, pp. 13–16)',
        what_you_will_learn: [
          'How positive (`0..n-1`) and negative (`-1..-n`) character indexing work',
          'How `[start:end]` excludes `end` and how `[start:end:step]` skips characters',
          'How to transform strings using `len()`, `endswith()`, `count()`, `capitalize()`, `find()`, and `replace()`',
          'How `\\n` and `\\t` format multi-line reports cleanly',
        ],
        simple_explanation:
          'Imagine train coaches numbered `0, 1, 2, 3...`. Slicing `train[1:4]` detaches coaches 1, 2, and 3—always stopping *just before* coach 4!',
        real_life_example: {
          scenario: 'Roll Number Decoder for College Attendance Sheet',
          story:
            'Every Amrita Sai roll number encodes admission year, branch code, and roll serial (`24AS1A0501`). Using slicing, Python separates admission batch `24`, department `05`, and roll `01` automatically.',
          code_connection:
            '`roll[:2]` grabs characters 0 and 1, while `roll[-2:]` reads from two steps before the end.',
        },
        visual_diagram: {
          kind: 'memory',
          title: 'Index Cells for "24AS1A"',
          caption: 'Top row shows forward index (0..5); slicing [0:2] captures indices 0 and 1.',
          cells: [
            { address: 'idx 0 / -6', label: 'roll[0]', value: "'2'", highlight: true },
            { address: 'idx 1 / -5', label: 'roll[1]', value: "'4'", highlight: true },
            { address: 'idx 2 / -4', label: 'roll[2]', value: "'A'" },
            { address: 'idx 3 / -3', label: 'roll[3]', value: "'S'" },
            { address: 'idx 4 / -2', label: 'roll[4]', value: "'1'" },
            { address: 'idx 5 / -1', label: 'roll[5]', value: "'A'" },
          ],
        },
        code_walkthrough: [
          { line: 'year_code = roll[:2]', explanation: 'Omitting `start` defaults to 0, taking indices 0 and 1.' },
          { line: 'branch_code = roll[6:8]', explanation: 'Reads indices 6 and 7 (`"05"`).' },
          { line: 'serial = roll[-2:]', explanation: 'Negative slice takes the final 2 characters.' },
          { line: 'notice.replace("student", "learner")', explanation: 'Strings are immutable; methods return a new transformed string.' },
        ],
        expected_output: `Year: 24 Branch: 05 Serial: 01
Dear student,
\tWelcome to coding lab!`,
        suggested_modifications: [
          'Use `roll[::-1]` to reverse the entire roll number string.',
          'Check `roll.endswith("01")` and `roll.count("A")`.',
        ],
        common_mistakes: [
          {
            wrong: 's = "hello"; s[0] = "H"',
            why: 'Python strings are immutable (cannot modify a character in place).',
            fix: 'Create a new string: `s = "H" + s[1:]` or use `s.capitalize()`.',
          },
          {
            wrong: 'Assuming `name[0:3]` returns 4 characters',
            why: 'The stop index `3` is exclusive, so `[0:3]` returns indices 0, 1, 2 (3 characters).',
            fix: 'Add 1 to your desired final character index when slicing.',
          },
        ],
        quick_quiz: [
          {
            id: 'py3-q1',
            prompt: 'What does `"amazing"[1:6:2]` evaluate to (exact example from Handbook Ch 3)?',
            options: ['"mzn"', '"ai"', '"mzng"', '"maa"'],
            correctIndex: 0,
            explanation: 'Indices `1, 3, 5` of `"amazing"` are `m`, `z`, `n` -> `"mzn"`.',
          },
          {
            id: 'py3-q2',
            prompt: 'What does `"python".find("z")` return when a substring is not found?',
            options: ['0', 'None', '-1', 'Error'],
            correctIndex: 2,
            explanation: '`str.find()` safely returns `-1` when no match exists.',
          },
        ],
        challenge_problem: {
          title: 'Clean Double Spaces Notice',
          prompt: 'Write a snippet that replaces double spaces `"  "` in `"Welcome  to  Lab"` with single spaces `" "` and prints the index of `"Lab"`.',
          starter_code: `msg = "Welcome  to  Lab"
cleaned = msg.replace("  ", " ")
print(cleaned)
print(cleaned.find("Lab"))`,
          expected_hint: 'Chain `.replace("  ", " ")` and `.find("Lab")`.',
        },
        summary_points: [
          'Positive indices start at `0`; negative indices count backwards from `-1`.',
          'Slice `s[start:end:step]` excludes `end`.',
          'Strings are immutable: string methods return new strings rather than mutating old ones.',
        ],
      },
      exercise: {
        id: 'py-str-3',
        title: 'Parse Student Email & Username Handle',
        prompt_markdown: `Write \`format_badge(full_name, email)\` that:
1. Strips spaces and capitalizes \`full_name\` cleanly (\`full_name.strip().title()\`),
2. Extracts the username before \`@\` using \`find("@")\` and string slicing,
3. Returns \`"<CleanName> | @<username>"\`.

Print \`format_badge("  kiran rao  ", "kiran.rao@gmail.com")\`.`,
        language: 'python',
        starter_code: `def format_badge(full_name, email):
    # Extract username before '@' and format cleanly
    return ""

print(format_badge("  kiran rao  ", "kiran.rao@gmail.com"))
`,
        solution_code: `def format_badge(full_name, email):
    clean = full_name.strip().title()
    at_pos = email.find("@")
    handle = email[:at_pos] if at_pos != -1 else email
    return f"{clean} | @{handle}"

print(format_badge("  kiran rao  ", "kiran.rao@gmail.com"))`,
        solution_explanation:
          '`strip()` removes leading/trailing spaces, `title()` capitalizes each word, and `email[:email.find("@")]` slices everything before `@`.',
        hints: [
          'Find `@` index with `at_pos = email.find("@")`.',
          'Slice the email from start to `at_pos`: `email[:at_pos]`.',
        ],
        xp_reward: 65,
        test_cases: [
          {
            id: 'py-str-3-tc1',
            label: 'Prints Kiran Rao | @kiran.rao',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Kiran Rao | @kiran.rao',
          },
          {
            id: 'py-str-3-tc2',
            label: 'Works for any student email handle',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert format_badge("diya menon", "diya24@outlook.com") == "Diya Menon | @diya24"',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 4: Ch 4 & Ch 5 — Lists, Tuples, Dictionaries & Sets
    // =========================================================================
    {
      slug: 'lists-tuples-dicts-sets',
      module_slug: 'py-module-2',
      title: 'Lists, Tuples, Dictionaries & Sets',
      concept_summary:
        'Master Python’s four built-in collection types—ordered mutable Lists, immutable Tuples, key-value Dictionaries, and unique Sets.',
      content_markdown: `### Handbook Chapters 4 & 5: Collections
1. **Lists (` + '`[...]`' + `)**: Ordered, mutable containers supporting mixed data types.
   - Methods: ` + '`append()`' + `, ` + '`insert(idx, val)`' + `, ` + '`sort()`' + `, ` + '`reverse()`' + `, ` + '`pop(idx)`' + `, ` + '`remove(val)`' + `.
2. **Tuples (` + '`(...)`' + `)**: Ordered, **immutable** containers!
   - Crucial Rule: a single-item tuple needs a trailing comma: ` + '`single = (1,)`' + ` (without the comma, ` + '`(1)`' + ` is just an integer!).
   - Methods: ` + '`count(val)`' + `, ` + '`index(val)`' + `.
3. **Dictionaries (` + '`{key: value}`' + `)**: Fast key-value mappings with no duplicate keys.
   - Safe Lookup: ` + '`menu.get("Waffle", 0)`' + ` returns ` + '`0`' + ` instead of crashing on a missing key (` + '`menu["Waffle"]`' + `).
   - Methods: ` + '`items()`' + `, ` + '`keys()`' + `, ` + '`update()`' + `.
4. **Sets (` + '`{a, b}`' + `)**: Unordered collections of **unique** elements (` + '`empty = set()`' + `).
   - Operations: ` + '`add()`' + `, ` + '`remove()`' + `, ` + '`union()`' + `, ` + '`intersection()`' + `.`,
      example_code: `# Waffle Shop Menu & Order Cart (Handbook Ch 4-5)
menu = {"Classic Waffle": 120, "Choco Overload": 160, "Berry Waffle": 150}
cart = ["Classic Waffle", "Choco Overload"]
cart.append("Classic Waffle")

unique_items = set(cart)
bill_total = sum(menu.get(item, 0) for item in cart)
tax_rates = (5,)  # 1-element tuple with trailing comma!

print("Cart:", cart)
print("Unique Ordered:", sorted(unique_items))
print(f"Subtotal: Rs {bill_total} | GST tuple: {tax_rates[0]}%")`,
      example_explanation:
        'A list stores repeated cart items in order, `set(cart)` deduplicates items, `menu.get(item, 0)` avoids `KeyError`, and `(5,)` stores a fixed tax rate tuple.',
      difficulty: 'beginner',
      estimated_minutes: 20,
      xp_reward: 75,
      sort_order: 4,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapters 4 & 5 (Lists, Tuples, Dictionaries & Sets, pp. 17–22)',
        what_you_will_learn: [
          'When to choose List (ordered + editable) vs Tuple (ordered + fixed) vs Dict (named lookup) vs Set (unique items)',
          'Why a 1-element tuple MUST include a comma: `(5,)` vs `(5)`',
          'Why `dict.get(key)` is safer than `dict[key]` for user lookups',
          'How `set.union()` and `set.intersection()` solve membership problems effortlessly',
        ],
        simple_explanation:
          'Think of your college life: your **bag** is a `list` (items in order, you add/remove books daily), your **hall-ticket ID** is a `tuple` (fixed order, nobody edits it), your **contacts app** is a `dict` (`"Mom" -> number`), and your **distinct clubs joined** is a `set` (joining NSS twice still counts as once!).',
        real_life_example: {
          scenario: 'Campus Waffle Shop Billing Desk',
          story:
            'A café tracks item prices in a dictionary (`menu`), records each customer’s selected waffles in an editable `list`, checks unique toppings using a `set`, and locks standard GST percentages inside an immutable `tuple`.',
          code_connection:
            '`menu.get(item, 0)` maps item name to rupee price while `set(cart)` tells the kitchen which distinct batters are needed.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Collection Choice Matrix',
          input: ['Ordered + Mutable -> list []', 'Ordered + Fixed -> tuple ()'],
          process: ['Key -> Value Map -> dict {k: v}', 'Unique Elements -> set {a, b}'],
          output: ['Clean fast lookup & deduplicated data'],
        },
        code_walkthrough: [
          { line: 'menu = {"Classic Waffle": 120, ...}', explanation: 'Dictionary links item names to integer prices.' },
          { line: 'cart.append("Classic Waffle")', explanation: 'Lists allow duplicates and preserve insertion order.' },
          { line: 'unique_items = set(cart)', explanation: 'Converts list into a set, removing duplicates automatically.' },
          { line: 'tax_rates = (5,)', explanation: 'Trailing comma marks `(5,)` as a tuple rather than parenthesized int.' },
        ],
        expected_output: `Cart: ['Classic Waffle', 'Choco Overload', 'Classic Waffle']
Unique Ordered: ['Choco Overload', 'Classic Waffle']
Subtotal: Rs 400 | GST tuple: 5%`,
        suggested_modifications: [
          'Call `menu.update({"Honey Butter": 135})` and re-run.',
          'Compute `club_a.intersection(club_b)` for students enrolled in two clubs.',
        ],
        common_mistakes: [
          {
            wrong: 's = {} # trying to make an empty set',
            why: '`{}` creates an empty DICTIONARY, not a set!',
            fix: 'Write `s = set()` for an empty set.',
          },
          {
            wrong: 'nums = [3, 1, 2].sort()',
            why: '`list.sort()` sorts in place and returns `None`!',
            fix: 'Call `nums.sort()` on its own line, or use `sorted(nums)` to return a new list.',
          },
        ],
        quick_quiz: [
          {
            id: 'py4-q1',
            prompt: 'How do you correctly create an empty Python set?',
            options: ['{}', '[]', 'set()', '()'],
            correctIndex: 2,
            explanation: '`{}` creates an empty `dict`. Always use `set()` to create an empty set.',
          },
          {
            id: 'py4-q2',
            prompt: 'What is `type((10))` vs `type((10,))` in Python?',
            options: ['Both are tuple', 'First is int, second is tuple', 'First is list, second is tuple', 'Both are int'],
            correctIndex: 1,
            explanation: 'Chapter 4 emphasizes the comma rule: `(10)` is `int`, while `(10,)` is a 1-element `tuple`.',
          },
        ],
        challenge_problem: {
          title: 'Two-Club Common Students',
          prompt: 'Find students attending BOTH Coding Club and AI Club using `set.intersection()`.',
          starter_code: `coding = {"Asha", "Ravi", "Neha"}
ai_club = {"Ravi", "Meera", "Neha"}
print(sorted(coding.intersection(ai_club)))`,
          expected_hint: 'Use `coding.intersection(ai_club)` and wrap in `sorted(...)` for deterministic output.',
        },
        summary_points: [
          'Lists (`[]`) are mutable and ordered; Tuples (`()`) are immutable.',
          'Dictionaries map keys to values; prefer `.get(k, default)`.',
          'Sets (`set()`) remove duplicates and support `union`/`intersection`.',
        ],
      },
      exercise: {
        id: 'py-col-4',
        title: 'Compute Waffle Order Bill & Unique Items',
        prompt_markdown: `Write \`summarize_order(menu, order_list)\` that computes:
- \`total\` cost using \`menu.get(item, 0)\` for every item in \`order_list\`
- \`unique_count\` = number of distinct items ordered (\`len(set(order_list))\`)
- Return \`f"Items: {len(order_list)} | Unique: {unique_count} | Total: Rs {total}"\`.

Print \`summarize_order({"Classic": 120, "Choco": 160, "Berry": 150}, ["Classic", "Choco", "Classic"])\`.`,
        language: 'python',
        starter_code: `def summarize_order(menu, order_list):
    # Compute total price and unique item count
    return ""

waffle_menu = {"Classic": 120, "Choco": 160, "Berry": 150}
print(summarize_order(waffle_menu, ["Classic", "Choco", "Classic"]))
`,
        solution_code: `def summarize_order(menu, order_list):
    total = sum(menu.get(item, 0) for item in order_list)
    unique_count = len(set(order_list))
    return f"Items: {len(order_list)} | Unique: {unique_count} | Total: Rs {total}"

waffle_menu = {"Classic": 120, "Choco": 160, "Berry": 150}
print(summarize_order(waffle_menu, ["Classic", "Choco", "Classic"]))`,
        solution_explanation:
          '`sum(menu.get(item, 0) ...)` adds every ordered item safely while `len(set(order_list))` deduplicates items.',
        hints: [
          'Iterate through `order_list` and sum `menu.get(item, 0)`.',
          'Compute `unique_count = len(set(order_list))`.',
        ],
        xp_reward: 75,
        test_cases: [
          {
            id: 'py-col-4-tc1',
            label: 'Prints Items: 3 | Unique: 2 | Total: Rs 400',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Items: 3 | Unique: 2 | Total: Rs 400',
          },
          {
            id: 'py-col-4-tc2',
            label: 'Handles unknown menu items safely',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert summarize_order({"Classic": 100}, ["Classic", "Missing"]) == "Items: 2 | Unique: 2 | Total: Rs 100"',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 5: Ch 6 & Ch 7 — Conditional Expressions & Loops
    // =========================================================================
    {
      slug: 'conditionals-and-loops',
      module_slug: 'py-module-2',
      title: 'Conditionals (if/elif/else) & Loops (for/while)',
      concept_summary:
        'Build multi-branch decisions with `if/elif/else`, automate repetitive calculations using `for`, `range()`, and `while`, and control iteration with `break`, `continue`, and `pass`.',
      content_markdown: `### Handbook Chapters 6 & 7: Decision & Repetition
- **Conditional Ladder**: Python evaluates \`if\`, any number of \`elif\` clauses, and optional \`else\` in order, running only the **first matching branch**.
- **\`while\` Loop**: Repeats while a condition remains \`True\` (always update loop variables so it terminates!).
- **\`for\` Loop + \`range(start, stop, step)\`**: Iterates directly over items (\`for item in list:\`) or integer ranges (\`stop\` is excluded).
- **\`for ... else\`**: The \`else\` block runs when the loop finishes naturally **without hitting \`break\`**.
- **Control Statements**: \`break\` exits the loop immediately, \`continue\` skips to the next iteration, and \`pass\` is an empty placeholder statement.`,
      example_code: `# Attendance & Marks Scanner (Handbook Ch 6 & 7)
attendance = [82, 68, 91, 74, 88]
eligible_count = 0

for idx, pct in enumerate(attendance, start=1):
    if pct < 75:
        print(f"Roll {idx}: {pct}% -> Shortage Notice")
        continue
    eligible_count += 1
    print(f"Roll {idx}: {pct}% -> Eligible")

print("Total Eligible:", eligible_count)`,
      example_explanation:
        'Whenever `pct < 75`, `continue` jumps immediately to the next student without incrementing `eligible_count`.',
      difficulty: 'beginner',
      estimated_minutes: 20,
      xp_reward: 75,
      sort_order: 5,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapters 6 & 7 (Conditionals & Loops, pp. 23–29)',
        what_you_will_learn: [
          'Multi-way decision logic with `if / elif / else` and `and` / `or` / `not`',
          'Difference between `while` loops (condition-driven) and `for` loops (sequence/range-driven)',
          'Using `range(start, stop, step)` and optional `for ... else`',
          'Controlling loop execution using `break`, `continue`, and `pass`',
        ],
        simple_explanation:
          'A `for` loop is like checking attendance row by row in class. If a student is on medical exemption you might `continue` to the next seat; if the bell rings for an emergency drill you `break` out of attendance early.',
        real_life_example: {
          scenario: 'Semester Exam Hall-Ticket Eligibility Filter',
          story:
            'A faculty advisor scans a list of 5 students’ attendance percentages. Anyone below 75% receives a shortage notice; students at or above 75% are counted as eligible.',
          code_connection:
            '`if pct < 75: ... continue` filters non-eligible students before `eligible_count += 1`.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Loop with Continue Filter',
          input: ['attendance = [82, 68, 91, 74, 88]'],
          process: ['Loop each pct', 'pct < 75? -> print Shortage & continue', 'Else -> eligible_count += 1 & print Eligible'],
          output: ['3 Eligible students counted (Rolls 1, 3, 5)'],
        },
        trace_table: [
          { step: 'idx=1, pct=82', variables: { pct: 82, eligible_count: 1 }, note: '82 >= 75 -> Eligible' },
          { step: 'idx=2, pct=68', variables: { pct: 68, eligible_count: 1 }, note: '68 < 75 -> continue skips increment' },
          { step: 'idx=3, pct=91', variables: { pct: 91, eligible_count: 2 }, note: '91 >= 75 -> Eligible' },
          { step: 'idx=4, pct=74', variables: { pct: 74, eligible_count: 2 }, note: '74 < 75 -> continue skips increment' },
          { step: 'idx=5, pct=88', variables: { pct: 88, eligible_count: 3 }, note: '88 >= 75 -> Eligible' },
        ],
        code_walkthrough: [
          { line: 'for idx, pct in enumerate(attendance, start=1):', explanation: 'Loops with 1-based roll index and percentage.' },
          { line: 'if pct < 75:', explanation: 'Checks college 75% attendance rule.' },
          { line: 'continue', explanation: 'Skips the remainder of this iteration cleanly.' },
          { line: 'eligible_count += 1', explanation: 'Executes only when `pct >= 75`.' },
        ],
        expected_output: `Roll 1: 82% -> Eligible
Roll 2: 68% -> Shortage Notice
Roll 3: 91% -> Eligible
Roll 4: 74% -> Shortage Notice
Roll 5: 88% -> Eligible
Total Eligible: 3`,
        suggested_modifications: [
          'Replace `continue` with `break` and observe that checking stops at Roll 2 (`68%`).',
          'Add an `elif pct >= 90:` branch printing `"Honors Attendance"`.',
        ],
        common_mistakes: [
          {
            wrong: 'Using multiple separate `if` statements when only ONE grade should apply',
            why: 'Independent `if` statements can match more than once if bounds overlap.',
            fix: 'Chain mutually exclusive conditions using `if / elif / else`.',
          },
          {
            wrong: 'Forgetting `i += 1` inside a `while i < 5:` loop',
            why: 'The loop condition stays `True` forever, causing an infinite loop timeout.',
            fix: 'Always update the loop counter inside the `while` body.',
          },
        ],
        quick_quiz: [
          {
            id: 'py5-q1',
            prompt: 'Which numbers does `list(range(2, 8, 2))` produce?',
            options: ['[2, 4, 6, 8]', '[2, 4, 6]', '[2, 3, 4, 5, 6, 7]', '[0, 2, 4, 6]'],
            correctIndex: 1,
            explanation: '`range(start=2, stop=8, step=2)` generates 2, 4, 6 and stops before 8.',
          },
          {
            id: 'py5-q2',
            prompt: 'Which keyword exits the enclosing loop immediately?',
            options: ['pass', 'continue', 'break', 'skip'],
            correctIndex: 2,
            explanation: '`break` terminates the loop completely; `continue` only skips the current pass.',
          },
        ],
        challenge_problem: {
          title: 'Star Triangle Pattern (Handbook Ch 7 Practice)',
          prompt: 'Print a 3-row right star triangle (`*`, `**`, `***`) using `for i in range(1, 4):`.',
          starter_code: `for i in range(1, 4):
    print("*" * i)`,
          expected_hint: 'Multiplying a string `"*"` by integer `i` repeats it `i` times!',
        },
        summary_points: [
          'Only the first matching `if`/`elif`/`else` block runs.',
          '`range(start, stop, step)` never includes `stop`.',
          '`break` exits the loop; `continue` jumps to the next step; `pass` does nothing.',
        ],
      },
      exercise: {
        id: 'py-loop-5',
        title: 'Classify Scores & Sum Passing Marks',
        prompt_markdown: `Write a function \`analyze_marks(scores)\` that loops through \`scores\` (list of ints) and returns \`(pass_count, sum_of_passing)\`:
- Any score \`>= 40\` increments \`pass_count\` by \`1\` and adds to \`sum_of_passing\`.
- Print \`analyze_marks([35, 80, 40, 22, 60])\`.`,
        language: 'python',
        starter_code: `def analyze_marks(scores):
    # Count scores >= 40 and sum them
    return (0, 0)

print(analyze_marks([35, 80, 40, 22, 60]))
`,
        solution_code: `def analyze_marks(scores):
    pass_count = 0
    sum_of_passing = 0
    for s in scores:
        if s >= 40:
            pass_count += 1
            sum_of_passing += s
    return (pass_count, sum_of_passing)

print(analyze_marks([35, 80, 40, 22, 60]))`,
        solution_explanation:
          'Iterating directly over `scores` checks `if s >= 40:` (boundary inclusive!) and accumulates both count and total.',
        hints: [
          'Initialize `pass_count = 0` and `sum_of_passing = 0`.',
          'Inside `for s in scores:`, check `if s >= 40:`.',
        ],
        xp_reward: 75,
        test_cases: [
          {
            id: 'py-loop-5-tc1',
            label: 'Prints (3, 180)',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: '(3, 180)',
          },
          {
            id: 'py-loop-5-tc2',
            label: 'Handles all-fail list cleanly',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert analyze_marks([10, 39]) == (0, 0) and analyze_marks([40]) == (1, 40)',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 6: Ch 8 — Functions, Default Arguments & Recursion
    // =========================================================================
    {
      slug: 'functions-and-recursions',
      module_slug: 'py-module-2',
      title: 'Functions, Default Arguments & Recursion',
      concept_summary:
        'Package logic into reusable functions with `def`, pass positional/default arguments, return values, and understand recursion with base cases.',
      content_markdown: `### Handbook Chapter 8: Functions & Recursions
- A **Function** is a named reusable group of statements (\`def greet(name="Student"):\`).
- **Two Types**: Built-in (\`len()\`, \`print()\`, \`range()\`) and User-defined (\`def calc_gst(...)\`).
- **Parameters vs Return**: Inputs enter via parameters; results leave via \`return\`. Without \`return\`, a function gives \`None\`.
- **Default Parameters**: Provide fallback values (e.g., \`def discount(price, rate=0.10):\`).
- **Recursion**: A function calling itself with a smaller input until reaching a **Base Condition** (like \`factorial(0) == 1\`).`,
      example_code: `# Student Fee Discount & Recursive Factorial (Handbook Ch 8)
def calculate_fee(base_fee, scholarship_pct=10):
    saved = base_fee * (scholarship_pct / 100)
    return base_fee - saved

def factorial(n):
    if n <= 1:          # Base condition stops recursion!
        return 1
    return n * factorial(n - 1)

print("Hostel Fee (default 10%):", calculate_fee(50000))
print("5! (Recursive):", factorial(5))`,
      example_explanation:
        '`calculate_fee(50000)` automatically applies `scholarship_pct=10`. Meanwhile `factorial(5)` unwinds `5 * 4 * 3 * 2 * 1 = 120` once `n <= 1` hits the base case.',
      difficulty: 'intermediate',
      estimated_minutes: 20,
      xp_reward: 80,
      sort_order: 6,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapter 8 (Functions & Recursions, pp. 30–33)',
        what_you_will_learn: [
          'How `def` separates function definition from function invocation',
          'Why `return` is essential for passing results back to callers (`None` otherwise)',
          'How default parameter values keep APIs clean and flexible',
          'How recursion breaks `factorial(5)` into subproblems down to base case `1`',
        ],
        simple_explanation:
          'Imagine an exam grade stamp machine: you hand it raw marks (arguments), and it hands back a stamped grade (`return`). **Recursion** is like Russian nesting dolls—opening `factorial(5)` reveals `5 * factorial(4)` until the smallest doll `factorial(1)` returns `1`.',
        real_life_example: {
          scenario: 'Scholarship Fee Calculator & Seating Permutations',
          story:
            'The college accounts office computes fees using a default 10% merit discount while overriding it for 25% sports scholarships. Meanwhile, event organizers calculate `5!` seating arrangements recursively.',
          code_connection:
            '`scholarship_pct=10` provides the default behavior while still supporting explicit overrides like `calculate_fee(50000, 25)`.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Recursive Call Unwinding for factorial(4)',
          input: ['Call factorial(4)'],
          process: ['4 * factorial(3)', '3 * factorial(2)', '2 * factorial(1) -> base 1'],
          output: ['Returns 4 * 3 * 2 * 1 = 24'],
        },
        trace_table: [
          { step: 'Call 1', variables: { n: 4, waits_for: 'factorial(3)' }, note: 'Pushed on call stack' },
          { step: 'Call 2', variables: { n: 3, waits_for: 'factorial(2)' }, note: 'Pushed on call stack' },
          { step: 'Call 3', variables: { n: 2, waits_for: 'factorial(1)' }, note: 'Pushed on call stack' },
          { step: 'Base Case', variables: { n: 1, returned: 1 }, note: 'Returns 1; stack multiplies back up to 24' },
        ],
        code_walkthrough: [
          { line: 'def calculate_fee(base_fee, scholarship_pct=10):', explanation: 'Sets 10 as default if caller omits 2nd argument.' },
          { line: 'return base_fee - saved', explanation: 'Hands the numeric net fee back to caller.' },
          { line: 'if n <= 1: return 1', explanation: 'Base case prevents infinite `RecursionError`.' },
          { line: 'return n * factorial(n - 1)', explanation: 'Recursive step reduces `n` toward the base condition.' },
        ],
        expected_output: `Hostel Fee (default 10%): 45000.0
5! (Recursive): 120`,
        suggested_modifications: [
          'Call `calculate_fee(50000, 25)` to override the default 10%.',
          'Write `sum_n(n)` recursively so `sum_n(5) == 15`.',
        ],
        common_mistakes: [
          {
            wrong: 'Using `print(result)` instead of `return result` inside a helper function',
            why: 'Calling `total = my_func() + 10` crashes with `TypeError` because the function returned `None`!',
            fix: 'Always `return` computed values from reusable functions.',
          },
          {
            wrong: 'Writing a recursive function without a base `if` condition',
            why: 'Calls stack until Python raises `RecursionError: maximum recursion depth exceeded`.',
            fix: 'Verify every recursive call shrinks input toward a base `return`.',
          },
        ],
        quick_quiz: [
          {
            id: 'py6-q1',
            prompt: 'What does a Python function return if it has no `return` statement?',
            options: ['0', '""', 'None', 'False'],
            correctIndex: 2,
            explanation: 'Functions without an explicit `return` implicitly return `None`.',
          },
          {
            id: 'py6-q2',
            prompt: 'What happens if a recursive function lacks a working base condition?',
            options: ['Returns 0 automatically', 'Raises RecursionError', 'Converts to a while loop', 'Skips execution'],
            correctIndex: 1,
            explanation: 'The call stack overflows and raises `RecursionError`.',
          },
        ],
        challenge_problem: {
          title: 'Recursive Sum of First N Natural Numbers (Handbook Ch 8 Q4)',
          prompt: 'Write `sum_natural(n)` using recursion (`sum_natural(5) == 15`).',
          starter_code: `def sum_natural(n):
    if n <= 0:
        return 0
    return n + sum_natural(n - 1)

print(sum_natural(5))`,
          expected_hint: 'Base case `n <= 0` returns `0`; recursive case returns `n + sum_natural(n - 1)`.',
        },
        summary_points: [
          'Functions eliminate duplicate code (DRY) via `def` and `return`.',
          'Default parameters let callers omit common configuration values.',
          'Every recursive function needs BOTH a base condition and a shrinking step.',
        ],
      },
      exercise: {
        id: 'py-func-6',
        title: 'Build Grade Lookup & Recursive Sum',
        prompt_markdown: `Implement two functions:
1. \`assign_grade(marks, pass_mark=40)\`: returns \`"Distinction"\` if \`marks >= 75\`, \`"Pass"\` if \`marks >= pass_mark\`, else \`"Fail"\`.
2. \`recursive_sum(n)\`: returns the sum \`1 + 2 + ... + n\` recursively (\`0\` if \`n <= 0\`).

Print \`assign_grade(78)\` and \`recursive_sum(6)\` on separate lines.`,
        language: 'python',
        starter_code: `def assign_grade(marks, pass_mark=40):
    # Return Distinction, Pass, or Fail
    return ""

def recursive_sum(n):
    # Compute 1 + 2 + ... + n recursively
    return 0

print(assign_grade(78))
print(recursive_sum(6))
`,
        solution_code: `def assign_grade(marks, pass_mark=40):
    if marks >= 75:
        return "Distinction"
    if marks >= pass_mark:
        return "Pass"
    return "Fail"

def recursive_sum(n):
    if n <= 0:
        return 0
    return n + recursive_sum(n - 1)

print(assign_grade(78))
print(recursive_sum(6))`,
        solution_explanation:
          'Default `pass_mark=40` enables flexible thresholds while `recursive_sum` reduces `n` down to `0`.',
        hints: [
          'Check `marks >= 75` first so distinctions are caught before `pass_mark`.',
          'For `recursive_sum(n)`, return `0` when `n <= 0`, else `n + recursive_sum(n - 1)`.',
        ],
        xp_reward: 80,
        test_cases: [
          {
            id: 'py-func-6-tc1',
            label: 'Prints Distinction and 21',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Distinction\n21',
          },
          {
            id: 'py-func-6-tc2',
            label: 'Supports custom pass_mark & base case 0',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert assign_grade(45, pass_mark=50) == "Fail" and recursive_sum(0) == 0',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 7: Ch 9 — File I/O & with Context Manager
    // =========================================================================
    {
      slug: 'file-io-and-with',
      module_slug: 'py-module-2',
      title: 'File I/O, Modes & with Context Manager',
      concept_summary:
        'Persist student logs beyond volatile RAM using `open()`, modes (`r`, `w`, `a`), `read()`, `readline()`, `write()`, and the safe `with open(...)` context manager.',
      content_markdown: `### Handbook Chapter 9: File I/O
- **RAM is volatile**: variables vanish when your program stops. **Files** save data permanently on disk.
- **File Modes**:
  - ` + "`'r'`" + ` — Read existing file (default).
  - ` + "`'w'`" + ` — Write (creates new file or **overwrites** existing file!).
  - ` + "`'a'`" + ` — Append to end of existing file without erasing it.
  - ` + "`'rb'` / `'rt'`" + ` — Binary vs Text mode.
- **Best Practice (` + '`with`' + ` Statement)**: ` + '`with open(path, "r") as f:`' + ` closes the file automatically even if an error happens inside the block.`,
      example_code: `# Student Record Log in Virtual Lab File (/tmp/records.txt)
log_path = "/tmp/records.txt"

with open(log_path, "w") as f:
    f.write("Asha,CSE,89\\n")
    f.write("Vikram,AIML,92\\n")

with open(log_path, "a") as f:
    f.write("Meera,DS,95\\n")

with open(log_path, "r") as f:
    lines = f.read().splitlines()

print("Saved records:", len(lines))
print("Last line:", lines[-1])`,
      example_explanation:
        'Opening with `"w"` writes fresh lines; `"a"` appends `"Meera,DS,95"` without erasing Asha or Vikram; `with` closes handles automatically after each block.',
      difficulty: 'intermediate',
      estimated_minutes: 18,
      xp_reward: 75,
      sort_order: 7,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapter 9 (File I/O & Modes, pp. 35–37)',
        what_you_will_learn: [
          'Why RAM is volatile and persistent files are needed across runs',
          'Exact difference between `"r"`, `"w"` (overwrite!), `"a"` (append), and `"+"`',
          'Reading whole files with `read()` vs line-by-line with `readline()`',
          'Why `with open(...) as f:` replaces manual `f.close()`',
        ],
        simple_explanation:
          'Writing to a variable is like writing on a whiteboard—erased when class ends. Writing to a file is saving it in the attendance register book. Mode `"w"` tears out old pages first; mode `"a"` writes on the next blank line!',
        real_life_example: {
          scenario: 'Appending Daily Lab Attendance CSV',
          story:
            'A lab assistant records yesterday’s scores (`"w"`), appends a late entrant (`"a"`), and reads back all rows (`"r"`) to print total entries.',
          code_connection:
            'The `with open(...) as f:` blocks guarantee the file flushes to disk before the next read opens it.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'File Write -> Append -> Read Lifecycle',
          input: ['Initial lines via mode "w"', 'Extra line via mode "a"'],
          process: ['with open() auto-flushes & closes', 'open(..., "r").read() loads full content'],
          output: ['Saved records: 3', 'Last line: Meera,DS,95'],
        },
        code_walkthrough: [
          { line: 'with open(log_path, "w") as f:', explanation: 'Creates/overwrites file and binds file handle `f`.' },
          { line: 'with open(log_path, "a") as f:', explanation: 'Appends new line at end without wiping existing content.' },
          { line: 'lines = f.read().splitlines()', explanation: 'Reads full file and splits clean lines without trailing `\\n`.' },
        ],
        expected_output: `Saved records: 3
Last line: Meera,DS,95`,
        suggested_modifications: [
          'Loop `for line in f:` while reading to avoid loading huge files into RAM at once.',
          'Check if a student name exists inside `f.read()`.',
        ],
        common_mistakes: [
          {
            wrong: 'Using `"w"` mode every time you try to add a new student record',
            why: '`"w"` truncates (erases) the entire previous file immediately upon `open()`!',
            fix: 'Use `"a"` (append) whenever adding to existing logs.',
          },
          {
            wrong: 'Forgetting `f.close()` when not using `with`',
            why: 'Buffered text may stay unwritten in RAM or lock the file handle.',
            fix: 'Always use `with open(...) as f:`.',
          },
        ],
        quick_quiz: [
          {
            id: 'py7-q1',
            prompt: 'Which file mode adds new text to the end of an existing file WITHOUT deleting prior data?',
            options: ['"r"', '"w"', '"a"', '"x"'],
            correctIndex: 2,
            explanation: '`"a"` stands for append mode; `"w"` overwrites existing content.',
          },
          {
            id: 'py7-q2',
            prompt: 'What key safety benefit does `with open(...) as f:` provide?',
            options: ['Compresses the file', 'Closes the file automatically on block exit', 'Converts binary to JSON', 'Speeds up CPU clock'],
            correctIndex: 1,
            explanation: 'The `with` context manager guarantees `f.close()` is called automatically.',
          },
        ],
        challenge_problem: {
          title: 'Word Finder in File (Handbook Ch 9 Q1)',
          prompt: 'Write a line to `/tmp/poem.txt`, read it back, and print `True` if `"twinkle"` appears (case-insensitive).',
          starter_code: `with open("/tmp/poem.txt", "w") as f:
    f.write("Twinkle twinkle little star")

with open("/tmp/poem.txt", "r") as f:
    print("twinkle" in f.read().lower())`,
          expected_hint: 'Lowercase `f.read()` with `.lower()` before checking `"twinkle" in ...`.',
        },
        summary_points: [
          'Use `"r"` to read, `"w"` to write fresh, `"a"` to append safely.',
          'Prefer `with open(...) as f:` so files close automatically.',
          'Use `.read()` for full text or loop over `f` line by line.',
        ],
      },
      exercise: {
        id: 'py-file-7',
        title: 'Write & Count High-Score Records in File',
        prompt_markdown: `Write \`save_and_count_top(path, entries, cutoff=80)\` that:
1. Uses \`with open(path, "w") as f:\` to write each \`(name, score)\` tuple from \`entries\` as \`"<name>:<score>\\n"\`.
2. Re-opens \`path\` in \`"r"\` mode and counts how many lines have \`score >= cutoff\`, returning that integer count.

Run and print \`save_and_count_top("/tmp/scores_lab.txt", [("Asha", 85), ("Raj", 72), ("Neha", 91)])\`.`,
        language: 'python',
        starter_code: `def save_and_count_top(path, entries, cutoff=80):
    # Write entries to path and count lines with score >= cutoff
    return 0

sample = [("Asha", 85), ("Raj", 72), ("Neha", 91)]
print(save_and_count_top("/tmp/scores_lab.txt", sample))
`,
        solution_code: `def save_and_count_top(path, entries, cutoff=80):
    with open(path, "w") as f:
        for name, score in entries:
            f.write(f"{name}:{score}\\n")

    top_count = 0
    with open(path, "r") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            _, score_str = line.split(":")
            if int(score_str) >= cutoff:
                top_count += 1
    return top_count

sample = [("Asha", 85), ("Raj", 72), ("Neha", 91)]
print(save_and_count_top("/tmp/scores_lab.txt", sample))`,
        solution_explanation:
          'Writes formatted lines cleanly inside a `with` block, then parses each persisted line back from disk and counts scores meeting `cutoff`.',
        hints: [
          'Write `f"{name}:{score}\\n"` inside `with open(path, "w") as f:`.',
          'Split each line on `":"` when reading back in `"r"` mode and cast the score to `int(...)`.',
        ],
        xp_reward: 80,
        test_cases: [
          {
            id: 'py-file-7-tc1',
            label: 'Prints 2 top records >= 80',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: '2',
          },
          {
            id: 'py-file-7-tc2',
            label: 'Creates real file and filters arbitrary cutoffs',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert save_and_count_top("/tmp/test_f2.txt", [("X", 95), ("Y", 60)], cutoff=90) == 1',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 8: Ch 10 — OOP: Classes, Objects, __init__, self & @staticmethod
    // =========================================================================
    {
      slug: 'oop-classes-objects-init',
      module_slug: 'py-module-3',
      title: 'OOP: Classes, Objects, __init__() & self',
      concept_summary:
        'Model real entities using Classes as blueprints and Objects as instances, initialize state in `__init__()`, understand `self` and Class vs Instance lookup, and write `@staticmethod` helpers.',
      content_markdown: `### Handbook Chapter 10: Object-Oriented Programming
- **Class = Blueprint (Blank Student Form)**; **Object = Instantiation (Filled-in Form)**—memory is allocated only when you instantiate an object!
- **DRY Principle**: Classes group attributes (data) and methods (actions) together so code isn't duplicated.
- **Class vs Instance Attributes**: If \`student1.branch = "AIML"\` exists on the object AND \`Student.branch = "CSE"\` exists on the class, Python checks the **instance first**!
- **\`self\` Parameter**: Automatically refers to the specific object calling a method (\`s1.details()\` passes \`s1\` as \`self\`).
- **\`__init__(self, ...)\` Constructor**: Runs automatically the instant you create an object (\`Student("Diya", 101)\`).
- **\`@staticmethod\`**: Decorator for utility methods that do NOT need \`self\`.`,
      example_code: `# Employee & Bank Account OOP Blueprint (Handbook Ch 10)
class Employee:
    company = "ASIST Tech"   # Class attribute (shared default)

    def __init__(self, name, salary):
        self.name = name     # Instance attribute
        self.salary = salary # Instance attribute

    def summary(self):
        return f"{self.name} @ {self.company} -> Rs {self.salary}"

    @staticmethod
    def policy():
        return "Standard 5-day work week"

e1 = Employee("Rohan", 55000)
e2 = Employee("Diya", 62000)
e2.company = "ASIST AI Lab"  # Instance attribute overrides class attribute for e2 only!

print(e1.summary())
print(e2.summary())
print(Employee.policy())`,
      example_explanation:
        '`e1` inherits class attribute `company = "ASIST Tech"`, whereas `e2.company` attaches an instance attribute directly onto `e2`, taking lookup precedence without affecting `e1`.',
      difficulty: 'intermediate',
      estimated_minutes: 22,
      xp_reward: 90,
      sort_order: 8,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapter 10 (OOP, Classes, self & __init__, pp. 38–41)',
        what_you_will_learn: [
          'Why Class -> Object follows the Blank Form -> Filled Application analogy (Noun/Adjective/Verb modeling)',
          'How Python looks up instance attributes BEFORE falling back to class attributes',
          'Why `self` must be the first parameter of every normal instance method',
          'How `__init__()` initializes every new object automatically vs `@staticmethod` utilities',
        ],
        simple_explanation:
          'A `class` is a cookie cutter (`Employee`); creating objects `e1`, `e2` stamps individual cookies. Changing icing on cookie `e2` (`e2.company = "ASIST AI Lab"`) never alters cookie `e1` or the cookie cutter itself!',
        real_life_example: {
          scenario: 'Employee Record System with Shared Company & Individual Salaries',
          story:
            'Every employee belongs to the same organization initially (`company = "ASIST Tech"`), gets their unique `name` and `salary` assigned at hiring inside `__init__`, and can override department locally if transferred.',
          code_connection:
            '`__init__` guarantees no employee record is ever created without `name` and `salary`.',
        },
        visual_diagram: {
          kind: 'oop',
          title: 'Employee Class -> Instance Attribute Lookup',
          caption: 'Instance attributes take priority over shared class attributes.',
          className: 'class Employee',
          attributes: ['company = "ASIST Tech" (Class Attr)', 'self.name (Instance Attr)', 'self.salary (Instance Attr)'],
          methods: ['__init__(self, name, salary)', 'summary(self)', '@staticmethod policy()'],
          children: [
            { label: 'e1 : Employee', kind: 'object', details: ['name="Rohan"', 'salary=55000', 'company -> inherits "ASIST Tech"'] },
            { label: 'e2 : Employee', kind: 'object', details: ['name="Diya"', 'salary=62000', 'company="ASIST AI Lab" (own override)'] },
          ],
        },
        code_walkthrough: [
          { line: 'company = "ASIST Tech"', explanation: 'Defined directly inside class body; shared by all instances unless overridden.' },
          { line: 'def __init__(self, name, salary):', explanation: 'Constructor invoked automatically when calling `Employee(...)`.' },
          { line: 'self.name = name', explanation: 'Attaches `name` specifically to the current object instance.' },
          { line: '@staticmethod', explanation: 'Marks `policy()` as independent of any single object, so no `self` parameter is needed.' },
        ],
        expected_output: `Rohan @ ASIST Tech -> Rs 55000
Diya @ ASIST AI Lab -> Rs 62000
Standard 5-day work week`,
        suggested_modifications: [
          'Add a method `give_raise(self, amount)` that increases `self.salary`.',
          'Print `Employee.company` to prove `e2.company = ...` did NOT change the class attribute.',
        ],
        common_mistakes: [
          {
            wrong: 'def summary(): return self.name',
            why: 'Omitting `self` raises `TypeError: summary() takes 0 positional arguments but 1 was given`.',
            fix: 'Always include `self` as the first parameter of instance methods (`def summary(self):`), or mark independent methods with `@staticmethod`.',
          },
          {
            wrong: 'Spelling constructor as `_init_` (single underscore)',
            why: 'Python only auto-calls `__init__` with DOUBLE underscores on both sides!',
            fix: 'Write `def __init__(self, ...):`.',
          },
        ],
        quick_quiz: [
          {
            id: 'py8-q1',
            prompt: 'When does memory get allocated for attributes of an Employee object?',
            options: ['When `class Employee:` is parsed', 'Only when an object instance like `Employee(...)` is created', 'When comments are read', 'Only inside @staticmethod'],
            correctIndex: 1,
            explanation: 'As Chapter 10 notes: a class blueprint allocates object instance memory only upon instantiation.',
          },
          {
            id: 'py8-q2',
            prompt: 'If BOTH a class attribute `x = 1` and an instance attribute `obj.x = 9` exist, what does `obj.x` return?',
            options: ['1', '9', 'Tuple (1, 9)', 'AttributeError'],
            correctIndex: 1,
            explanation: 'Instance attributes always take preference over class attributes during attribute lookup.',
          },
        ],
        challenge_problem: {
          title: 'BankAccount Class (Deposit & Withdraw)',
          prompt: 'Build a `BankAccount` class storing `holder` and `balance`, with `deposit(amt)` and `withdraw(amt)` returning the new balance.',
          starter_code: `class BankAccount:
    def __init__(self, holder, balance=0):
        self.holder = holder
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

acc = BankAccount("Kavya", 1000)
print(acc.deposit(500))`,
          expected_hint: 'Mutate `self.balance` inside instance methods using `self.balance += amount`.',
        },
        summary_points: [
          'Classes combine data (attributes) and behavior (methods) in one reusable blueprint.',
          '`__init__(self, ...)` initializes new instances automatically.',
          'Instance attributes shadow class attributes during lookup; `@staticmethod` skips `self`.',
        ],
      },
      exercise: {
        id: 'py-oop-8',
        title: 'Build BankAccount Class with Safe Withdrawal',
        prompt_markdown: `Create class \`BankAccount\`:
- \`__init__(self, owner, balance=0)\` stores \`self.owner\` and \`self.balance\`.
- \`deposit(self, amount)\` adds \`amount\` (if \`amount > 0\`) and returns \`self.balance\`.
- \`withdraw(self, amount)\`: if \`0 < amount <= self.balance\`, subtracts \`amount\` and returns \`self.balance\`; otherwise prints \`"Insufficient funds"\` and returns \`self.balance\` unchanged.
- \`__str__(self)\` or \`summary(self)\`: \`summary(self)\` returns \`f"{self.owner}: Rs {self.balance}"\`.

Run: create \`acc = BankAccount("Asha", 1000)\`, deposit \`500\`, withdraw \`200\`, print \`acc.summary()\`.`,
        language: 'python',
        starter_code: `class BankAccount:
    def __init__(self, owner, balance=0):
        pass

    def deposit(self, amount):
        pass

    def withdraw(self, amount):
        pass

    def summary(self):
        return ""

acc = BankAccount("Asha", 1000)
acc.deposit(500)
acc.withdraw(200)
print(acc.summary())
`,
        solution_code: `class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        if amount > 0:
            self.balance += amount
        return self.balance

    def withdraw(self, amount):
        if 0 < amount <= self.balance:
            self.balance -= amount
        else:
            print("Insufficient funds")
        return self.balance

    def summary(self):
        return f"{self.owner}: Rs {self.balance}"

acc = BankAccount("Asha", 1000)
acc.deposit(500)
acc.withdraw(200)
print(acc.summary())`,
        solution_explanation:
          'Tracks per-instance state (`self.owner`, `self.balance`) and guards withdrawals against negative or overdrawn amounts.',
        hints: [
          'Store `self.owner = owner` and `self.balance = balance` inside `__init__`.',
          'Check `if 0 < amount <= self.balance:` before subtracting inside `withdraw`.',
        ],
        xp_reward: 90,
        test_cases: [
          {
            id: 'py-oop-8-tc1',
            label: 'Prints Asha: Rs 1300',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Asha: Rs 1300',
          },
          {
            id: 'py-oop-8-tc2',
            label: 'Blocks overdraft and updates balances cleanly',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'b = BankAccount("Ravi", 200); assert b.withdraw(500) == 200 and b.deposit(300) == 500',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 9: Ch 11 — Inheritance, super(), @property & Polymorphism
    // =========================================================================
    {
      slug: 'oop-inheritance-encapsulation-polymorphism',
      module_slug: 'py-module-3',
      title: 'Inheritance, Encapsulation (@property) & Polymorphism',
      concept_summary:
        'Extend base classes using Inheritance and `super()`, protect invariants with `@property` getters/setters (Encapsulation), and overload operators with dunder methods (Polymorphism).',
      content_markdown: `### Handbook Chapter 11: Inheritance & OOP Pillars
- **Inheritance**: A Child/Derived class inherits attributes and methods from a Parent/Base class (\`class Manager(Employee):\`).
  - Forms covered in PDF: **Single**, **Multiple** (\`class C(A, B):\`), and **Multilevel** (\`GrandParent -> Parent -> Child\`).
- **\`super().__init__(...)\`**: Calls the parent constructor cleanly instead of repeating assignment code.
- **Encapsulation (\`@property\` + \`@attr.setter\`)**: Validates updates (like rejecting negative salary/marks) while still letting callers write \`emp.salary = 60000\`.
- **Polymorphism / Operator Overloading**: Implementing dunder methods (\`__add__\`, \`__sub__\`, \`__mul__\`, \`__str__\`, \`__len__\`) teaches built-in operators like \`+\` and \`print()\` how to work with your objects!`,
      example_code: `# Inheritance + @property Encapsulation + __add__ Polymorphism (Handbook Ch 11)
class Person:
    def __init__(self, name):
        self.name = name

class Student(Person):  # Single Inheritance
    def __init__(self, name, credits=0):
        super().__init__(name)  # Call Person.__init__
        self._credits = credits

    @property
    def credits(self):
        return self._credits

    @credits.setter
    def credits(self, value):
        if value < 0:
            raise ValueError("Credits cannot be negative")
        self._credits = value

    def __add__(self, other):  # Polymorphism / Operator Overloading
        return Student(f"{self.name}&{other.name}", self.credits + other.credits)

s1 = Student("Ananya", 20)
s2 = Student("Kiran", 22)
team = s1 + s2
print("Team:", team.name, "Combined Credits:", team.credits)`,
      example_explanation:
        '`Student` inherits `name` via `super().__init__(name)`, guards `_credits` through `@property`, and defines `__add__` so `s1 + s2` works polymorphically!',
      difficulty: 'intermediate',
      estimated_minutes: 24,
      xp_reward: 95,
      sort_order: 9,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapter 11 (Inheritance, super(), @property & Operator Overloading, pp. 42–46)',
        what_you_will_learn: [
          'How Single, Multiple, and Multilevel inheritance share logic cleanly',
          'How `super()` invokes parent constructors and methods',
          'How `@property` and `@prop.setter` enforce validation (Encapsulation)',
          'How `__add__`, `__str__`, and `__len__` enable Polymorphism and Operator Overloading',
        ],
        simple_explanation:
          '**Inheritance** means a `Student` automatically receives everything a general `Person` already has (`name`), **Encapsulation** puts a security guard (`@credits.setter`) at the door so nobody writes `-50` credits, and **Polymorphism** lets `+` add numbers (`2 + 3`) OR combine Student objects (`s1 + s2`) cleanly!',
        real_life_example: {
          scenario: 'Campus Hackathon Team & Protected Credits Ledger',
          story:
            'Every `Student` extends `Person` (sharing name fields), protects semester credits from invalid negative entries via `@property`, and pairs up for group submissions with `s1 + s2`.',
          code_connection:
            '`super().__init__(name)` avoids rewriting name setup, while `__add__` merges two students’ credit totals cleanly.',
        },
        visual_diagram: {
          kind: 'oop',
          title: 'Inheritance & Method Resolution Diagram',
          caption: 'Student inherits Person.__init__ via super() and extends it with encapsulation & __add__.',
          className: 'Person (Base Class)',
          attributes: ['self.name'],
          methods: ['__init__(self, name)'],
          children: [
            {
              label: 'Student(Person) (Subclass)',
              kind: 'subclass',
              details: ['super().__init__(name)', '@property credits / @credits.setter', '__add__(self, other) -> Combined Student'],
            },
          ],
        },
        code_walkthrough: [
          { line: 'class Student(Person):', explanation: 'Declares `Student` as a subclass inheriting from `Person`.' },
          { line: 'super().__init__(name)', explanation: 'Invokes `Person.__init__` to initialize `self.name`.' },
          { line: '@property / @credits.setter', explanation: 'Encapsulates `_credits` with validation logic on assignment.' },
          { line: 'def __add__(self, other):', explanation: 'Overloads the `+` operator between two `Student` instances.' },
        ],
        expected_output: `Team: Ananya&Kiran Combined Credits: 42`,
        suggested_modifications: [
          'Define `__str__(self)` so `print(team)` formats `"Ananya&Kiran (42 credits)"` automatically.',
          'Try setting `s1.credits = -5` inside a `try/except ValueError:` block.',
        ],
        common_mistakes: [
          {
            wrong: 'Writing `self.credits = value` inside `@credits.setter`',
            why: 'Calling `self.credits = ...` inside the setter calls the setter itself endlessly -> `RecursionError`!',
            fix: 'Store the internal value in `self._credits = value` with a leading underscore.',
          },
          {
            wrong: 'Forgetting `super().__init__(...)` in a child class `__init__`',
            why: 'Parent attributes (`self.name`) are never initialized, raising `AttributeError` later.',
            fix: 'Call `super().__init__(...)` at the top of the child constructor.',
          },
        ],
        quick_quiz: [
          {
            id: 'py9-q1',
            prompt: 'Which dunder method customizes the `+` operator (`obj1 + obj2`) in Python OOP?',
            options: ['__plus__', '__add__', '__sum__', '__concat__'],
            correctIndex: 1,
            explanation: 'Chapter 11 specifies `p1 + p2` maps to `p1.__add__(p2)`.',
          },
          {
            id: 'py9-q2',
            prompt: 'What does `super()` do inside a child class method?',
            options: ['Deletes the parent class', 'Calls the method/constructor on the parent class', 'Makes attributes global', 'Converts an object to JSON'],
            correctIndex: 1,
            explanation: '`super()` accesses methods (like `__init__`) from the parent/superclass.',
          },
        ],
        challenge_problem: {
          title: '2D Vector Addition & __str__ (Handbook Ch 11)',
          prompt: 'Write `Vector(x, y)` overloading `__add__` and `__str__` so `print(Vector(2, 3) + Vector(4, 1))` outputs `(6, 4)`.',
          starter_code: `class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y
    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)
    def __str__(self):
        return f"({self.x}, {self.y})"

print(Vector(2, 3) + Vector(4, 1))`,
          expected_hint: 'Return a new `Vector(self.x + other.x, self.y + other.y)` from `__add__`.',
        },
        summary_points: [
          'Inheritance models "is-a" relationships (`Student(Person)`).',
          'Use `super()` to reuse parent initialization cleanly.',
          '`@property` encapsulates validation; dunder methods (`__add__`, `__str__`) power polymorphism.',
        ],
      },
      exercise: {
        id: 'py-oop-9',
        title: 'Employee -> Developer Inheritance & Protected Bonus',
        prompt_markdown: `Build an Employee hierarchy demonstrating Inheritance, \`super()\`, and Polymorphism:
1. Base class \`Employee(name, base_salary)\` storing \`self.name\` and \`self.base_salary\`, plus \`annual_pay(self)\` returning \`self.base_salary * 12\`.
2. Subclass \`Developer(Employee)\` taking \`(name, base_salary, language)\`, calling \`super().__init__(name, base_salary)\`, saving \`self.language\`, and overriding \`role_tag(self)\` returning \`f"{self.name} ({self.language})"\`.
3. Add \`__add__(self, other)\` on \`Employee\` returning combined \`annual_pay()\` of two employees (\`int\` / \`float\`).

Create \`d1 = Developer("Meera", 50000, "Python")\` and \`d2 = Employee("Vikram", 40000)\`.
Print \`d1.role_tag()\` and \`d1 + d2\`.`,
        language: 'python',
        starter_code: `class Employee:
    def __init__(self, name, base_salary):
        pass

    def annual_pay(self):
        return 0

    def __add__(self, other):
        return 0

class Developer(Employee):
    def __init__(self, name, base_salary, language):
        pass

    def role_tag(self):
        return ""

d1 = Developer("Meera", 50000, "Python")
d2 = Employee("Vikram", 40000)
print(d1.role_tag())
print(d1 + d2)
`,
        solution_code: `class Employee:
    def __init__(self, name, base_salary):
        self.name = name
        self.base_salary = base_salary

    def annual_pay(self):
        return self.base_salary * 12

    def __add__(self, other):
        return self.annual_pay() + other.annual_pay()

class Developer(Employee):
    def __init__(self, name, base_salary, language):
        super().__init__(name, base_salary)
        self.language = language

    def role_tag(self):
        return f"{self.name} ({self.language})"

d1 = Developer("Meera", 50000, "Python")
d2 = Employee("Vikram", 40000)
print(d1.role_tag())
print(d1 + d2)`,
        solution_explanation:
          '`Developer` inherits `annual_pay()` and `__add__()` from `Employee`, initializes shared state via `super()`, and adds `language`.',
        hints: [
          'Call `super().__init__(name, base_salary)` inside `Developer.__init__`.',
          '`__add__(self, other)` returns `self.annual_pay() + other.annual_pay()`.',
        ],
        xp_reward: 95,
        test_cases: [
          {
            id: 'py-oop-9-tc1',
            label: 'Prints Meera (Python) and 1080000',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Meera (Python)\n1080000',
          },
          {
            id: 'py-oop-9-tc2',
            label: 'Verifies isinstance inheritance & annual_pay',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'd = Developer("Test", 1000, "C"); assert isinstance(d, Employee) and d.annual_pay() == 12000',
          },
        ],
      },
    },

    // =========================================================================
    // LESSON 10: Ch 12 & Ch 13 — Exceptions, Comprehensions & Functional Python
    // =========================================================================
    {
      slug: 'exceptions-comprehensions-functional',
      module_slug: 'py-module-3',
      title: 'Exceptions, List Comprehensions & Functional Tools',
      concept_summary:
        'Handle errors safely with `try/except/else/finally`, modernize syntax with type hints, `enumerate()`, and list comprehensions, and transform lists using `lambda`, `map`, `filter`, and `reduce`.',
      content_markdown: `### Handbook Chapters 12 & 13: Advanced & Functional Python
- **Exception Handling (\`try / except / else / finally\`)**:
  - \`try:\` attempts risky code; \`except ValueError:\` catches specific crashes; \`else:\` runs only if NO error happened; \`finally:\` ALWAYS runs for cleanup.
- **Modern Python Ch 12 Features**:
  - **Type Hints**: \`def add(a: int, b: int) -> int:\`
  - **Dictionary Merge**: \`merged = dict_a | dict_b\`
  - **List Comprehension**: \`[s * 2 for s in nums if s > 0]\`
  - **\`if __name__ == "__main__":\`** keeps test scripts from running when a module is imported.
- **Functional Tools (Ch 13)**:
  - \`lambda x: x * x\` (anonymous inline function)
  - \`map(fn, items)\` transforms every element; \`filter(fn, items)\` keeps matching elements; \`functools.reduce(fn, items)\` folds into one summary value.`,
      example_code: `# Safe Score Pipeline with Exceptions, Comprehensions & map/filter/reduce
from functools import reduce

raw_scores = ["88", "invalid", "94", "72"]
valid_scores = []

for item in raw_scores:
    try:
        valid_scores.append(int(item))
    except ValueError:
        print(f"Skipping bad entry: {item}")

boosted = [s + 2 for s in valid_scores]
honors = list(filter(lambda s: s >= 85, boosted))
total = reduce(lambda a, b: a + b, honors)

print("Boosted:", boosted)
print("Honors Sum:", total)`,
      example_explanation:
        '`try/except ValueError` skips `"invalid"` without crashing the script, a list comprehension adds `+2` grace marks, `filter` keeps `>= 85`, and `reduce` totals them.',
      difficulty: 'advanced',
      estimated_minutes: 22,
      xp_reward: 100,
      sort_order: 10,
      pedagogy: {
        source_reference: 'Python Handbook PDF — Chapters 12 & 13 (Exceptions, Comprehensions, lambda/map/filter/reduce, pp. 48–56)',
        what_you_will_learn: [
          'Graceful error recovery with `try / except / else / finally` and `raise`',
          'Cleaner loops with `enumerate()`, type hints, `|` dict merge, and list comprehensions',
          'Why `if __name__ == "__main__":` protects reusable Python modules',
          'Transforming sequences cleanly using `lambda`, `map()`, `filter()`, and `functools.reduce()`',
        ],
        simple_explanation:
          'Think of a campus result sheet containing a typo `"AB"` instead of marks. `try/except` acts like a safety net catching `"AB"` cleanly; a list comprehension gives everyone `+2` bonus marks in one line; `filter` keeps top scores; `reduce` adds them into a final prize pool.',
        real_life_example: {
          scenario: 'Cleaning & Aggregating Messy Exam CSV Marks',
          story:
            'Real student spreadsheets occasionally contain non-numeric entries like `"absent"` or `"invalid"`. Combining exception handling with comprehensions and `filter`/`reduce` turns messy rows into reliable analytics.',
          code_connection:
            '`try: valid.append(int(x)) except ValueError:` prevents one corrupt cell from crashing an entire department report.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Safe Transform -> Filter -> Reduce Pipeline',
          input: ['raw_scores = ["88", "invalid", "94", "72"]'],
          process: ['try/except int() -> [88, 94, 72]', 'comprehension +2 -> [90, 96, 74]', 'filter >= 85 -> [90, 96] -> reduce sum'],
          output: ['Boosted: [90, 96, 74]', 'Honors Sum: 186'],
        },
        code_walkthrough: [
          { line: 'try: valid_scores.append(int(item))', explanation: 'Attempts integer conversion inside exception guard.' },
          { line: 'except ValueError:', explanation: 'Catches non-numeric string errors cleanly without crashing.' },
          { line: 'boosted = [s + 2 for s in valid_scores]', explanation: 'List comprehension builds transformed list concisely.' },
          { line: 'honors = list(filter(lambda s: s >= 85, boosted))', explanation: 'Retains only items passing the lambda predicate.' },
          { line: 'total = reduce(lambda a, b: a + b, honors)', explanation: 'Sequentially combines elements (`90 + 96 = 186`).' },
        ],
        expected_output: `Skipping bad entry: invalid
Boosted: [90, 96, 74]
Honors Sum: 186`,
        suggested_modifications: [
          'Use `"-".join(str(x) for x in honors)` (Handbook Ch 13 `.join()`).',
          'Wrap division inside `try / except ZeroDivisionError:`.',
        ],
        common_mistakes: [
          {
            wrong: 'Writing a bare `except:` without specifying an exception class',
            why: 'Catching everything silently hides unrelated bugs or typos.',
            fix: 'Catch specific exceptions like `except ValueError:` or `except ZeroDivisionError:`.',
          },
          {
            wrong: 'Forgetting `list(...)` around `map(...)` or `filter(...)` when printing',
            why: 'In Python 3, `map` and `filter` return lazy iterator objects, not printed lists.',
            fix: 'Wrap in `list(map(...))` or iterate directly.',
          },
        ],
        quick_quiz: [
          {
            id: 'py10-q1',
            prompt: 'Which block in `try / except / else / finally` executes ALWAYS whether an error occurred or not?',
            options: ['try', 'except', 'else', 'finally'],
            correctIndex: 3,
            explanation: 'Chapter 12: `finally` always runs for guaranteed cleanup; `else` only runs when no exception occurred.',
          },
          {
            id: 'py10-q2',
            prompt: 'Which function applies a condition to KEEP only matching elements from a list?',
            options: ['map()', 'filter()', 'reduce()', 'join()'],
            correctIndex: 1,
            explanation: '`filter(fn, items)` keeps elements for which `fn(item)` is True.',
          },
        ],
        challenge_problem: {
          title: 'Multiplication Table Comprehension (Handbook Ch 12 Q3)',
          prompt: 'Generate `[5, 10, 15, ..., 50]` for `n = 5` using a single list comprehension.',
          starter_code: `n = 5
table = [n * i for i in range(1, 11)]
print(table)`,
          expected_hint: 'Loop `for i in range(1, 11)` inside `[...]`.',
        },
        summary_points: [
          'Catch expected failures specifically with `try / except <Type>:`; put guaranteed cleanup in `finally:`.',
          'List comprehensions, `enumerate()`, and `|` dict merges write concise modern Python.',
          '`lambda`, `map`, `filter`, and `reduce` compose clean data pipelines.',
        ],
      },
      exercise: {
        id: 'py-adv-10',
        title: 'Safe Parse & Filter Honors List Pipeline',
        prompt_markdown: `Write \`process_honors_total(raw_items)\` that:
1. Safely parses valid integer strings/numbers from \`raw_items\` using \`try/except ValueError\` (ignoring invalid entries like \`"N/A"\`),
2. Uses a list comprehension or \`filter\` to keep scores \`>= 80\`,
3. Returns the integer \`sum\` (or \`0\` if none qualify).

Print \`process_honors_total(["75", "88", "N/A", "92", "60"])\`.`,
        language: 'python',
        starter_code: `def process_honors_total(raw_items):
    # Safely parse ints, keep >= 80, return sum
    return 0

print(process_honors_total(["75", "88", "N/A", "92", "60"]))
`,
        solution_code: `def process_honors_total(raw_items):
    parsed = []
    for item in raw_items:
        try:
            parsed.append(int(item))
        except (ValueError, TypeError):
            continue
    honors = [x for x in parsed if x >= 80]
    return sum(honors)

print(process_honors_total(["75", "88", "N/A", "92", "60"]))`,
        solution_explanation:
          '`try/except (ValueError, TypeError)` safely ignores bad rows, `[x for x in parsed if x >= 80]` filters honors scores, and `sum(honors)` returns `0` cleanly when empty.',
        hints: [
          'Wrap `int(item)` in `try:` and handle `except (ValueError, TypeError):`.',
          'Filter `>= 80` with a list comprehension and return `sum(...)`.',
        ],
        xp_reward: 100,
        test_cases: [
          {
            id: 'py-adv-10-tc1',
            label: 'Prints 180 (88 + 92)',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: '180',
          },
          {
            id: 'py-adv-10-tc2',
            label: 'Returns 0 safely when all items invalid or < 80',
            test_type: 'python_assert',
            input_data: '',
            expected_output:
              'assert process_honors_total(["bad", "40", None]) == 0',
          },
        ],
      },
    },
  ],
};
