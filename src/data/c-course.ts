import type { CourseDefinition } from '@/types/database';

export const C_PROGRAMMING_COURSE: CourseDefinition = {
  slug: 'c-programming',
  title: 'C Programming (Complete MCA-101 Syllabus)',
  subtitle:
    'Learn C from scratch following the MCA-101 lecture sequence: compilation, operators, loops, arrays, strings, functions, pointers, structs & files',
  description:
    'Complete structured C programming curriculum grounded in the MCA-101 Lecture Notes (Modules I, II & III), enriched with real-life engineering college scenarios, interactive flowcharts, line-by-line walkthroughs, tracing tables, and quizzes.',
  category: 'Programming Fundamentals',
  difficulty: 'beginner',
  status: 'published',
  estimated_hours: 18,
  xp_reward: 650,
  prerequisites: [],
  learning_objectives: [
    'Understand how C source code is edited, compiled, assembled, linked, and executed',
    'Declare variables, constants, operators, and formatted printf/scanf I/O accurately',
    'Build branching logic, loops, 1-D/2-D arrays, and C strings with null terminators',
    'Design modular programs using C functions, call by value/reference, pointers, structs, and files',
  ],
  completion_criteria:
    'Pass all interactive lesson checks across Modules 1–3 and complete the syllabus quizzes.',
  primary_language: 'c',
  included_projects: [
    'attendance-eligibility-checker',
    'interactive-calculator',
    'student-management-system',
  ],
  theory_topics: [
    {
      title: 'Module I: Fundamentals, Operators, Decisions & Loops (Lectures 1–10)',
      summary:
        'Covers C history, compilation steps (.c -> .o -> executable), character set, identifiers, keywords, data types, constants, variables, all 8 operator families with precedence, if/else ladders, and while/do-while/for loops.',
      key_points: [
        'PDF Lectures 1–4: English analogy, compiler vs interpreter, `#include <stdio.h>`, `main()`, semicolons, keywords, and ASCII constants.',
        'PDF Lectures 5–6: Prefix/postfix `++`, ternary `?:`, bitwise `& | ^ << >>`, logical `&& || !`, and 15-level operator precedence.',
        'PDF Lectures 7–10: `if`, `if-else`, ladder, entry-controlled `while`/`for` vs exit-controlled `do-while`, `break`, and `continue`.',
      ],
      code_snippet:
        '#include <stdio.h>\nint main(void) {\n    int marks = 84;\n    printf("Marks: %d\\n", marks);\n    return 0;\n}',
      snippet_language: 'c',
    },
    {
      title: 'Module II: Arrays, Strings, Functions & Pointers (Lectures 11–23)',
      summary:
        'Covers 1-D arrays, 2-D matrices, null-terminated character strings (`\\0`), `<string.h>` library functions, user-defined functions (all 4 categories), call by value vs reference, recursion, storage classes, and pointer arithmetic.',
      key_points: [
        'PDF Lectures 11–13: Subscript bounds `0..n-1`, nested matrix loops, `strlen`, `strcmp`, `strcpy`, `strcat`.',
        'PDF Lectures 14–19: Function prototype, definition, call, actual vs formal args, `auto/register/static/extern` storage classes.',
        'PDF Lectures 20–23: Address-of `&`, dereference `*`, scaled pointer arithmetic, pointer-to-pointer `**p`, constant array base pointer.',
      ],
    },
    {
      title: 'Module III: Structures, Unions, Dynamic Memory & Files (Lectures 24–31)',
      summary:
        'Covers `struct` records, array of structures, nested structures, memory-sharing `union`, dynamic heap allocation (`malloc`, `calloc`, `realloc`, `free`), and `FILE *` file operations.',
      key_points: [
        'PDF Lectures 24–27: Separate member memory in `struct` vs shared largest-member memory in `union`.',
        'PDF Lectures 27–31: Runtime heap sizing via `malloc`/`calloc`/`free`, and `fopen`/`fclose`/`fgetc`/`fputs`/`fseek`.',
      ],
    },
  ],
  modules: [
    {
      slug: 'c-module-1',
      title: 'Module 1: C Fundamentals, Operators, Decisions & Loops',
      description: 'Lectures 1–10 from the C Lecture Notes PDF plus practical college examples.',
      sort_order: 1,
    },
    {
      slug: 'c-module-2',
      title: 'Module 2: Arrays, Strings, Functions & Pointers',
      description: 'Lectures 11–23 covering arrays, string.h, modular functions, scope, and pointers.',
      sort_order: 2,
    },
    {
      slug: 'c-module-3',
      title: 'Module 3: Structures, Unions, Dynamic Memory & Files',
      description: 'Lectures 24–31 covering composite records, heap memory, and permanent file storage.',
      sort_order: 3,
    },
  ],
  lessons: [
    {
      slug: 'intro-to-c-and-compilation',
      module_slug: 'c-module-1',
      sort_order: 1,
      title: '1. Introduction to C & Program Structure',
      concept_summary:
        'Understand why C was created, how `#include <stdio.h>`, `main()`, and `return 0;` work, and how the compiler builds an executable.',
      content_markdown:
        '### From PDF Lectures 1 & 2\n- **C History**: Developed by **Dennis Ritchie** at AT&T Bell Labs in 1972 for the UNIX OS and standardized as ANSI C.\n- **Compiler vs Interpreter**: A C compiler checks the whole program at once for syntax/semantic errors, translates it to assembly, assembles object code (`.o`), links library code, and creates an executable (`a.out` / `.exe`).\n- **Anatomy of a C Program**: Preprocessor (`#include <stdio.h>`), `int main(void)` entry point, `{ ... }` block statements ending in `;`, and `return 0;` signaling clean exit.',
      example_code:
        '/* First C Program: Campus Welcome Banner */\n#include <stdio.h>\n\nint main(void) {\n    printf("Welcome to ASIST C Lab!\\n");\n    return 0;\n}',
      example_explanation:
        '`#include <stdio.h>` gives access to `printf()`, execution starts at `main()`, `\\n` moves to a new line, and `return 0;` reports success to the operating system.',
      difficulty: 'beginner',
      estimated_minutes: 15,
      xp_reward: 50,
      exercise: {
        id: 'c-ex-1',
        title: 'Print Your College Coding Greeting',
        prompt_markdown:
          'Complete the C program so it includes `<stdio.h>`, starts at `int main(void)`, prints `Hello ASIST C Lab` on stdout, and returns `0`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nint main(void) {\n    // Print Hello ASIST C Lab\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nint main(void) {\n    printf("Hello ASIST C Lab\\n");\n    return 0;\n}\n',
        solution_explanation:
          '`printf("Hello ASIST C Lab\\n");` writes the message followed by a newline, and `return 0;` terminates `main()` cleanly.',
        hints: [
          'Remember every C statement inside `{ }` ends with a semicolon `;`.',
          'Use `printf("Hello ASIST C Lab\\n");` inside `main()`.',
        ],
        xp_reward: 40,
        test_cases: [
          {
            id: 'c1-t1',
            label: 'Uses stdio.h and main()',
            test_type: 'code_pattern',
            input_data: '',
            expected_output: '#include <stdio.h>|main|return 0',
          },
          {
            id: 'c1-t2',
            label: 'Prints Hello ASIST C Lab',
            test_type: 'stdout_contains',
            input_data: '',
            expected_output: 'Hello ASIST C Lab',
          },
        ],
      },
      pedagogy: {
        source_reference:
          'C Programming PDF — Module I, Lectures 1 & 2 (pp. 5–16) + Supplemental ASIST campus example.',
        what_you_will_learn: [
          'Why C is fast, portable, and still powers operating systems and compilers',
          'The 5-step C build pipeline: Edit (.c) -> Compile -> Assemble (.o) -> Link -> Execute',
          'Purpose of #include <stdio.h>, int main(void), printf(), semicolons, and return 0',
        ],
        simple_explanation:
          'Think of C like writing an official campus circular: `#include <stdio.h>` attaches the standard printing office tools (`printf`), `main()` is the main gate where the computer enters your program, and `return 0;` is the "all clear" slip handed back when the program finishes.',
        real_life_example: {
          scenario: 'Printing a Verified Attendance Slip',
          story:
            'Just as an office printer needs driver software loaded before printing a slip, C needs `#include <stdio.h>` before calling `printf()`. Every instruction is checked together by the compiler before printing starts.',
          code_connection:
            'If you forget `#include <stdio.h>` or a semicolon `;`, the compiler stops in Step 2 before creating any runnable file.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'C Compilation & Execution Pipeline (PDF Lecture 2)',
          caption: 'How your .c source file becomes a running machine program',
          input: ['Source Code (program.c)', 'Syntax & Semantic Check'],
          process: ['Assembler -> Object File (.o)', 'Linker + stdio.h Libraries'],
          output: ['Executable (a.out / .exe)', 'Console Output Window'],
        },
        code_walkthrough: [
          { line: '/* First C Program ... */', explanation: 'Comment line ignored by the compiler; documents program purpose.' },
          { line: '#include <stdio.h>', explanation: 'Preprocessor directive bringing printf() and scanf() declarations into the file.' },
          { line: 'int main(void) {', explanation: 'Every C program begins executing here; int indicates it returns an integer status.' },
          { line: 'printf("Welcome to ASIST C Lab!\\n");', explanation: 'Prints text to the console; \\n moves cursor to the next line.' },
          { line: 'return 0;', explanation: 'Signals zero errors back to the operating system.' },
        ],
        variable_boxes: [
          { name: 'main() return code', type: 'int', before: 'Running', after: '0 (Success)', explanation: 'Non-zero exit codes indicate runtime failure.' },
        ],
        expected_output: 'Welcome to ASIST C Lab!',
        suggested_modifications: [
          'Add a second printf() statement showing your Branch and Year.',
          'Add a multi-line /* ... */ comment documenting your Roll Number.',
        ],
        common_mistakes: [
          { wrong: 'printf("Hello")', why: 'Missing semicolon `;` at statement end causes a syntax error.', fix: 'printf("Hello");' },
          { wrong: 'Printf("Hello");', why: 'C is case-sensitive — `Printf` is not recognized.', fix: 'Use lowercase `printf`.' },
        ],
        quick_quiz: [
          {
            id: 'cq-1-1',
            prompt: 'Which phase combines your compiled .o object file with system library functions like printf()?',
            options: ['Editing', 'Preprocessing', 'Linking', 'Debugging'],
            correctIndex: 2,
            explanation: 'As taught in Lecture 2 Step 5, the Linker attaches library functions to object code to produce the executable.',
          },
          {
            id: 'cq-1-2',
            prompt: 'Where does execution of every standard C program always begin?',
            options: ['#include', 'main()', 'printf()', 'return 0'],
            correctIndex: 1,
            explanation: 'Lecture 2 specifies that program execution starts from main().',
          },
        ],
        challenge_problem: {
          title: 'Two-Line Student ID Badge',
          prompt: 'Print your name on line 1 and "Hello ASIST C Lab" on line 2 using two printf() calls.',
          starter_code: '#include <stdio.h>\n\nint main(void) {\n    // Line 1: Student name\n    // Line 2: Hello ASIST C Lab\n    return 0;\n}\n',
          expected_hint: 'Use \\n at the end of the first string so Line 2 starts on a fresh line.',
        },
        summary_points: [
          'C programs execute starting at `main()` inside `{ }` braces.',
          '`#include <stdio.h>` provides `printf()` and `scanf()`.',
          'Compilation transforms `.c` -> `.o` -> linked executable before running.',
        ],
      },
    },
    {
      slug: 'keywords-identifiers-variables-datatypes',
      module_slug: 'c-module-1',
      sort_order: 2,
      title: '2. Identifiers, Keywords, Constants & Data Types',
      concept_summary:
        'Master C identifier naming rules, reserved keywords, primary data types (`int`, `float`, `double`, `char`), and constants.',
      content_markdown:
        '### From PDF Lectures 3 & 4\n- **Identifiers**: Names for variables/functions containing only letters, digits, and `_`, starting with a letter or `_` (never a digit, no spaces, cannot be a keyword like `int`, and case-sensitive).\n- **Built-in Data Types**: `int` (whole numbers), `float` (decimal numbers), `double` (higher precision decimals), `char` (single character `\'A\'`), plus qualifiers (`short`, `long`, `signed`, `unsigned`).\n- **Constants vs Variables**: `#define PASS_MARK 40` creates a symbolic constant that cannot change; variables like `int marks = 78;` hold changeable values in memory.',
      example_code:
        '#include <stdio.h>\n#define MAX_MARKS 100\n\nint main(void) {\n    int marks = 85;\n    float gpa = 8.75f;\n    char grade = \'A\';\n    printf("Marks: %d/%d, GPA: %.2f, Grade: %c\\n", marks, MAX_MARKS, gpa, grade);\n    return 0;\n}',
      example_explanation:
        '`%d` formats `int`, `%.2f` formats `float` to 2 decimal places, and `%c` prints a single `char`.',
      difficulty: 'beginner',
      estimated_minutes: 15,
      xp_reward: 50,
      exercise: {
        id: 'c-ex-2',
        title: 'Store & Print Student Record Fields',
        prompt_markdown:
          'Declare `int year = 2;`, `float pct = 86.5f;`, and `char section = \'A\';`, then print `Year=2 Pct=86.5 Sec=A`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nint main(void) {\n    int year = 2;\n    float pct = 86.5f;\n    char section = \'A\';\n    // Print formatted record\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nint main(void) {\n    int year = 2;\n    float pct = 86.5f;\n    char section = \'A\';\n    printf("Year=%d Pct=%.1f Sec=%c\\n", year, pct, section);\n    return 0;\n}\n',
        solution_explanation:
          'Format specifiers must match variable types in order: `%d` for `int`, `%.1f` for `float`, `%c` for `char`.',
        hints: ['Use `printf("Year=%d Pct=%.1f Sec=%c\\n", year, pct, section);`.'],
        xp_reward: 45,
        test_cases: [
          {
            id: 'c2-t1',
            label: 'Prints Year=2 Pct=86.5 Sec=A',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Year=2 Pct=86.5 Sec=A',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module I, Lectures 3 & 4 (pp. 17–24) + Student Record example.',
        what_you_will_learn: [
          'Valid vs invalid identifier rules (and why C is case-sensitive)',
          'Core C types: int, float, double, char and signed/unsigned qualifiers',
          'Difference between string literals ("A") and character constants (\'A\')',
        ],
        simple_explanation:
          'Data types tell the C compiler what size container to reserve in memory: an `int` holds whole numbers (like roll numbers), `float`/`double` hold decimals (like percentage), and `char` holds one character (like grade `\'A\'`). Uninitialized local variables contain unpredictable "garbage" values.',
        real_life_example: {
          scenario: 'Filling an Exam Registration Form',
          story:
            'Every box on a college exam form expects a specific kind of value: integer for Semester, decimal for SGPA, and single letter for Section. Declaring types in C works the same way.',
          code_connection: 'Matching `%d`, `%f`, and `%c` in `printf` ensures values display cleanly.',
        },
        visual_diagram: {
          kind: 'memory',
          title: 'Typed Memory Containers in C',
          caption: 'Each type reserves an exact byte footprint in memory',
          cells: [
            { address: 'year', label: 'int', value: '2 (whole)', highlight: true },
            { address: 'pct', label: 'float', value: '86.5 (decimal)' },
            { address: 'section', label: 'char', value: "'A' (ASCII 65)" },
            { address: 'MAX_MARKS', label: '#define', value: '100 (constant)' },
          ],
        },
        code_walkthrough: [
          { line: '#define MAX_MARKS 100', explanation: 'Symbolic constant substituted before compilation.' },
          { line: 'int marks = 85;', explanation: 'Declares integer variable marks and initializes it to avoid garbage data.' },
          { line: 'float gpa = 8.75f;', explanation: 'Single-precision floating-point decimal with f suffix.' },
          { line: "char grade = 'A';", explanation: 'Single quotes store character ASCII value 65 (unlike double quotes "A" which add \\0).' },
        ],
        variable_boxes: [
          { name: 'marks', type: 'int', before: 'garbage', after: '85', explanation: 'Assigned at initialization' },
          { name: 'grade', type: 'char', before: 'garbage', after: "'A' (65)", explanation: 'Stored as ASCII integer code' },
        ],
        expected_output: 'Marks: 85/100, GPA: 8.75, Grade: A',
        suggested_modifications: [
          'Change pct precision from %.1f to %.2f and observe trailing zero formatting.',
          'Check sizeof(int) and sizeof(double) using %zu.',
        ],
        common_mistakes: [
          { wrong: 'int 2roll = 10;', why: 'Identifiers cannot start with a digit.', fix: 'int roll2 = 10;' },
          { wrong: 'char g = "A";', why: 'Double quotes create a string literal pointer, not a single char.', fix: "char g = 'A';" },
        ],
        quick_quiz: [
          {
            id: 'cq-2-1',
            prompt: 'Which of these is a VALID C identifier?',
            options: ['5roll', 'net_salary', 'avg marks', 'int'],
            correctIndex: 1,
            explanation: 'Identifiers can contain letters, digits, and `_`, start with a letter or `_`, and cannot contain spaces or keywords.',
          },
          {
            id: 'cq-2-2',
            prompt: 'What does an uninitialized local variable contain in C?',
            options: ['Guaranteed 0', 'NULL string', 'Unpredictable garbage value', 'Compile error always'],
            correctIndex: 2,
            explanation: 'Lecture 4 explains that local variables declared without an initial value hold a garbage value.',
          },
        ],
        challenge_problem: {
          title: 'Campus Fee Receipt Constants',
          prompt: 'Define `#define LAB_FEE 500`, store `int tuition = 12000;`, and print `Total=12500`.',
          starter_code: '#include <stdio.h>\n#define LAB_FEE 500\n\nint main(void) {\n    int tuition = 12000;\n    // Print Total=12500\n    return 0;\n}\n',
          expected_hint: 'Pass `tuition + LAB_FEE` directly into `printf("Total=%d\\n", tuition + LAB_FEE);`.',
        },
        summary_points: [
          'Always initialize local variables before reading them.',
          'Single quotes `\'A\'` denote a `char`; double quotes `"A"` denote a string.',
          'Use `%d` (int), `%f` (float), `%lf` (double), and `%c` (char).',
        ],
      },
    },
    {
      slug: 'operators-expressions-and-percentage',
      module_slug: 'c-module-1',
      sort_order: 3,
      title: '3. Expressions, Operators & Student Percentage',
      concept_summary:
        'Use arithmetic, mixed-mode casting, prefix/postfix increment, relational, ternary `?:`, bitwise, and logical operators safely.',
      content_markdown:
        '### From PDF Lectures 5 & 6\n- **Integer vs Mixed Arithmetic**: `450 / 500` in C equals `0` because both operands are integers! Dividing by `500.0` (or `(double)total`) promotes to floating-point division.\n- **Increment / Decrement**: Prefix `++y` increments before returning; postfix `x++` returns original value first, then increments.\n- **Bitwise & Logical**: `&&` (AND), `||` (OR), `!` (NOT) return `1` or `0`; bitwise `& | ^ << >>` operate on bits of integers; ternary `cond ? a : b` selects concisely.',
      example_code:
        '#include <stdio.h>\n\nint main(void) {\n    int m1 = 82, m2 = 91, m3 = 79;\n    int total = m1 + m2 + m3;\n    double percentage = (total / 300.0) * 100.0;\n    printf("Total: %d | Percentage: %.2f%%\\n", total, percentage);\n    return 0;\n}',
      example_explanation:
        'Using `300.0` forces floating-point arithmetic (`84.00%`) instead of truncating `252 / 300` to `0`. Notice `%%` prints a literal `%`.',
      difficulty: 'beginner',
      estimated_minutes: 18,
      xp_reward: 60,
      exercise: {
        id: 'c-ex-3',
        title: 'Calculate Student Total & Percentage',
        prompt_markdown:
          'Given `int s1 = 75, s2 = 85, s3 = 90;`, compute `total` (`250`) and `pct` using floating-point division out of `300.0`, and print `Total=250 Pct=83.33`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nint main(void) {\n    int s1 = 75, s2 = 85, s3 = 90;\n    int total = s1 + s2 + s3;\n    double pct = 0.0; // Fix using mixed-mode arithmetic\n    printf("Total=%d Pct=%.2f\\n", total, pct);\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nint main(void) {\n    int s1 = 75, s2 = 85, s3 = 90;\n    int total = s1 + s2 + s3;\n    double pct = (total / 300.0) * 100.0;\n    printf("Total=%d Pct=%.2f\\n", total, pct);\n    return 0;\n}\n',
        solution_explanation:
          'Dividing integer `total` by `300.0` triggers mixed-mode arithmetic returning `0.83333...`, which `* 100.0` scales to `83.33`.',
        hints: ['Replace `0.0` with `(total / 300.0) * 100.0`.'],
        xp_reward: 50,
        test_cases: [
          {
            id: 'c3-t1',
            label: 'Prints Total=250 Pct=83.33',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Total=250 Pct=83.33',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module I, Lectures 5 & 6 (pp. 25–32) + Student Percentage problem.',
        what_you_will_learn: [
          'Why int/int truncates decimals and how mixed-mode division works',
          'Difference between prefix (++x) and postfix (x++)',
          'Relational, logical (&&, ||, !), ternary (?:), bitwise, and operator precedence',
        ],
        simple_explanation:
          'Operators are symbols that transform values. In C, dividing two whole numbers always drops the fraction (`5 / 2` gives `2`). Making at least one number a decimal (`5 / 2.0`) keeps the precision (`2.5`).',
        real_life_example: {
          scenario: 'Semester Exam Percentage Sheet',
          story:
            'If a student scores `252` out of `300`, integer division `252 / 300` would report `0%`! Converting the divisor to `300.0` preserves the exact decimal `84.00%`.',
          code_connection: '`double pct = (total / 300.0) * 100.0;` uses mixed-mode promotion.',
        },
        visual_diagram: {
          kind: 'ipo',
          title: 'Input -> Mixed-Mode Calculation -> Percentage Output',
          input: ['s1 = 75, s2 = 85, s3 = 90'],
          process: ['total = s1 + s2 + s3 (250)', 'pct = (250 / 300.0) * 100.0'],
          output: ['Total=250 Pct=83.33'],
        },
        code_walkthrough: [
          { line: 'int total = m1 + m2 + m3;', explanation: 'Adds three integers into total.' },
          { line: 'double percentage = (total / 300.0) * 100.0;', explanation: '300.0 promotes total to double before dividing, avoiding truncation.' },
          { line: 'printf("... %.2f%%\\n", ...);', explanation: '%.2f rounds output to 2 decimal places; %% prints a percent symbol.' },
        ],
        variable_boxes: [
          { name: 'total', type: 'int', before: 'uninitialized', after: '252', explanation: '82 + 91 + 79' },
          { name: 'percentage', type: 'double', before: '0.0', after: '84.00', explanation: '(252 / 300.0) * 100.0' },
        ],
        expected_output: 'Total: 252 | Percentage: 84.00%',
        suggested_modifications: [
          'Use the ternary operator `(pct >= 40.0) ? "PASS" : "FAIL"` to print pass status.',
          'Check prefix vs postfix increment by printing `x++` vs `++x`.',
        ],
        common_mistakes: [
          { wrong: 'double pct = (total / 300) * 100;', why: 'total / 300 performs integer division -> 0.', fix: 'Use 300.0 instead of 300.' },
          { wrong: 'if (5.5 % 2 == 0)', why: 'Modulus `%` cannot be applied to floats/doubles in C (PDF Lecture 5).', fix: 'Use `%` only with integers.' },
        ],
        quick_quiz: [
          {
            id: 'cq-3-1',
            prompt: 'If `int x = 5; int y = x++;`, what are `y` and `x` afterward?',
            options: ['y=6, x=6', 'y=5, x=6', 'y=5, x=5', 'y=6, x=5'],
            correctIndex: 1,
            explanation: 'In postfix `x++`, the current value (5) is assigned to `y` first, then `x` increments to 6 (PDF p. 27).',
          },
          {
            id: 'cq-3-2',
            prompt: 'What does integer division `7 / 2` evaluate to in C?',
            options: ['3.5', '3', '4', '0'],
            correctIndex: 1,
            explanation: 'Dividing two `int` operands truncates the decimal fraction and returns integer `3` (PDF Lecture 5).',
          },
        ],
        challenge_problem: {
          title: 'Shopping Bill with Discount',
          prompt: 'Compute bill for 3 items (`450 + 250 + 300 = 1000`), apply a 10% discount if `bill >= 1000` using ternary `?:`, and print `Final=900.00`.',
          starter_code: '#include <stdio.h>\n\nint main(void) {\n    double bill = 450 + 250 + 300;\n    double final_bill = (bill >= 1000) ? bill * 0.90 : bill;\n    printf("Final=%.2f\\n", final_bill);\n    return 0;\n}\n',
          expected_hint: 'Ternary syntax from Lecture 5: `condition ? value_if_true : value_if_false`.',
        },
        summary_points: [
          'Include a decimal literal like `.0` when dividing integers for percentages.',
          '`&&` requires both sides true; `||` requires at least one side true.',
          'Prefix `++x` updates before use; postfix `x++` updates after use.',
        ],
      },
    },
    {
      slug: 'conditionals-and-decision-making',
      module_slug: 'c-module-1',
      sort_order: 4,
      title: '4. Decision Making: `if`, `if-else` & `else-if` Ladder',
      concept_summary:
        'Control program branching using `if`, `if-else`, nested conditions, and `else-if` ladders for grading and attendance checks.',
      content_markdown:
        '### From PDF Lectures 9 & 10\n- **`if` & `if-else`**: Non-zero expressions evaluate as true; `0` is false. Always use `==` for equality (not `=`).\n- **`else-if` Ladder**: Checks conditions from top to bottom and executes only the **first** matching branch, skipping the rest until the final `else` fallback.',
      example_code:
        '#include <stdio.h>\n\nint main(void) {\n    int attendance = 78;\n    if (attendance >= 75) {\n        printf("Eligible for Exam\\n");\n    } else {\n        printf("Attendance Shortage\\n");\n    }\n    return 0;\n}',
      example_explanation:
        'Because `78 >= 75` is true (non-zero), the `if` block runs and the `else` block is skipped.',
      difficulty: 'beginner',
      estimated_minutes: 15,
      xp_reward: 60,
      exercise: {
        id: 'c-ex-4',
        title: 'Attendance & Marks Eligibility Checker',
        prompt_markdown:
          'Given `int attendance = 72; int medical_cert = 1;`, print `Allowed` if `attendance >= 75` OR `(attendance >= 65 && medical_cert == 1)`, else print `Detained`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nint main(void) {\n    int attendance = 72;\n    int medical_cert = 1;\n    // Write if / else if / else decision\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nint main(void) {\n    int attendance = 72;\n    int medical_cert = 1;\n    if (attendance >= 75) {\n        printf("Allowed\\n");\n    } else if (attendance >= 65 && medical_cert == 1) {\n        printf("Allowed\\n");\n    } else {\n        printf("Detained\\n");\n    }\n    return 0;\n}\n',
        solution_explanation:
          'The first condition `72 >= 75` is false, so execution enters `else if` where `72 >= 65 && 1 == 1` is true, printing `Allowed`.',
        hints: ['Check `if (attendance >= 75)` first, then `else if (attendance >= 65 && medical_cert == 1)`.'],
        xp_reward: 50,
        test_cases: [
          {
            id: 'c4-t1',
            label: 'Prints Allowed',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Allowed',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module I, Lectures 9 & 10 (pp. 41–45) + College Attendance Eligibility example.',
        what_you_will_learn: [
          'Bidirectional if-else vs multi-branch else-if ladders',
          'Nested if conditions combined with && and ||',
          'Why assignment `=` inside `if(x = 5)` is a classic bug',
        ],
        simple_explanation:
          'An `else-if` ladder works like a university grade scale: once your score fits the highest matching tier, C picks that branch and stops testing lower tiers.',
        real_life_example: {
          scenario: 'Hall Ticket Attendance Rules',
          story:
            'At college, >=75% attendance clears you immediately. Between 65% and 74%, you are allowed only if an approved medical certificate is on file (`1`). Otherwise you are detained.',
          code_connection: '`else if (attendance >= 65 && medical_cert == 1)` models both rules in one clear check.',
        },
        code_walkthrough: [
          { line: 'if (attendance >= 75)', explanation: 'Checks standard 75% threshold first.' },
          { line: 'else if (attendance >= 65 && medical_cert == 1)', explanation: 'Runs only if first check was false; verifies both condonation band and certificate.' },
          { line: 'else', explanation: 'Fallback branch when all conditions above evaluate to false.' },
        ],
        expected_output: 'Eligible for Exam',
        suggested_modifications: [
          'Test `medical_cert = 0` to verify `Detained` prints.',
          'Add an `else-if` grade ladder (`>=90` Ex, `>=80` A, `>=70` B, else Pass/Fail).',
        ],
        common_mistakes: [
          { wrong: 'if (n % 2 = 0)', why: 'Single `=` is assignment, not comparison (note: PDF p.52 shows this common typo!).', fix: 'if (n % 2 == 0)' },
          { wrong: 'if (x > 10); { printf("Hi"); }', why: 'Stray semicolon ends the `if` statement prematurely.', fix: 'Remove semicolon after `if (...)`.' },
        ],
        quick_quiz: [
          {
            id: 'cq-4-1',
            prompt: 'In an `if ... else if ... else` ladder, if the first `if` is true, what happens to subsequent `else if` blocks?',
            options: ['All are checked', 'Only the last one runs', 'They are skipped', 'Compiler error'],
            correctIndex: 2,
            explanation: 'PDF Lecture 10 states: once a condition satisfies in the ladder, remaining nested `else if` checks are not executed.',
          },
          {
            id: 'cq-4-2',
            prompt: 'Why is `if (marks = 100)` a bug compared to `if (marks == 100)`?',
            options: ['== assigns values', '= assigns 100 instead of checking equality', 'C does not support ==', '100 is not valid in if'],
            correctIndex: 1,
            explanation: 'Single `=` is the assignment operator; equality comparison always uses double `==` (PDF Lecture 9).',
          },
        ],
        challenge_problem: {
          title: 'College Grade Classification',
          prompt: 'Print `Grade A` for marks `>= 80`, `Grade B` for `>= 60`, else `Needs Practice` for `int marks = 85;`.',
          starter_code: '#include <stdio.h>\n\nint main(void) {\n    int marks = 85;\n    // Add else-if ladder\n    return 0;\n}\n',
          expected_hint: 'Place higher threshold `marks >= 80` before `marks >= 60`.',
        },
        summary_points: [
          'Use `==` for equality tests inside `if`.',
          '`else` cannot stand alone without a preceding `if`.',
          'Order `else-if` checks from strictest/highest to lowest.',
        ],
      },
    },
    {
      slug: 'loops-while-dowhile-for',
      module_slug: 'c-module-1',
      sort_order: 5,
      title: '5. Loops: `while`, `do-while`, `for`, `break` & `continue`',
      concept_summary:
        'Repeat tasks cleanly using entry-controlled `while`/`for` loops, exit-controlled `do-while`, and `break`/`continue` flow controls.',
      content_markdown:
        '### From PDF Lectures 7 & 8\n- **`while` Loop**: Tests condition *before* entering body. If initially false, runs 0 times.\n- **`do-while` Loop**: Executes body *at least once*, then checks `while(condition);` (notice trailing semicolon!). Great for menu-driven programs.\n- **`for` Loop**: `for(init; condition; update)` packs counter setup, test, and step cleanly on one line.\n- **`break` vs `continue`**: `break` exits the loop immediately; `continue` skips the rest of the current iteration and jumps to the next step.',
      example_code:
        '#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        sum = sum + i;\n    }\n    printf("Sum 1..5 = %d\\n", sum);\n    return 0;\n}',
      example_explanation:
        'Initializes `i = 1`, repeats while `i <= 5`, adds `i` to `sum`, and increments `i` after each iteration.',
      difficulty: 'beginner',
      estimated_minutes: 18,
      xp_reward: 65,
      exercise: {
        id: 'c-ex-5',
        title: 'Sum Even Bills Using for + continue',
        prompt_markdown:
          'Loop `i` from `1` to `6`. Skip odd numbers with `continue`, accumulate even numbers (`2 + 4 + 6 = 12`) in `sum`, and print `EvenSum=12`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 6; i++) {\n        // Use continue on odd i, add even i to sum\n    }\n    printf("EvenSum=%d\\n", sum);\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 6; i++) {\n        if (i % 2 != 0) continue;\n        sum += i;\n    }\n    printf("EvenSum=%d\\n", sum);\n    return 0;\n}\n',
        solution_explanation:
          'When `i` is odd (`1, 3, 5`), `continue` jumps straight to `i++`. Only `2, 4, 6` reach `sum += i;`.',
        hints: ['Check `if (i % 2 != 0) continue;` inside the loop before `sum += i;`.'],
        xp_reward: 50,
        test_cases: [
          {
            id: 'c5-t1',
            label: 'Prints EvenSum=12',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'EvenSum=12',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module I, Lectures 7 & 8 (pp. 33–40).',
        what_you_will_learn: [
          'Comparing while (0 or more runs) vs do-while (at least 1 run)',
          '3 parts of a for loop header: initialization, condition, update',
          'Controlling loops early with break and continue',
        ],
        simple_explanation:
          'A `for` loop is ideal when you already know how many items to process (e.g., 5 subject marks). A `do-while` loop runs a menu at least once before asking "Continue? (y/n)".',
        real_life_example: {
          scenario: 'Cashier Scanning 5 Items in a Shopping Cart',
          story:
            'A cashier scans items `1` through `5`, adding each price to `total`. If an item is canceled (`continue`), it skips adding that price without shutting down the register (`break`).',
          code_connection: '`for (int i = 1; i <= 5; i++)` tracks each scanned item cleanly.',
        },
        code_walkthrough: [
          { line: 'int sum = 0;', explanation: 'Accumulator starts at 0 before the loop.' },
          { line: 'for (int i = 1; i <= 5; i++)', explanation: 'Runs for i = 1, 2, 3, 4, 5 and stops when i reaches 6.' },
          { line: 'sum = sum + i;', explanation: 'Adds current i onto running total.' },
        ],
        trace_table: [
          { step: 'Init', variables: { i: 1, sum: 0 }, note: 'Loop starts (1 <= 5 true)' },
          { step: 'Iter 1', variables: { i: 2, sum: 1 }, note: 'Added 1, i++ -> 2' },
          { step: 'Iter 2', variables: { i: 3, sum: 3 }, note: 'Added 2, i++ -> 3' },
          { step: 'Iter 3', variables: { i: 4, sum: 6 }, note: 'Added 3, i++ -> 4' },
          { step: 'Iter 4', variables: { i: 5, sum: 10 }, note: 'Added 4, i++ -> 5' },
          { step: 'End', variables: { i: 6, sum: 15 }, note: 'Added 5, i=6 fails (<=5), exit' },
        ],
        expected_output: 'Sum 1..5 = 15',
        suggested_modifications: [
          'Stop the loop early when `sum > 10` using `if (sum > 10) break;`.',
          'Rewrite the loop using a `while` loop.',
        ],
        common_mistakes: [
          { wrong: 'while (condition);', why: 'Semicolon right after `while(...)` creates an empty infinite body!', fix: 'Only put `;` after `do { ... } while(condition);`.' },
        ],
        quick_quiz: [
          {
            id: 'cq-5-1',
            prompt: 'Which loop guarantees its body executes at least once even if the condition is initially false?',
            options: ['for loop', 'while loop', 'do-while loop', 'nested if'],
            correctIndex: 2,
            explanation: 'PDF Lecture 7 explains `do-while` evaluates the condition at the bottom after executing once.',
          },
          {
            id: 'cq-5-2',
            prompt: 'What is the difference between `break` and `continue` inside a loop?',
            options: ['Both exit the loop', 'break exits the loop immediately; continue skips only the current iteration', 'continue terminates main()', 'There is no difference'],
            correctIndex: 1,
            explanation: 'PDF Lecture 8 contrasts `break` (exits loop) vs `continue` (jumps directly to the next iteration).',
          },
        ],
        challenge_problem: {
          title: 'Multiplication Table Printer',
          prompt: 'Use a `for` loop to print `5 x 1 = 5` up to `5 x 3 = 15`.',
          starter_code: '#include <stdio.h>\n\nint main(void) {\n    for (int i = 1; i <= 3; i++) {\n        printf("5 x %d = %d\\n", i, 5 * i);\n    }\n    return 0;\n}\n',
          expected_hint: 'Pass both `i` and `5 * i` into `printf`.',
        },
        summary_points: [
          'Use `for` when iteration count is known; `while` when condition-driven; `do-while` for post-tested menus.',
          '`break` exits the loop completely; `continue` skips to the next iteration.',
        ],
      },
    },
    {
      slug: 'arrays-and-strings-in-c',
      module_slug: 'c-module-2',
      sort_order: 6,
      title: '6. 1-D Arrays, 2-D Matrices & Strings (`<string.h>`)',
      concept_summary:
        'Store lists and tables in contiguous arrays and manipulate null-terminated strings (`\\0`) using `<string.h>`.',
      content_markdown:
        '### From PDF Lectures 11, 12 & 13\n- **1-D Arrays**: Fixed-size contiguous block of identical types indexed `0..n-1`. Cannot assign `b = a;` directly—copy element by element.\n- **2-D Arrays**: Matrices `int mat[rows][cols];` traversed by nested loops.\n- **Strings**: `char name[] = "John";` automatically appends `\'\\0\'` null character at the end. `<string.h>` supplies `strlen()`, `strcmp()`, `strcpy()`, and `strcat()`.',
      example_code:
        '#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    int marks[4] = {80, 90, 85, 95};\n    int total = 0;\n    for (int i = 0; i < 4; i++) total += marks[i];\n    char course[] = "ASIST";\n    printf("Total=%d Len=%zu\\n", total, strlen(course));\n    return 0;\n}',
      example_explanation:
        'Iterates indices `0..3` to sum `350`, and `strlen("ASIST")` counts characters excluding `\\0` (`5`).',
      difficulty: 'intermediate',
      estimated_minutes: 20,
      xp_reward: 75,
      exercise: {
        id: 'c-ex-6',
        title: 'Find Max Marks in an Array',
        prompt_markdown:
          'Given `int scores[5] = {72, 94, 88, 91, 65};` and `char tag[] = "CSE";`, find the maximum score (`94`) and print `Tag=CSE Len=3 Max=94`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    int scores[5] = {72, 94, 88, 91, 65};\n    char tag[] = "CSE";\n    int max = scores[0];\n    // Find highest score\n    printf("Tag=%s Len=%zu Max=%d\\n", tag, strlen(tag), max);\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    int scores[5] = {72, 94, 88, 91, 65};\n    char tag[] = "CSE";\n    int max = scores[0];\n    for (int i = 1; i < 5; i++) {\n        if (scores[i] > max) max = scores[i];\n    }\n    printf("Tag=%s Len=%zu Max=%d\\n", tag, strlen(tag), max);\n    return 0;\n}\n',
        solution_explanation:
          'Starting `max` at `scores[0]` and comparing elements `1..4` updates `max` to `94`.',
        hints: ['Loop `i` from `1` to `< 5` and update `if (scores[i] > max) max = scores[i];`.'],
        xp_reward: 60,
        test_cases: [
          {
            id: 'c6-t1',
            label: 'Prints Tag=CSE Len=3 Max=94',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Tag=CSE Len=3 Max=94',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module I & II, Lectures 11–13 (pp. 45–63).',
        what_you_will_learn: [
          'Why array indices always start at 0 and end at size - 1',
          'How strings store a trailing `\\0` null terminator',
          'Using strlen(), strcmp(), strcpy(), and strcat() safely',
        ],
        simple_explanation:
          'An array is like a row of consecutive college lockers labeled `0, 1, 2...`. A C string is simply an array of characters with a special stop sign (`\\0`) at the end so `printf` knows where to stop reading.',
        real_life_example: {
          scenario: 'Topper Score Finder Across 5 Subjects',
          story:
            'Instead of creating 5 separate variables `m1..m5`, an array `scores[5]` holds all marks side-by-side so one loop can find the highest score.',
          code_connection: '`scores[i]` checks each subject slot in memory.',
        },
        visual_diagram: {
          kind: 'memory',
          title: 'Contiguous String Memory ("ASIST\\0") — PDF Lecture 12',
          caption: 'Null terminator marks end of string excluding length',
          cells: [
            { address: '1000', label: 's[0]', value: "'A'", highlight: true },
            { address: '1001', label: 's[1]', value: "'S'" },
            { address: '1002', label: 's[2]', value: "'I'" },
            { address: '1003', label: 's[3]', value: "'S'" },
            { address: '1004', label: 's[4]', value: "'T'" },
            { address: '1005', label: 's[5]', value: "'\\0'" },
          ],
        },
        code_walkthrough: [
          { line: 'int marks[4] = {80, 90, 85, 95};', explanation: 'Allocates 4 contiguous integers on the stack.' },
          { line: 'char course[] = "ASIST";', explanation: 'Reserves 6 bytes: 5 characters plus trailing null byte \\0.' },
          { line: 'strlen(course)', explanation: 'Returns 5 (excludes \\0).' },
        ],
        expected_output: 'Total=350 Len=5',
        suggested_modifications: [
          'Compare two strings with `strcmp("CSE", "CSE") == 0`.',
          'Declare a 2x3 matrix `int mat[2][3]` and print all elements with nested loops.',
        ],
        common_mistakes: [
          { wrong: 'int a[3]; a[3] = 10;', why: 'Index 3 is out of bounds for size 3 (valid indices are 0, 1, 2).', fix: 'Access a[0], a[1], or a[2].' },
        ],
        quick_quiz: [
          {
            id: 'cq-6-1',
            prompt: 'What value does `strcmp("code", "code")` return when two C strings match?',
            options: ['1', '-1', '0', '4'],
            correctIndex: 2,
            explanation: 'PDF Lecture 13 notes `strcmp(s1, s2)` returns `0` when strings are identical.',
          },
          {
            id: 'cq-6-2',
            prompt: 'Which special character marks the end of every string in C?',
            options: ["'\\n'", "'\\0'", "'\\t'", "' '"],
            correctIndex: 1,
            explanation: 'Strings in C are character arrays terminated by the null character `\\0` (PDF Lecture 12).',
          },
        ],
        challenge_problem: {
          title: '2-D Matrix Row Sum',
          prompt: 'Sum all 4 elements of `int m[2][2] = {{10, 20}, {30, 40}};` using nested loops (`100`).',
          starter_code: '#include <stdio.h>\n\nint main(void) {\n    int m[2][2] = {{10, 20}, {30, 40}};\n    int sum = 0;\n    for (int r = 0; r < 2; r++)\n        for (int c = 0; c < 2; c++)\n            sum += m[r][c];\n    printf("MatrixSum=%d\\n", sum);\n    return 0;\n}\n',
          expected_hint: 'Outer loop iterates rows `r`, inner loop iterates columns `c`.',
        },
        summary_points: [
          'Arrays start at index 0; total bytes = `sizeof(type) * size`.',
          'Strings end with `\\0`; use `<string.h>` functions instead of `==` or `=`.',
        ],
      },
    },
    {
      slug: 'functions-parameters-and-pointers',
      module_slug: 'c-module-2',
      sort_order: 7,
      title: '7. Functions, Call by Value/Reference, Recursion & Pointers',
      concept_summary:
        'Break large monolithic code into modular functions, compare call by value vs pointer call by reference, use `static`/recursion, and trace pointers.',
      content_markdown:
        '### From PDF Lectures 14–23\n- **Modular Functions**: Declare a **prototype** (`int add(int, int);`), define the function with **formal parameters**, and invoke it with **actual arguments**.\n- **4 Categories**: (1) no args / no return, (2) no args / return, (3) args / no return, (4) args / return.\n- **Call by Value vs Reference**: Call by value copies values (originals stay unchanged). Passing `&x` into `int *p` (call by reference) lets the function modify the caller variable via `*p`!\n- **Storage Classes & Recursion**: `static` retains values across calls; recursive functions call themselves with a base case (e.g., factorial).',
      example_code:
        '#include <stdio.h>\n\nvoid swap(int *a, int *b) {\n    int temp = *a;\n    *a = *b;\n    *b = temp;\n}\n\nint main(void) {\n    int x = 12, y = 32;\n    swap(&x, &y);\n    printf("After swap: x=%d y=%d\\n", x, y);\n    return 0;\n}',
      example_explanation:
        'Passing `&x` and `&y` sends memory addresses to `swap()`, so `*a` and `*b` swap the actual caller variables.',
      difficulty: 'intermediate',
      estimated_minutes: 22,
      xp_reward: 85,
      exercise: {
        id: 'c-ex-7',
        title: 'Write a Modular Factorial Function',
        prompt_markdown:
          'Implement `int factorial(int n)` using recursion (`n <= 1` returns `1`, else `n * factorial(n - 1)`), call `factorial(5)`, and print `5! = 120`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nint factorial(int n) {\n    // Base case and recursive step\n    return 1;\n}\n\nint main(void) {\n    printf("5! = %d\\n", factorial(5));\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nint factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n}\n\nint main(void) {\n    printf("5! = %d\\n", factorial(5));\n    return 0;\n}\n',
        solution_explanation:
          'Recursion stops at base case `n <= 1` and multiplies back `5 * 4 * 3 * 2 * 1 = 120`.',
        hints: ['Add `if (n <= 1) return 1;` followed by `return n * factorial(n - 1);`.'],
        xp_reward: 65,
        test_cases: [
          {
            id: 'c7-t1',
            label: 'Prints 5! = 120',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: '5! = 120',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module II, Lectures 14–23 (pp. 63–97).',
        what_you_will_learn: [
          'Function prototype, definition, and call',
          'Difference between call by value and pointer-based call by reference',
          'Pointers (& address, * dereference), static variables, and recursion base cases',
        ],
        simple_explanation:
          'Call by value hands a friend a photocopy of your notes — edits on the copy do not change your original. Call by reference (`&x`, `*p`) hands over your locker key (`&x`), so edits inside `*p` update the original value.',
        real_life_example: {
          scenario: 'Menu-Driven Calculator Using Functions',
          story:
            'Instead of stuffing all calculator math inside `main()`, modular functions (`add`, `sub`, `factorial`) keep code reusable and easy to debug (PDF Lecture 18).',
          code_connection: 'Passing arguments into clean return-value functions separates calculation from display.',
        },
        visual_diagram: {
          kind: 'memory',
          title: 'Pointer & Reference Diagram (PDF Lecture 22)',
          caption: 'p stores memory address of x; *p dereferences to 32',
          cells: [
            { address: '0x1000', label: 'int x', value: '32', highlight: true },
            { address: '0x2000', label: 'int *a', value: 'points -> 0x1000' },
          ],
        },
        code_walkthrough: [
          { line: 'void swap(int *a, int *b)', explanation: 'Receives pointers (memory addresses) of two integers.' },
          { line: 'int temp = *a; *a = *b; *b = temp;', explanation: 'Reads/writes directly at the pointed addresses.' },
          { line: 'swap(&x, &y);', explanation: 'Address operator `&` sends locations of `x` and `y`.' },
        ],
        variable_boxes: [
          { name: 'x', type: 'int', before: '12', after: '32', explanation: 'Updated through *a' },
          { name: 'y', type: 'int', before: '32', after: '12', explanation: 'Updated through *b' },
        ],
        expected_output: 'After swap: x=32 y=12',
        suggested_modifications: [
          'Observe why removing `*` and `&` (call by value) leaves `x=12 y=32` unchanged.',
          'Add a `static int calls = 0;` counter inside a helper function and call it 3 times.',
        ],
        common_mistakes: [
          { wrong: 'Recursive function without base case `if (n <= 1)`', why: 'Causes infinite recursion and stack overflow.', fix: 'Always guard recursion with a stopping base condition.' },
        ],
        quick_quiz: [
          {
            id: 'cq-7-1',
            prompt: 'Which operator retrieves the memory address of a variable `x` in C?',
            options: ['*', '&', '%', '->'],
            correctIndex: 1,
            explanation: 'PDF Lecture 20 defines `&` as the address operator and `*` as the dereference operator.',
          },
          {
            id: 'cq-7-2',
            prompt: 'Which parameter passing mechanism allows a C function to modify the caller’s original variable?',
            options: ['Call by value only', 'Call by reference (passing pointer `&var`)', 'Void return without pointers', 'Preprocessor macro only'],
            correctIndex: 1,
            explanation: 'PDF Lecture 16: call by reference passes the variable address `&x` into a pointer parameter so swaps/updates persist.',
          },
        ],
        challenge_problem: {
          title: 'Increment via Pointer',
          prompt: 'Write `void addTen(int *p) { *p += 10; }` and call it on `int n = 40;` to print `50`.',
          starter_code: '#include <stdio.h>\n\nvoid addTen(int *p) {\n    *p += 10;\n}\n\nint main(void) {\n    int n = 40;\n    addTen(&n);\n    printf("%d\\n", n);\n    return 0;\n}\n',
          expected_hint: 'Pass `&n` to `addTen` and update `*p`.',
        },
        summary_points: [
          'Every function has a prototype, definition, and call.',
          'Use pointers `&` and `*` when a function must modify caller variables.',
          'Recursive functions require a terminating base condition.',
        ],
      },
    },
    {
      slug: 'structures-unions-dynamic-memory-files',
      module_slug: 'c-module-3',
      sort_order: 8,
      title: '8. Structures, Unions, Dynamic Memory (`malloc`) & Files',
      concept_summary:
        'Model heterogenous student records with `struct`, understand memory-sharing `union`, `malloc`/`free`, and `FILE *` concepts.',
      content_markdown:
        '### From PDF Module III (Lectures 24–31)\n- **Structures (`struct`)**: Group different types (e.g., `roll`, `name`, `marks`) together. Access members with `.` (dot) or `->` via a pointer.\n- **Unions (`union`)**: Look like `struct` syntax, except all members share one overlapping memory location sized to the largest member.\n- **Dynamic Memory & Files**: `malloc(n * sizeof(int))` allocates heap memory at runtime; always check `!= NULL` and release with `free(ptr)`. `FILE *fp = fopen("data.txt", "w");` persists records safely with `fclose(fp)`.',
      example_code:
        '#include <stdio.h>\n#include <stdlib.h>\n\nstruct Student {\n    int roll;\n    float gpa;\n};\n\nint main(void) {\n    struct Student s1 = {101, 9.1f};\n    printf("Roll=%d GPA=%.1f\\n", s1.roll, s1.gpa);\n    return 0;\n}',
      example_explanation:
        'Defines a `struct Student` blueprint, initializes `s1`, and reads its members via dot operator `.`.',
      difficulty: 'intermediate',
      estimated_minutes: 20,
      xp_reward: 80,
      exercise: {
        id: 'c-ex-8',
        title: 'Create & Print a Student Struct',
        prompt_markdown:
          'Using `struct Student { int roll; int marks; };`, create `s` with `roll = 201` and `marks = 95`, and print `Student 201 Marks 95`.',
        language: 'c',
        starter_code:
          '#include <stdio.h>\n\nstruct Student {\n    int roll;\n    int marks;\n};\n\nint main(void) {\n    // Initialize struct Student s and print Student 201 Marks 95\n    return 0;\n}\n',
        solution_code:
          '#include <stdio.h>\n\nstruct Student {\n    int roll;\n    int marks;\n};\n\nint main(void) {\n    struct Student s = {201, 95};\n    printf("Student %d Marks %d\\n", s.roll, s.marks);\n    return 0;\n}\n',
        solution_explanation:
          'Aggregate initializer `{201, 95}` populates `roll` and `marks` in order.',
        hints: ['Declare `struct Student s = {201, 95};` and print `s.roll`, `s.marks`.'],
        xp_reward: 65,
        test_cases: [
          {
            id: 'c8-t1',
            label: 'Prints Student 201 Marks 95',
            test_type: 'stdout_exact',
            input_data: '',
            expected_output: 'Student 201 Marks 95',
          },
        ],
      },
      pedagogy: {
        source_reference: 'C Programming PDF — Module III, Lectures 24–31 (pp. 98–127).',
        what_you_will_learn: [
          'Declaring and accessing struct members vs union memory sharing',
          'Allocating arrays at runtime with malloc() / calloc() and calling free()',
          'Opening, reading/writing, and closing files with fopen() and fclose()',
        ],
        simple_explanation:
          'An array holds many values of the *same* type (e.g., 5 test scores). A `struct` bundles *different* types describing one entity (e.g., Roll Number `int` + Name `char[]` + GPA `float`). A `union` reuses the same box for one field at a time to save RAM.',
        real_life_example: {
          scenario: 'ASIST Student Directory Record',
          story:
            'Each student record needs both text (`name`) and numbers (`roll`, `marks`). Putting them inside `struct Student` lets an array `struct Student list[200];` manage the whole class cleanly.',
          code_connection: 'Accessing `s.roll` and `s.marks` reads the record fields cleanly.',
        },
        visual_diagram: {
          kind: 'oop',
          title: 'struct Student vs union Memory Layout (PDF Lecture 26)',
          className: 'struct Student (Separate Memory)',
          attributes: ['int roll (4 bytes)', 'int marks (4 bytes)'],
          methods: ['Access all fields simultaneously with `.` operator'],
          children: [
            {
              label: 'union Data (Shared Memory)',
              kind: 'object',
              details: ['Members share same starting address', 'Size = largest member'],
            },
          ],
        },
        code_walkthrough: [
          { line: 'struct Student { int roll; float gpa; };', explanation: 'Defines composite type ending with `;`.' },
          { line: 'struct Student s1 = {101, 9.1f};', explanation: 'Creates variable s1 and sets both fields.' },
          { line: 's1.roll, s1.gpa', explanation: 'Dot operator accesses individual fields.' },
        ],
        expected_output: 'Roll=101 GPA=9.1',
        suggested_modifications: [
          'Create an array `struct Student cls[2]` and print both records in a loop.',
          'Allocate `int *arr = malloc(3 * sizeof(int));` and remember `free(arr);`.',
        ],
        common_mistakes: [
          { wrong: 'struct Student { int age = 20; };', why: 'Cannot initialize struct members inside the type definition itself (PDF p.100).', fix: 'Initialize when declaring a struct variable: `struct Student s = {20};`.' },
        ],
        quick_quiz: [
          {
            id: 'cq-8-1',
            prompt: 'What is the primary difference between `struct` and `union` in C?',
            options: [
              'union cannot hold integers',
              'struct shares memory while union allocates separately',
              'union members share the same memory location while struct allocates separate memory for each member',
              'struct uses -> only',
            ],
            correctIndex: 2,
            explanation: 'PDF Lecture 26: each struct member occupies its own memory, whereas union members share memory.',
          },
          {
            id: 'cq-8-2',
            prompt: 'Which standard C function releases heap memory previously allocated by `malloc()` or `calloc()`?',
            options: ['delete()', 'free()', 'release()', 'fclose()'],
            correctIndex: 1,
            explanation: 'PDF Lecture 28: always call `free(ptr)` to return dynamically allocated heap blocks cleanly.',
          },
        ],
        challenge_problem: {
          title: 'Dynamic Marks Average Using malloc()',
          prompt: 'Allocate 3 ints with `malloc`, assign `{70, 80, 90}`, compute average (`80`), and `free()`.',
          starter_code: '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *p = (int *)malloc(3 * sizeof(int));\n    if (p == NULL) return 1;\n    p[0] = 70; p[1] = 80; p[2] = 90;\n    printf("Avg=%d\\n", (p[0] + p[1] + p[2]) / 3);\n    free(p);\n    return 0;\n}\n',
          expected_hint: 'Always check `p == NULL` and call `free(p)` before returning.',
        },
        summary_points: [
          '`struct` groups heterogenous data types; `union` shares memory among members.',
          '`malloc`/`calloc`/`realloc` allocate heap memory dynamically; `free()` prevents leaks.',
          '`fopen()`, `fgets()`/`fputs()`, and `fclose()` handle persistent files.',
        ],
      },
    },
  ],
};
