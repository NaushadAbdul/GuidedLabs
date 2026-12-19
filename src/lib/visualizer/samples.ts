import type { VisualizerLanguage, VisualizerProgram } from './types';

export const VISUALIZER_PROGRAMS: VisualizerProgram[] = [
  // ===================== PYTHON SAMPLES =====================
  {
    id: 'py-for-loop',
    language: 'python',
    category: 'Loops',
    title: 'For Loop: Sum of Numbers',
    description: 'Exact trace of iterating through a list and accumulating a running total.',
    expectedOutput: 'Total: 60',
    matchingLessonSlugs: ['conditionals-and-loops', 'python-conditionals-loops'],
    code: `numbers = [10, 20, 30]
total = 0

for number in numbers:
    total = total + number

print("Total:", total)`,
    steps: [
      {
        stepNumber: 1,
        label: 'Initialize list',
        line: 1,
        explanation: 'Creates a Python list named `numbers` holding three integers: 10, 20, and 30.',
        variables: [{ name: 'numbers', type: 'list', value: '[10, 20, 30]', changed: true }],
        highlightArray: { name: 'numbers', items: [10, 20, 30] },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 2,
        label: 'Initialize total',
        line: 2,
        explanation: 'Sets `total` to `0` before the loop starts so we have a clean starting value to add onto.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '0', changed: true },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30] },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 3,
        label: 'Iteration 1 — Select element',
        line: 4,
        explanation: 'The `for` loop starts Iteration 1 and assigns the first element `10` from `numbers` to `number`.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '0' },
          { name: 'number', type: 'int', value: '10', changed: true },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30], activeIndex: 0 },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 4,
        label: 'Iteration 1 — Update total',
        line: 5,
        explanation: 'Adds `number` (10) to previous `total` (0). New `total` becomes `10`.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '10', previousValue: '0', changed: true },
          { name: 'number', type: 'int', value: '10' },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30], activeIndex: 0 },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 5,
        label: 'Iteration 2 — Select element',
        line: 4,
        explanation: 'The loop advances to index 1 and assigns `20` to `number`.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '10' },
          { name: 'number', type: 'int', value: '20', previousValue: '10', changed: true },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30], activeIndex: 1 },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 6,
        label: 'Iteration 2 — Update total',
        line: 5,
        explanation: 'Adds `number` (20) to previous `total` (10). New `total` becomes `30`.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '30', previousValue: '10', changed: true },
          { name: 'number', type: 'int', value: '20' },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30], activeIndex: 1 },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 7,
        label: 'Iteration 3 — Select element',
        line: 4,
        explanation: 'The loop advances to index 2 (the final element) and assigns `30` to `number`.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '30' },
          { name: 'number', type: 'int', value: '30', previousValue: '20', changed: true },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30], activeIndex: 2 },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 8,
        label: 'Iteration 3 — Update total',
        line: 5,
        explanation: 'Adds `number` (30) to previous `total` (30). New `total` becomes `60`. No more elements remain, so the loop stops.',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '60', previousValue: '30', changed: true },
          { name: 'number', type: 'int', value: '30' },
        ],
        highlightArray: { name: 'numbers', items: [10, 20, 30], activeIndex: 2 },
        output: '',
        status: 'running',
      },
      {
        stepNumber: 9,
        label: 'Print final output',
        line: 7,
        explanation: 'After all 3 iterations finish, Python prints `"Total:"` followed by `total` (`60`).',
        variables: [
          { name: 'numbers', type: 'list', value: '[10, 20, 30]' },
          { name: 'total', type: 'int', value: '60' },
          { name: 'number', type: 'int', value: '30' },
        ],
        output: 'Total: 60',
        status: 'completed',
      },
    ],
  },
  {
    id: 'py-variables-types',
    language: 'python',
    category: 'Basics',
    title: 'Variables & Data Types',
    description: 'Observe how Python dynamically binds integers, floats, strings, and booleans.',
    expectedOutput: 'Ananya | 20 | 8.9 | True',
    matchingLessonSlugs: ['python-variables-types', 'variables-datatypes-operators'],
    code: `name = "Ananya"
age = 20
cgpa = 8.9
is_enrolled = True

print(name, "|", age, "|", cgpa, "|", is_enrolled)`,
    steps: [
      {
        stepNumber: 1,
        label: 'Bind string',
        line: 1,
        explanation: 'Stores text `"Ananya"` in variable `name` with type `str`.',
        variables: [{ name: 'name', type: 'str', value: '"Ananya"', changed: true }],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 2,
        label: 'Bind integer',
        line: 2,
        explanation: 'Stores whole number `20` in variable `age` with type `int`.',
        variables: [
          { name: 'name', type: 'str', value: '"Ananya"' },
          { name: 'age', type: 'int', value: '20', changed: true },
        ],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 3,
        label: 'Bind float',
        line: 3,
        explanation: 'Stores decimal `8.9` in `cgpa` with type `float`.',
        variables: [
          { name: 'name', type: 'str', value: '"Ananya"' },
          { name: 'age', type: 'int', value: '20' },
          { name: 'cgpa', type: 'float', value: '8.9', changed: true },
        ],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 4,
        label: 'Bind boolean',
        line: 4,
        explanation: 'Stores logical flag `True` in `is_enrolled` with type `bool`.',
        variables: [
          { name: 'name', type: 'str', value: '"Ananya"' },
          { name: 'age', type: 'int', value: '20' },
          { name: 'cgpa', type: 'float', value: '8.9' },
          { name: 'is_enrolled', type: 'bool', value: 'True', changed: true },
        ],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 5,
        label: 'Print formatted record',
        line: 6,
        explanation: 'Prints all four variables separated by `|`.',
        variables: [
          { name: 'name', type: 'str', value: '"Ananya"' },
          { name: 'age', type: 'int', value: '20' },
          { name: 'cgpa', type: 'float', value: '8.9' },
          { name: 'is_enrolled', type: 'bool', value: 'True' },
        ],
        output: 'Ananya | 20 | 8.9 | True',
        status: 'completed',
      },
    ],
  },
  {
    id: 'py-operators',
    language: 'python',
    category: 'Basics',
    title: 'Arithmetic & Comparison Operators',
    description: 'Compute percentage and check eligibility with relational comparison.',
    expectedOutput: 'Average: 84.0 | Passed: True',
    code: `marks_sum = 252
subjects = 3
average = marks_sum / subjects
passed = average >= 40
print("Average:", average, "| Passed:", passed)`,
    steps: [
      { stepNumber: 1, label: 'Store sum', line: 1, explanation: 'Sets `marks_sum` to `252`.', variables: [{ name: 'marks_sum', type: 'int', value: '252', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Store count', line: 2, explanation: 'Sets `subjects` to `3`.', variables: [{ name: 'marks_sum', type: 'int', value: '252' }, { name: 'subjects', type: 'int', value: '3', changed: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Float division', line: 3, explanation: '`/` always performs floating-point division in Python: `252 / 3 = 84.0`.', variables: [{ name: 'marks_sum', type: 'int', value: '252' }, { name: 'subjects', type: 'int', value: '3' }, { name: 'average', type: 'float', value: '84.0', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Evaluate comparison', line: 4, explanation: 'Checks whether `84.0 >= 40` -> evaluates to boolean `True`.', variables: [{ name: 'marks_sum', type: 'int', value: '252' }, { name: 'subjects', type: 'int', value: '3' }, { name: 'average', type: 'float', value: '84.0' }, { name: 'passed', type: 'bool', value: 'True', changed: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Print output', line: 5, explanation: 'Outputs computed average and pass status.', variables: [{ name: 'marks_sum', type: 'int', value: '252' }, { name: 'subjects', type: 'int', value: '3' }, { name: 'average', type: 'float', value: '84.0' }, { name: 'passed', type: 'bool', value: 'True' }], output: 'Average: 84.0 | Passed: True', status: 'completed' },
    ],
  },
  {
    id: 'py-if-else',
    language: 'python',
    category: 'Conditionals',
    title: 'If-Elif-Else Grade Branching',
    description: 'Watch how Python picks only the first matching condition in a ladder.',
    expectedOutput: 'Grade: A',
    code: `score = 82

if score >= 90:
    grade = "A+"
elif score >= 75:
    grade = "A"
else:
    grade = "B"

print("Grade:", grade)`,
    steps: [
      { stepNumber: 1, label: 'Set score', line: 1, explanation: 'Stores student score `82` in variable `score`.', variables: [{ name: 'score', type: 'int', value: '82', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Check if >= 90', line: 3, explanation: '`82 >= 90` is `False`, so Python skips line 4 and checks `elif`.', variables: [{ name: 'score', type: 'int', value: '82' }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Check elif >= 75', line: 5, explanation: '`82 >= 75` is `True`! Enters this branch.', variables: [{ name: 'score', type: 'int', value: '82' }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Assign grade', line: 6, explanation: 'Assigns `"A"` to `grade` and skips the remaining `else` branch.', variables: [{ name: 'score', type: 'int', value: '82' }, { name: 'grade', type: 'str', value: '"A"', changed: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Display result', line: 10, explanation: 'Prints the selected grade `"Grade: A"`.', variables: [{ name: 'score', type: 'int', value: '82' }, { name: 'grade', type: 'str', value: '"A"' }], output: 'Grade: A', status: 'completed' },
    ],
  },
  {
    id: 'py-while-loop',
    language: 'python',
    category: 'Loops',
    title: 'While Loop Countdown',
    description: 'See how the loop condition is re-tested before every iteration.',
    expectedOutput: '3\n2\n1\nGo!',
    code: `count = 3

while count > 0:
    print(count)
    count = count - 1

print("Go!")`,
    steps: [
      { stepNumber: 1, label: 'Initialize count', line: 1, explanation: 'Sets `count = 3`.', variables: [{ name: 'count', type: 'int', value: '3', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Check 3 > 0', line: 3, explanation: '`3 > 0` is True -> enter loop body.', variables: [{ name: 'count', type: 'int', value: '3' }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Print & decrement', line: 4, explanation: 'Prints `3`.', variables: [{ name: 'count', type: 'int', value: '3' }], output: '3', status: 'running' },
      { stepNumber: 4, label: 'Update count -> 2', line: 5, explanation: 'Subtracts 1: `count` becomes `2`.', variables: [{ name: 'count', type: 'int', value: '2', previousValue: '3', changed: true }], output: '3', status: 'running' },
      { stepNumber: 5, label: 'Print 2 & update -> 1', line: 4, explanation: '`2 > 0` is True -> prints `2`, then `count` becomes `1`.', variables: [{ name: 'count', type: 'int', value: '1', previousValue: '2', changed: true }], output: '3\n2', status: 'running' },
      { stepNumber: 6, label: 'Print 1 & update -> 0', line: 4, explanation: '`1 > 0` is True -> prints `1`, then `count` becomes `0`.', variables: [{ name: 'count', type: 'int', value: '0', previousValue: '1', changed: true }], output: '3\n2\n1', status: 'running' },
      { stepNumber: 7, label: 'Condition 0 > 0 False', line: 3, explanation: 'Loop stops immediately because `0 > 0` is False.', variables: [{ name: 'count', type: 'int', value: '0' }], output: '3\n2\n1', status: 'running' },
      { stepNumber: 8, label: 'Exit & print Go!', line: 7, explanation: 'Executes statement after the loop.', variables: [{ name: 'count', type: 'int', value: '0' }], output: '3\n2\n1\nGo!', status: 'completed' },
    ],
  },
  {
    id: 'py-collections',
    language: 'python',
    category: 'Collections',
    title: 'Lists, Tuples, Sets & Dictionaries',
    description: 'Compare mutable lists, fixed tuples, unique sets, and key-value dicts.',
    expectedOutput: 'List: [80, 90] | Unique: 2 | CSE: 90',
    matchingLessonSlugs: ['lists-tuples-dicts-sets'],
    code: `marks = [80]
marks.append(90)
coords = (16, 80)
unique_tags = {"ai", "code", "ai"}
scores = {"CSE": 90}
print("List:", marks, "| Unique:", len(unique_tags), "| CSE:", scores["CSE"])`,
    steps: [
      { stepNumber: 1, label: 'Create list', line: 1, explanation: 'Creates mutable list `marks = [80]`.', variables: [{ name: 'marks', type: 'list', value: '[80]', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Append to list', line: 2, explanation: 'Mutates `marks` in place to `[80, 90]`.', variables: [{ name: 'marks', type: 'list', value: '[80, 90]', previousValue: '[80]', changed: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Create tuple', line: 3, explanation: 'Creates immutable tuple `coords = (16, 80)`.', variables: [{ name: 'marks', type: 'list', value: '[80, 90]' }, { name: 'coords', type: 'tuple', value: '(16, 80)', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Deduplicate in set', line: 4, explanation: 'Sets discard duplicates automatically -> `{"ai", "code"}` (length 2).', variables: [{ name: 'marks', type: 'list', value: '[80, 90]' }, { name: 'coords', type: 'tuple', value: '(16, 80)' }, { name: 'unique_tags', type: 'set', value: '{"ai", "code"}', changed: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Create dictionary', line: 5, explanation: 'Maps key `"CSE"` to value `90`.', variables: [{ name: 'marks', type: 'list', value: '[80, 90]' }, { name: 'coords', type: 'tuple', value: '(16, 80)' }, { name: 'unique_tags', type: 'set', value: '{"ai", "code"}' }, { name: 'scores', type: 'dict', value: '{"CSE": 90}', changed: true }], output: '', status: 'running' },
      { stepNumber: 6, label: 'Print summary', line: 6, explanation: 'Looks up `scores["CSE"]` (`90`) and prints all structures.', variables: [{ name: 'marks', type: 'list', value: '[80, 90]' }, { name: 'unique_tags', type: 'set', value: '{"ai", "code"}' }, { name: 'scores', type: 'dict', value: '{"CSE": 90}' }], output: 'List: [80, 90] | Unique: 2 | CSE: 90', status: 'completed' },
    ],
  },
  {
    id: 'py-strings',
    language: 'python',
    category: 'Strings',
    title: 'Strings & Slicing Operations',
    description: 'Inspect zero-based indexing, slicing `[start:stop]`, and `.upper()`.',
    expectedOutput: 'AMRITA | SLICED: AMR',
    matchingLessonSlugs: ['strings-indexing-slicing'],
    code: `college = "amrita"
upper_name = college.upper()
prefix = upper_name[0:3]
print(upper_name, "| SLICED:", prefix)`,
    steps: [
      { stepNumber: 1, label: 'Create string', line: 1, explanation: 'Strings are immutable sequences indexed `0..5`.', variables: [{ name: 'college', type: 'str', value: '"amrita"', changed: true }], highlightArray: { name: 'college', items: ['a', 'm', 'r', 'i', 't', 'a'] }, output: '', status: 'running' },
      { stepNumber: 2, label: 'Uppercase copy', line: 2, explanation: '`.upper()` returns a new uppercase string `"AMRITA"` without modifying `college`.', variables: [{ name: 'college', type: 'str', value: '"amrita"' }, { name: 'upper_name', type: 'str', value: '"AMRITA"', changed: true }], highlightArray: { name: 'upper_name', items: ['A', 'M', 'R', 'I', 'T', 'A'] }, output: '', status: 'running' },
      { stepNumber: 3, label: 'Slice [0:3]', line: 3, explanation: 'Extracts indices 0, 1, 2 (stop index 3 is excluded) -> `"AMR"`.', variables: [{ name: 'college', type: 'str', value: '"amrita"' }, { name: 'upper_name', type: 'str', value: '"AMRITA"' }, { name: 'prefix', type: 'str', value: '"AMR"', changed: true }], highlightArray: { name: 'prefix', items: ['A', 'M', 'R'], activeIndex: 0 }, output: '', status: 'running' },
      { stepNumber: 4, label: 'Print result', line: 4, explanation: 'Prints uppercase string and sliced prefix.', variables: [{ name: 'upper_name', type: 'str', value: '"AMRITA"' }, { name: 'prefix', type: 'str', value: '"AMR"' }], output: 'AMRITA | SLICED: AMR', status: 'completed' },
    ],
  },
  {
    id: 'py-functions',
    language: 'python',
    category: 'Functions',
    title: 'Functions, Arguments & Return Values',
    description: 'Trace how arguments enter a function call stack frame and return a result.',
    expectedOutput: 'Result: 180',
    matchingLessonSlugs: ['functions-and-recursion'],
    code: `def apply_bonus(score, bonus):
    updated = score + bonus
    return updated

final = apply_bonus(150, 30)
print("Result:", final)`,
    steps: [
      { stepNumber: 1, label: 'Define function', line: 1, explanation: 'Defines `apply_bonus(score, bonus)` in memory (body does not run yet).', variables: [{ name: 'apply_bonus', type: 'function', value: '<fn>', changed: true }], callStack: [{ fnName: '<module>', args: '', locals: [], active: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Call apply_bonus(150, 30)', line: 5, explanation: 'Pushes a new stack frame binding `score = 150` and `bonus = 30`.', variables: [{ name: 'score', type: 'int', value: '150', changed: true }, { name: 'bonus', type: 'int', value: '30', changed: true }], callStack: [{ fnName: '<module>', args: '', locals: [] }, { fnName: 'apply_bonus', args: '150, 30', locals: [{ name: 'score', value: '150' }, { name: 'bonus', value: '30' }], active: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Compute updated', line: 2, explanation: 'Adds `150 + 30 = 180` inside local variable `updated`.', variables: [{ name: 'score', type: 'int', value: '150' }, { name: 'bonus', type: 'int', value: '30' }, { name: 'updated', type: 'int', value: '180', changed: true }], callStack: [{ fnName: '<module>', args: '', locals: [] }, { fnName: 'apply_bonus', args: '150, 30', locals: [{ name: 'score', value: '150' }, { name: 'bonus', value: '30' }, { name: 'updated', value: '180' }], active: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Return 180', line: 3, explanation: 'Pops `apply_bonus` frame and assigns return value `180` to `final`.', variables: [{ name: 'final', type: 'int', value: '180', changed: true }], callStack: [{ fnName: '<module>', args: '', locals: [{ name: 'final', value: '180' }], active: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Print output', line: 6, explanation: 'Prints `"Result: 180"`.', variables: [{ name: 'final', type: 'int', value: '180' }], output: 'Result: 180', status: 'completed' },
    ],
  },
  {
    id: 'py-recursion',
    language: 'python',
    category: 'Recursion',
    title: 'Recursion & Call Stack (factorial)',
    description: 'Watch stack frames grow down to the base case and unwind returning values.',
    expectedOutput: 'Factorial: 6',
    code: `def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

ans = fact(3)
print("Factorial:", ans)`,
    steps: [
      { stepNumber: 1, label: 'Call fact(3)', line: 6, explanation: 'Pushes `fact(3)` onto the call stack.', variables: [{ name: 'n', type: 'int', value: '3', changed: true }], callStack: [{ fnName: 'fact', args: 'n=3', locals: [{ name: 'n', value: '3' }], active: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Recurse fact(2)', line: 4, explanation: '`3 <= 1` is False -> pauses `fact(3)` waiting for `fact(2)`.', variables: [{ name: 'n', type: 'int', value: '2', previousValue: '3', changed: true }], callStack: [{ fnName: 'fact', args: 'n=3', locals: [{ name: 'n', value: '3' }] }, { fnName: 'fact', args: 'n=2', locals: [{ name: 'n', value: '2' }], active: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Recurse fact(1) — Base Case', line: 3, explanation: '`1 <= 1` is True -> returns `1` immediately.', variables: [{ name: 'n', type: 'int', value: '1', previousValue: '2', changed: true }], callStack: [{ fnName: 'fact', args: 'n=3', locals: [{ name: 'n', value: '3' }] }, { fnName: 'fact', args: 'n=2', locals: [{ name: 'n', value: '2' }] }, { fnName: 'fact', args: 'n=1', locals: [{ name: 'n', value: '1' }], returnValue: '1', active: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Unwind fact(2)', line: 4, explanation: '`fact(2)` computes `2 * 1 = 2` and returns `2`.', variables: [{ name: 'return', type: 'int', value: '2', changed: true }], callStack: [{ fnName: 'fact', args: 'n=3', locals: [{ name: 'n', value: '3' }] }, { fnName: 'fact', args: 'n=2', locals: [{ name: 'n', value: '2' }], returnValue: '2', active: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Unwind fact(3)', line: 4, explanation: '`fact(3)` computes `3 * 2 = 6` and assigns `ans = 6`.', variables: [{ name: 'ans', type: 'int', value: '6', changed: true }], callStack: [{ fnName: '<module>', args: '', locals: [{ name: 'ans', value: '6' }], active: true }], output: '', status: 'running' },
      { stepNumber: 6, label: 'Print output', line: 7, explanation: 'Prints `"Factorial: 6"`.', variables: [{ name: 'ans', type: 'int', value: '6' }], output: 'Factorial: 6', status: 'completed' },
    ],
  },
  {
    id: 'py-oop-class',
    language: 'python',
    category: 'OOP',
    title: 'Classes, Objects & __init__',
    description: 'Create a `Student` instance and trace how `self` binds attributes.',
    expectedOutput: 'Rohan: 88',
    matchingLessonSlugs: ['oop-classes-objects-init'],
    code: `class Student:
    def __init__(self, name, marks):
        self.name = name
        self.marks = marks

s1 = Student("Rohan", 88)
print(f"{s1.name}: {s1.marks}")`,
    steps: [
      { stepNumber: 1, label: 'Define class blueprint', line: 1, explanation: 'Registers `Student` class blueprint with `__init__` constructor.', variables: [{ name: 'Student', type: 'class', value: '<class Student>', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Allocate object & call __init__', line: 6, explanation: 'Creates a new empty object and invokes `__init__(self=s1, name="Rohan", marks=88)`.', variables: [{ name: 'name', type: 'str', value: '"Rohan"', changed: true }, { name: 'marks', type: 'int', value: '88', changed: true }], callStack: [{ fnName: 'Student.__init__', args: 's1, "Rohan", 88', locals: [{ name: 'name', value: '"Rohan"' }, { name: 'marks', value: '88' }], active: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Bind self.name', line: 3, explanation: 'Stores `"Rohan"` on instance attribute `s1.name`.', variables: [{ name: 's1.name', type: 'str', value: '"Rohan"', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Bind self.marks', line: 4, explanation: 'Stores `88` on instance attribute `s1.marks`.', variables: [{ name: 's1.name', type: 'str', value: '"Rohan"' }, { name: 's1.marks', type: 'int', value: '88', changed: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Print instance fields', line: 7, explanation: 'Reads `s1.name` and `s1.marks` -> prints `"Rohan: 88"`.', variables: [{ name: 's1', type: 'Student', value: '{ name: "Rohan", marks: 88 }' }], output: 'Rohan: 88', status: 'completed' },
    ],
  },
  {
    id: 'py-inheritance',
    language: 'python',
    category: 'OOP',
    title: 'Inheritance & Method Overriding',
    description: 'See how a subclass overrides a parent method cleanly.',
    expectedOutput: 'Manager Pay: 60000',
    matchingLessonSlugs: ['oop-inheritance-encapsulation-polymorphism'],
    code: `class Employee:
    def pay(self):
        return 50000

class Manager(Employee):
    def pay(self):
        return super().pay() + 10000

m = Manager()
print("Manager Pay:", m.pay())`,
    steps: [
      { stepNumber: 1, label: 'Define parent class', line: 1, explanation: 'Defines base `Employee` with `pay()` returning `50000`.', variables: [{ name: 'Employee', type: 'class', value: 'base', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Define child class', line: 5, explanation: '`Manager` inherits from `Employee` and overrides `pay()`.', variables: [{ name: 'Employee', type: 'class', value: 'base' }, { name: 'Manager', type: 'class', value: 'extends Employee', changed: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Instantiate Manager', line: 9, explanation: 'Creates instance `m` of subclass `Manager`.', variables: [{ name: 'm', type: 'Manager', value: 'instance', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Call super().pay()', line: 7, explanation: 'Calls base `Employee.pay()` (`50000`) and adds `10000` -> `60000`.', variables: [{ name: 'super().pay()', type: 'int', value: '50000', changed: true }, { name: 'result', type: 'int', value: '60000', changed: true }], callStack: [{ fnName: 'Manager.pay', args: 'self=m', locals: [] }, { fnName: 'Employee.pay', args: 'self=m', locals: [], returnValue: '50000', active: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Print output', line: 10, explanation: 'Displays overridden pay result `"Manager Pay: 60000"`.', variables: [{ name: 'result', type: 'int', value: '60000' }], output: 'Manager Pay: 60000', status: 'completed' },
    ],
  },

  // ===================== C SAMPLES =====================
  {
    id: 'c-variables',
    language: 'c',
    category: 'Basics',
    title: 'Variables & Data Types in C',
    description: 'Explicitly typed `int`, `float`, and `char` variables printed with format specifiers.',
    expectedOutput: 'Roll: 101 | GPA: 8.5 | Grade: A',
    matchingLessonSlugs: ['c-intro-structure', 'c-tokens-variables-datatypes'],
    code: `#include <stdio.h>
int main(void) {
    int roll = 101;
    float gpa = 8.5;
    char grade = 'A';
    printf("Roll: %d | GPA: %.1f | Grade: %c\\n", roll, gpa, grade);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Enter main()', line: 2, explanation: 'C program execution always begins at `main()`.', variables: [], callStack: [{ fnName: 'main', args: 'void', locals: [], active: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Declare int roll', line: 3, explanation: 'Allocates integer slot `roll` storing `101`.', variables: [{ name: 'roll', type: 'int', value: '101', changed: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Declare float gpa', line: 4, explanation: 'Allocates floating-point slot `gpa` storing `8.5`.', variables: [{ name: 'roll', type: 'int', value: '101' }, { name: 'gpa', type: 'float', value: '8.5', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Declare char grade', line: 5, explanation: 'Allocates single-byte character slot `grade` storing `\'A\'`.', variables: [{ name: 'roll', type: 'int', value: '101' }, { name: 'gpa', type: 'float', value: '8.5' }, { name: 'grade', type: 'char', value: "'A'", changed: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'printf formatting', line: 6, explanation: 'Substitutes `%d`, `%.1f`, and `%c` with matching variables and prints line.', variables: [{ name: 'roll', type: 'int', value: '101' }, { name: 'gpa', type: 'float', value: '8.5' }, { name: 'grade', type: 'char', value: "'A'" }], output: 'Roll: 101 | GPA: 8.5 | Grade: A', status: 'running' },
      { stepNumber: 6, label: 'return 0', line: 7, explanation: 'Returns exit code `0` signaling normal program completion.', variables: [{ name: 'exit_code', type: 'int', value: '0', changed: true }], output: 'Roll: 101 | GPA: 8.5 | Grade: A', status: 'completed' },
    ],
  },
  {
    id: 'c-operators',
    language: 'c',
    category: 'Basics',
    title: 'Operators & Integer vs Float Division',
    description: 'Understand why `5 / 2` truncates in C while `5 / 2.0` keeps `.5`.',
    expectedOutput: 'Int: 2 | Float: 2.5',
    matchingLessonSlugs: ['c-operators-expressions'],
    code: `#include <stdio.h>
int main(void) {
    int a = 5, b = 2;
    int q = a / b;
    double d = (double)a / b;
    printf("Int: %d | Float: %.1f\\n", q, d);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Initialize a, b', line: 3, explanation: 'Declares two integers `a = 5` and `b = 2`.', variables: [{ name: 'a', type: 'int', value: '5', changed: true }, { name: 'b', type: 'int', value: '2', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Integer division', line: 4, explanation: 'Both operands are `int`, so fractional `.5` is truncated -> `q = 2`.', variables: [{ name: 'a', type: 'int', value: '5' }, { name: 'b', type: 'int', value: '2' }, { name: 'q', type: 'int', value: '2', changed: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Cast & divide', line: 5, explanation: 'Casting `(double)a` promotes division to floating-point -> `d = 2.5`.', variables: [{ name: 'a', type: 'int', value: '5' }, { name: 'b', type: 'int', value: '2' }, { name: 'q', type: 'int', value: '2' }, { name: 'd', type: 'double', value: '2.5', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Print output', line: 6, explanation: 'Prints both results showing the difference clearly.', variables: [{ name: 'q', type: 'int', value: '2' }, { name: 'd', type: 'double', value: '2.5' }], output: 'Int: 2 | Float: 2.5', status: 'completed' },
    ],
  },
  {
    id: 'c-if-else',
    language: 'c',
    category: 'Conditionals',
    title: 'If-Else Attendance Eligibility',
    description: 'Check eligibility condition (`>= 75`) cleanly.',
    expectedOutput: 'Eligible for Exam',
    matchingLessonSlugs: ['c-decisions-ifelse'],
    code: `#include <stdio.h>
int main(void) {
    int attendance = 82;
    if (attendance >= 75) {
        printf("Eligible for Exam\\n");
    } else {
        printf("Shortage of Attendance\\n");
    }
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Store attendance', line: 3, explanation: 'Sets `attendance = 82`.', variables: [{ name: 'attendance', type: 'int', value: '82', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Evaluate condition', line: 4, explanation: 'Checks `82 >= 75` -> evaluates to non-zero (true).', variables: [{ name: 'attendance', type: 'int', value: '82' }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Execute if branch', line: 5, explanation: 'Prints `"Eligible for Exam"` and skips the `else` block.', variables: [{ name: 'attendance', type: 'int', value: '82' }], output: 'Eligible for Exam', status: 'running' },
      { stepNumber: 4, label: 'Finish', line: 9, explanation: 'Returns `0`.', variables: [{ name: 'attendance', type: 'int', value: '82' }], output: 'Eligible for Exam', status: 'completed' },
    ],
  },
  {
    id: 'c-loops',
    language: 'c',
    category: 'Loops',
    title: 'For Loop Sum in C',
    description: 'Trace counter initialization, condition check, body execution, and update.',
    expectedOutput: 'Sum = 6',
    matchingLessonSlugs: ['c-loops-while-for'],
    code: `#include <stdio.h>
int main(void) {
    int sum = 0;
    for (int i = 1; i <= 3; i++) {
        sum += i;
    }
    printf("Sum = %d\\n", sum);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Initialize sum', line: 3, explanation: 'Sets `sum = 0`.', variables: [{ name: 'sum', type: 'int', value: '0', changed: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'i = 1, 1 <= 3 True', line: 5, explanation: 'Adds `1` to `sum` (`0 -> 1`).', variables: [{ name: 'i', type: 'int', value: '1', changed: true }, { name: 'sum', type: 'int', value: '1', previousValue: '0', changed: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'i = 2, 2 <= 3 True', line: 5, explanation: 'Adds `2` to `sum` (`1 -> 3`).', variables: [{ name: 'i', type: 'int', value: '2', previousValue: '1', changed: true }, { name: 'sum', type: 'int', value: '3', previousValue: '1', changed: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'i = 3, 3 <= 3 True', line: 5, explanation: 'Adds `3` to `sum` (`3 -> 6`).', variables: [{ name: 'i', type: 'int', value: '3', previousValue: '2', changed: true }, { name: 'sum', type: 'int', value: '6', previousValue: '3', changed: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'i = 4, 4 <= 3 False', line: 4, explanation: 'Condition fails, so loop exits.', variables: [{ name: 'i', type: 'int', value: '4', previousValue: '3', changed: true }, { name: 'sum', type: 'int', value: '6' }], output: '', status: 'running' },
      { stepNumber: 6, label: 'Print Sum', line: 7, explanation: 'Prints `"Sum = 6"`.', variables: [{ name: 'sum', type: 'int', value: '6' }], output: 'Sum = 6', status: 'completed' },
    ],
  },
  {
    id: 'c-arrays',
    language: 'c',
    category: 'Arrays',
    title: 'Arrays & Element Update',
    description: 'Visualize indexed access and modifying an array element in contiguous memory.',
    expectedOutput: 'arr[1] = 99',
    matchingLessonSlugs: ['c-arrays-strings'],
    code: `#include <stdio.h>
int main(void) {
    int arr[3] = {10, 20, 30};
    arr[1] = 99;
    printf("arr[1] = %d\\n", arr[1]);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Allocate contiguous array', line: 3, explanation: 'Stores `{10, 20, 30}` across indices `0, 1, 2`.', variables: [{ name: 'arr', type: 'int[3]', value: '{10, 20, 30}', changed: true }], highlightArray: { name: 'arr', items: [10, 20, 30] }, output: '', status: 'running' },
      { stepNumber: 2, label: 'Update arr[1] = 99', line: 4, explanation: 'Overwrites index `1` from `20` to `99` directly in O(1) time.', variables: [{ name: 'arr[1]', type: 'int', value: '99', previousValue: '20', changed: true }], highlightArray: { name: 'arr', items: [10, 99, 30], activeIndex: 1 }, output: '', status: 'running' },
      { stepNumber: 3, label: 'Print element', line: 5, explanation: 'Reads `arr[1]` and outputs `"arr[1] = 99"`.', variables: [{ name: 'arr', type: 'int[3]', value: '{10, 99, 30}' }], output: 'arr[1] = 99', status: 'completed' },
    ],
  },
  {
    id: 'c-functions',
    language: 'c',
    category: 'Functions',
    title: 'Functions & Call by Value',
    description: 'See arguments copied into a separate function stack frame.',
    expectedOutput: 'Sum: 15',
    matchingLessonSlugs: ['c-functions-pointers'],
    code: `#include <stdio.h>
int add(int x, int y) {
    return x + y;
}
int main(void) {
    int res = add(7, 8);
    printf("Sum: %d\\n", res);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Call add(7, 8)', line: 6, explanation: 'Copies values `7` and `8` into a new `add` stack frame.', variables: [{ name: 'x', type: 'int', value: '7', changed: true }, { name: 'y', type: 'int', value: '8', changed: true }], callStack: [{ fnName: 'main', args: 'void', locals: [] }, { fnName: 'add', args: '7, 8', locals: [{ name: 'x', value: '7' }, { name: 'y', value: '8' }], active: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'Return x + y', line: 3, explanation: 'Returns `15` back to `main()` and pops the `add` frame.', variables: [{ name: 'res', type: 'int', value: '15', changed: true }], callStack: [{ fnName: 'main', args: 'void', locals: [{ name: 'res', value: '15' }], active: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Print Sum', line: 7, explanation: 'Outputs `"Sum: 15"`.', variables: [{ name: 'res', type: 'int', value: '15' }], output: 'Sum: 15', status: 'completed' },
    ],
  },
  {
    id: 'c-pointers',
    language: 'c',
    category: 'Pointers',
    title: 'Pointers & Conceptual Memory Diagram',
    description: 'See `&x` (address-of) and `*p` (dereference) using conceptual memory addresses.',
    expectedOutput: 'x = 50',
    conceptualMemoryNote: 'Addresses shown (e.g., 0x1000) are conceptual teaching values, not actual OS runtime RAM addresses.',
    code: `#include <stdio.h>
int main(void) {
    int x = 25;
    int *p = &x;
    *p = 50;
    printf("x = %d\\n", x);
    return 0;
}`,
    steps: [
      {
        stepNumber: 1,
        label: 'Allocate x = 25',
        line: 3,
        explanation: 'Creates integer variable `x` holding `25` at conceptual address `0x1000`.',
        variables: [{ name: 'x', type: 'int', value: '25', changed: true }],
        memory: [{ address: '0x1000', label: 'x', value: '25', highlight: true }],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 2,
        label: 'Point p to &x',
        line: 4,
        explanation: '`&x` returns address `0x1000`. Pointer variable `p` stores `0x1000`, linking to `x`.',
        variables: [{ name: 'x', type: 'int', value: '25' }, { name: 'p', type: 'int*', value: '0x1000', changed: true }],
        memory: [
          { address: '0x1000', label: 'x', value: '25' },
          { address: '0x1008', label: 'p', value: '0x1000', pointsTo: '0x1000', highlight: true },
        ],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 3,
        label: 'Dereference *p = 50',
        line: 5,
        explanation: '`*p` follows address `0x1000` and overwrites `x` indirectly from `25` to `50`.',
        variables: [{ name: 'x', type: 'int', value: '50', previousValue: '25', changed: true }, { name: 'p', type: 'int*', value: '0x1000' }],
        memory: [
          { address: '0x1000', label: 'x', value: '50', highlight: true },
          { address: '0x1008', label: 'p', value: '0x1000', pointsTo: '0x1000' },
        ],
        output: '',
        status: 'running',
      },
      {
        stepNumber: 4,
        label: 'Print updated x',
        line: 6,
        explanation: 'Prints `"x = 50"`, proving `*p = 50` modified `x`.',
        variables: [{ name: 'x', type: 'int', value: '50' }, { name: 'p', type: 'int*', value: '0x1000' }],
        memory: [
          { address: '0x1000', label: 'x', value: '50' },
          { address: '0x1008', label: 'p', value: '0x1000', pointsTo: '0x1000' },
        ],
        output: 'x = 50',
        status: 'completed',
      },
    ],
  },
  {
    id: 'c-structs',
    language: 'c',
    category: 'Structures',
    title: 'Structures (struct Student)',
    description: 'Group roll number and marks inside one composite record.',
    expectedOutput: 'Roll 12 -> 84',
    matchingLessonSlugs: ['c-structs-unions-files'],
    code: `#include <stdio.h>
struct Student {
    int roll;
    int marks;
};
int main(void) {
    struct Student s = {12, 84};
    printf("Roll %d -> %d\\n", s.roll, s.marks);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'Define struct layout', line: 2, explanation: 'Defines composite type `struct Student` with separate `roll` and `marks` fields.', variables: [], output: '', status: 'running' },
      { stepNumber: 2, label: 'Initialize s', line: 7, explanation: 'Allocates `s.roll = 12` and `s.marks = 84` side by side.', variables: [{ name: 's.roll', type: 'int', value: '12', changed: true }, { name: 's.marks', type: 'int', value: '84', changed: true }], memory: [{ address: '0x2000', label: 's.roll', value: '12', highlight: true }, { address: '0x2004', label: 's.marks', value: '84', highlight: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'Print struct fields', line: 8, explanation: 'Accesses members via dot `.` operator -> prints `"Roll 12 -> 84"`.', variables: [{ name: 's.roll', type: 'int', value: '12' }, { name: 's.marks', type: 'int', value: '84' }], output: 'Roll 12 -> 84', status: 'completed' },
    ],
  },
  {
    id: 'c-recursion',
    language: 'c',
    category: 'Recursion',
    title: 'Recursion Call Stack in C (sum_n)',
    description: 'Watch recursive frames build and sum back up in C.',
    expectedOutput: 'Sum = 6',
    code: `#include <stdio.h>
int sum_n(int n) {
    if (n <= 1) return n;
    return n + sum_n(n - 1);
}
int main(void) {
    int ans = sum_n(3);
    printf("Sum = %d\\n", ans);
    return 0;
}`,
    steps: [
      { stepNumber: 1, label: 'sum_n(3)', line: 7, explanation: 'Pushes frame `sum_n(3)` onto stack.', variables: [{ name: 'n', type: 'int', value: '3', changed: true }], callStack: [{ fnName: 'main', args: 'void', locals: [] }, { fnName: 'sum_n', args: 'n=3', locals: [{ name: 'n', value: '3' }], active: true }], output: '', status: 'running' },
      { stepNumber: 2, label: 'sum_n(2)', line: 4, explanation: 'Calls `sum_n(2)` recursively.', variables: [{ name: 'n', type: 'int', value: '2', previousValue: '3', changed: true }], callStack: [{ fnName: 'main', args: 'void', locals: [] }, { fnName: 'sum_n', args: 'n=3', locals: [{ name: 'n', value: '3' }] }, { fnName: 'sum_n', args: 'n=2', locals: [{ name: 'n', value: '2' }], active: true }], output: '', status: 'running' },
      { stepNumber: 3, label: 'sum_n(1) — Base Case', line: 3, explanation: 'Base case hit -> returns `1`.', variables: [{ name: 'n', type: 'int', value: '1', previousValue: '2', changed: true }], callStack: [{ fnName: 'sum_n', args: 'n=3', locals: [] }, { fnName: 'sum_n', args: 'n=2', locals: [] }, { fnName: 'sum_n', args: 'n=1', locals: [{ name: 'n', value: '1' }], returnValue: '1', active: true }], output: '', status: 'running' },
      { stepNumber: 4, label: 'Unwind to main()', line: 7, explanation: '`2 + 1 = 3`, then `3 + 3 = 6`. Assigns `ans = 6`.', variables: [{ name: 'ans', type: 'int', value: '6', changed: true }], callStack: [{ fnName: 'main', args: 'void', locals: [{ name: 'ans', value: '6' }], active: true }], output: '', status: 'running' },
      { stepNumber: 5, label: 'Print output', line: 8, explanation: 'Prints `"Sum = 6"`.', variables: [{ name: 'ans', type: 'int', value: '6' }], output: 'Sum = 6', status: 'completed' },
    ],
  },
];

export function getProgramsByLanguage(lang: VisualizerLanguage): VisualizerProgram[] {
  return VISUALIZER_PROGRAMS.filter((p) => p.language === lang);
}

export function getProgramById(id?: string | null): VisualizerProgram | undefined {
  if (!id) return undefined;
  return VISUALIZER_PROGRAMS.find((p) => p.id === id);
}

export function getSampleIdForLesson(language: string, lessonSlug: string): string | null {
  const normLang: VisualizerLanguage = language === 'c' ? 'c' : 'python';
  const match = VISUALIZER_PROGRAMS.find(
    (p) => p.language === normLang && p.matchingLessonSlugs?.includes(lessonSlug)
  );
  if (match) return match.id;
  return normLang === 'c' ? 'c-loops' : 'py-for-loop';
}
