import type { ProjectDefinition } from '@/types/database';

export const BEGINNER_MINI_PROJECTS: ProjectDefinition[] = [
  {
    slug: 'student-marks-grade-calculator',
    title: 'Student Marks & Grade Calculator',
    summary:
      'Collect subject scores, compute total, percentage, pass/fail status, and assign an accurate college grade.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Variables & Types', 'Operators', 'Conditionals (if/elif/else)'],
    prerequisites: ['python-programming'],
    estimated_hours: 2,
    xp_reward: 130,
    language: 'python',
    problem_statement:
      'Amrita Sai 1st-year students need a clear report generator that accepts marks across 3 subjects (0–100 each), validates bounds, computes total and percentage, checks pass criteria (>= 40 in every subject), and outputs Grade A/B/C/Fail.',
    requirements: [
      'Validate that every subject mark lies between 0 and 100 inclusive.',
      'Calculate total marks out of 300 and percentage rounded to 2 decimals.',
      'Mark overall result Fail if any individual subject score is below 40.',
      'Assign Grade A (>= 85%), B (>= 70%), C (>= 50%), or Pass (>= 40%).',
    ],
    step_plan: [
      '1. Store student name and 3 subject marks inside variables or a list.',
      '2. Verify each mark is between 0 and 100 using range comparison.',
      '3. Compute total = sum(marks) and percentage = (total / 300) * 100.',
      '4. Check min(marks) < 40 for subject failure before assigning letter grades.',
      '5. Print formatted result card matching college report layout.',
    ],
    flowchart_steps: [
      'START -> Read student name & 3 subject marks',
      'Check if all marks are between 0 and 100',
      'Calculate total & percentage = (total / 300) * 100',
      'Any subject < 40? -> Yes: Grade = "Fail" | No: Apply A/B/C/Pass ladder',
      'Print formatted Report Card -> END',
    ],
    starter_code: `def generate_grade_report(name, marks):
    for m in marks:
        if m < 0 or m > 100:
            return f"Error: invalid mark {m}"

    total = sum(marks)
    pct = round((total / (len(marks) * 100)) * 100, 2)

    if min(marks) < 40:
        grade = "Fail"
    elif pct >= 85:
        grade = "A"
    elif pct >= 70:
        grade = "B"
    elif pct >= 50:
        grade = "C"
    else:
        grade = "Pass"

    return f"{name} | Total: {total}/300 | {pct}% | Grade: {grade}"

print(generate_grade_report("Ananya", [88, 92, 85]))
print(generate_grade_report("Rohan", [75, 34, 80]))`,
    line_explanations: [
      { line: 'if m < 0 or m > 100:', explanation: 'Guards against impossible scores outside 0..100.' },
      { line: 'pct = round((total / (len(marks) * 100)) * 100, 2)', explanation: 'Converts raw sum into percentage with 2 decimal digits.' },
      { line: 'if min(marks) < 40:', explanation: 'Enforces per-subject minimum passing rule before overall percentage.' },
    ],
    sample_io: {
      input: 'Name: "Ananya", Marks: [88, 92, 85]',
      output: 'Ananya | Total: 265/300 | 88.33% | Grade: A\nRohan | Total: 189/300 | 63.0% | Grade: Fail',
    },
    extension_challenges: [
      'Accept dynamic input() marks from stdin and handle 5 subjects instead of 3.',
      'Implement the same percentage and if/else ladder in C using float and scanf().',
    ],
    testing_instructions:
      'Run the workspace with passing marks, failing single-subject marks (like 34), and out-of-range marks (105).',
    milestones: [
      {
        key: 'mark-validation',
        title: 'Input Range Validation',
        description: 'Reject negative marks or scores above 100 gracefully.',
        acceptance_criterion: 'Out-of-bounds score returns a clear error message.',
      },
      {
        key: 'subject-fail-rule',
        title: 'Per-Subject Pass Check',
        description: 'Fail overall if any individual subject score is below 40.',
        acceptance_criterion: '[75, 34, 80] evaluates to Fail even though average > 60%.',
      },
      {
        key: 'grade-ladder',
        title: 'Grade Classification Output',
        description: 'Print formatted report with Total, Percentage, and Grade.',
        acceptance_criterion: 'Ananya [88, 92, 85] outputs 88.33% and Grade: A.',
      },
    ],
  },
  {
    slug: 'attendance-eligibility-checker',
    title: 'Attendance Eligibility Checker',
    summary:
      'Check whether a student meets the 75% college exam attendance rule and compute exact extra classes needed when short.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Arithmetic & Division', 'Conditionals', 'Edge Cases'],
    prerequisites: ['c-programming'],
    estimated_hours: 2,
    xp_reward: 130,
    language: 'python',
    problem_statement:
      'Build an exam eligibility checker for college advisors: given classes held and classes attended, verify valid counts, compute attendance percentage, determine Eligible (>= 75%) vs Medical Condonation (65%–74.9%) vs Detained (< 65%), and compute how many consecutive future classes are needed to reach 75%.',
    requirements: [
      'Verify held > 0 and 0 <= attended <= held.',
      'Compute attendance percentage rounded to 1 decimal place.',
      'Classify status: Eligible (>= 75%), Condonation Possible (65–74.9%), or Shortage (< 65%).',
      'Calculate how many additional present classes reach 75% when below 75%.',
    ],
    step_plan: [
      '1. Validate attended and held numbers so held is non-zero and attended <= held.',
      '2. Calculate pct = (attended / held) * 100.',
      '3. Branch cleanly using if / elif / else on 75% and 65% thresholds.',
      '4. Loop incrementing needed classes while (attended + k) / (held + k) < 0.75.',
      '5. Output eligibility verdict and recovery class count.',
    ],
    flowchart_steps: [
      'START -> Read classes_attended & classes_held',
      'Validate held > 0 and attended <= held',
      'pct = (attended / held) * 100',
      'pct >= 75? -> Print Eligible | Else -> Check 65% & compute classes needed',
      'Print verdict -> END',
    ],
    starter_code: `def check_attendance(name, attended, held):
    if held <= 0 or attended < 0 or attended > held:
        return "Invalid attendance input"

    pct = round((attended / held) * 100, 1)
    if pct >= 75:
        return f"{name}: {pct}% -> Eligible for Semester Exams"

    extra = 0
    while (attended + extra) / (held + extra) < 0.75:
        extra += 1

    tier = "Medical Condonation Zone" if pct >= 65 else "Detained Shortage"
    return f"{name}: {pct}% ({tier}) -> Attend next {extra} classes to reach 75%"

print(check_attendance("Diya", 64, 80))
print(check_attendance("Kiran", 54, 80))`,
    line_explanations: [
      { line: 'if held <= 0 or attended > held:', explanation: 'Prevents ZeroDivisionError and impossible > 100% attendance.' },
      { line: 'while (attended + extra) / (held + extra) < 0.75:', explanation: 'Counts consecutive classes needed assuming both attended and held grow together.' },
    ],
    sample_io: {
      input: 'Diya (64/80), Kiran (54/80)',
      output:
        'Diya: 80.0% -> Eligible for Semester Exams\nKiran: 67.5% (Medical Condonation Zone) -> Attend next 24 classes to reach 75%',
    },
    extension_challenges: [
      'Translate this logic directly into C (`#include <stdio.h>`) using a `while` loop.',
      'Track a list of 5 subjects and flag which lab courses are below 75%.',
    ],
    testing_instructions:
      'Test exact boundary (75.0%), condonation (67.5%), shortage (< 65%), and invalid inputs.',
    milestones: [
      {
        key: 'valid-bounds',
        title: 'Boundary & Zero Division Protection',
        description: 'Reject held <= 0 or attended > held.',
        acceptance_criterion: 'Invalid inputs return clear validation text instead of crashing.',
      },
      {
        key: 'recovery-loop',
        title: 'Future Classes Recovery Loop',
        description: 'Calculate consecutive future classes needed for 75%.',
        acceptance_criterion: '54/80 accurately calculates 24 consecutive classes.',
      },
    ],
  },
  {
    slug: 'shopping-bill-calculator',
    title: 'Shopping Bill & Waffle Shop Billing Calculator',
    summary:
      'Generate itemized receipts with quantity subtotals, discount tiers, and 5% GST invoice calculation.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Dictionaries', 'Loops', 'Formatted Output'],
    prerequisites: ['python-programming'],
    estimated_hours: 2,
    xp_reward: 140,
    language: 'python',
    problem_statement:
      'Build a billing script for a campus waffle & snacks counter: maintain a dictionary price menu, read ordered quantities, apply a 10% student discount on subtotals >= Rs 500, add 5% GST, and print a clean itemized receipt.',
    requirements: [
      'Store menu items and unit prices in a dictionary.',
      'Skip zero quantities and safely handle unavailable menu items.',
      'Apply 10% discount when subtotal >= Rs 500, then compute 5% GST on discounted amount.',
      'Print itemized lines, Discount, GST, and Final Payable Amount.',
    ],
    step_plan: [
      '1. Define menu dictionary {"Classic Waffle": 120, ...}.',
      '2. Loop through customer order tuples/dict multiplying qty * unit_price.',
      '3. Apply conditional 10% discount if subtotal >= 500.',
      '4. Compute gst = discounted * 0.05 and grand_total = discounted + gst.',
      '5. Print formatted cafe invoice.',
    ],
    flowchart_steps: [
      'START -> Load Menu Dict & Customer Order',
      'For each item -> Lookup price -> line_total = price * qty -> Add to subtotal',
      'subtotal >= 500? -> Yes: discount = 10% | No: discount = 0',
      'gst = (subtotal - discount) * 0.05; total = subtotal - discount + gst',
      'Print Itemized Receipt -> END',
    ],
    starter_code: `MENU = {"Classic Waffle": 120, "Choco Overload": 160, "Cold Coffee": 90}

def print_bill(order):
    subtotal = 0
    print("--- ASIST WAFFLE CAFE RECEIPT ---")
    for item, qty in order.items():
        if qty <= 0 or item not in MENU:
            continue
        cost = MENU[item] * qty
        subtotal += cost
        print(f"{item:16s} x{qty} = Rs {cost}")

    discount = round(subtotal * 0.10, 2) if subtotal >= 500 else 0
    taxable = subtotal - discount
    gst = round(taxable * 0.05, 2)
    grand_total = round(taxable + gst, 2)

    print(f"Subtotal : Rs {subtotal}")
    print(f"Discount : -Rs {discount}")
    print(f"GST (5%) : +Rs {gst}")
    print(f"Payable  : Rs {grand_total}")

print_bill({"Classic Waffle": 2, "Choco Overload": 2, "Cold Coffee": 1})`,
    line_explanations: [
      { line: 'if qty <= 0 or item not in MENU: continue', explanation: 'Skips invalid or zero-quantity items cleanly.' },
      { line: 'discount = round(subtotal * 0.10, 2) if subtotal >= 500 else 0', explanation: 'Grants 10% student discount only when subtotal hits Rs 500+.' },
    ],
    sample_io: {
      input: 'Classic Waffle x2, Choco Overload x2, Cold Coffee x1',
      output: 'Subtotal: Rs 650 | Discount: -Rs 65.0 | GST (5%): +Rs 29.25 | Payable: Rs 614.25',
    },
    extension_challenges: [
      'Support coupon codes like "CAMPUS20" with maximum discount cap.',
      'Save each receipt as a row inside `/tmp/daily_sales.txt`.',
    ],
    testing_instructions:
      'Test both below-discount orders (< 500) and above-discount orders (>= 500) to confirm discount and GST math.',
    milestones: [
      {
        key: 'itemized-loop',
        title: 'Menu Lookup & Subtotal Loop',
        description: 'Multiply ordered quantities against price catalog.',
        acceptance_criterion: 'Itemized lines match price * qty accurately.',
      },
      {
        key: 'discount-gst',
        title: 'Conditional Discount & GST Calculation',
        description: 'Apply 10% off above Rs 500 and add 5% GST afterwards.',
        acceptance_criterion: 'Rs 650 subtotal computes Discount Rs 65.0 and Payable Rs 614.25.',
      },
    ],
  },
  {
    slug: 'simple-banking-application',
    title: 'Simple OOP Banking Application',
    summary:
      'Simulate a student savings account using Python OOP with deposits, overdraft-safe withdrawals, and transaction mini-statements.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['OOP Classes', '__init__ & self', 'Encapsulation (@property)'],
    prerequisites: ['python-programming'],
    estimated_hours: 3,
    xp_reward: 170,
    language: 'python',
    problem_statement:
      'Using Python OOP (Handbook Chapters 10–11), build a `BankAccount` class encapsulating account balance safely, validating positive deposits, blocking withdrawals above balance, and recording a chronological mini-statement list.',
    requirements: [
      'Initialize holder name, account number, initial balance, and empty history list in `__init__`.',
      'Guard `_balance` using `@property` so direct invalid negative overrides are rejected.',
      'Validate deposit(amt) (> 0) and withdraw(amt) (0 < amt <= balance).',
      'Record human-readable transaction logs and print a clean mini-statement.',
    ],
    step_plan: [
      '1. Define `class BankAccount:` with `__init__(self, owner, opening=0)`.',
      '2. Protect `_balance` via `@property def balance(self):`.',
      '3. Implement `deposit(amount)` and `withdraw(amount)` appending to `self.history`.',
      '4. Add `statement()` method displaying recent transactions and closing balance.',
    ],
    flowchart_steps: [
      'START -> Instantiate BankAccount("Asha", 1000)',
      'deposit(amt): amt > 0? -> Add to _balance & log "+amt"',
      'withdraw(amt): 0 < amt <= _balance? -> Subtract & log "-amt" | Else reject',
      'Call statement() -> Print ledger & final balance -> END',
    ],
    starter_code: `class BankAccount:
    def __init__(self, owner, opening=0):
        self.owner = owner
        self._balance = max(0, opening)
        self.history = [f"OPEN: Rs {self._balance}"]

    @property
    def balance(self):
        return self._balance

    def deposit(self, amount):
        if amount <= 0:
            return "Invalid deposit amount"
        self._balance += amount
        self.history.append(f"DEPOSIT: +Rs {amount} -> Bal Rs {self._balance}")
        return self._balance

    def withdraw(self, amount):
        if amount <= 0 or amount > self._balance:
            self.history.append(f"DECLINED WITHDRAW: Rs {amount}")
            return "Insufficient balance"
        self._balance -= amount
        self.history.append(f"WITHDRAW: -Rs {amount} -> Bal Rs {self._balance}")
        return self._balance

    def statement(self):
        print(f"=== Account Statement: {self.owner} ===")
        for entry in self.history:
            print(" •", entry)

acc = BankAccount("Kavya", 1500)
acc.deposit(500)
acc.withdraw(800)
acc.withdraw(5000)
acc.statement()`,
    line_explanations: [
      { line: '@property def balance(self):', explanation: 'Exposes read-only balance safely using encapsulation.' },
      { line: 'if amount <= 0 or amount > self._balance:', explanation: 'Blocks both negative withdrawals and overdrafts.' },
    ],
    sample_io: {
      input: 'Open Rs 1500 -> Deposit 500 -> Withdraw 800 -> Withdraw 5000',
      output: 'OPEN Rs 1500, DEPOSIT +500 (Bal 2000), WITHDRAW -800 (Bal 1200), DECLINED 5000',
    },
    extension_challenges: [
      'Add a `SavingsAccount(BankAccount)` subclass with `add_interest(rate_pct)`.',
      'Implement `transfer(target_account, amount)` between two `BankAccount` objects.',
    ],
    testing_instructions:
      'Execute opening deposit, valid withdrawal, overdraft attempt, and verify statement reflects declining invalid withdrawal.',
    milestones: [
      {
        key: 'oop-account-model',
        title: 'BankAccount Blueprint & @property',
        description: 'Encapsulate balance inside class attributes cleanly.',
        acceptance_criterion: 'Account initializes holder, balance, and ledger history.',
      },
      {
        key: 'safe-transactions',
        title: 'Overdraft-Safe Deposit & Withdraw',
        description: 'Reject overdrawn or negative amounts while updating transaction history.',
        acceptance_criterion: 'Overdraft attempt leaves balance unchanged and logs decline.',
      },
    ],
  },
  {
    slug: 'employee-management-system',
    title: 'Employee Management OOP Example',
    summary:
      'Model employees and specialized managers using Python Inheritance, `super()`, class vs instance defaults, and payroll aggregation.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['Inheritance', 'super()', 'Class vs Instance Attributes'],
    prerequisites: ['python-programming'],
    estimated_hours: 3,
    xp_reward: 180,
    language: 'python',
    problem_statement:
      'Grounded directly in Handbook Chapters 10–11, build an HR directory managing full-time Employees and Team Managers inheriting base details via `super()`, computing gross pay with bonus percentages, and printing a formatted department payroll summary.',
    requirements: [
      'Create base `Employee(emp_id, name, base_salary)` with shared class attribute `organization`.',
      'Create `Manager(Employee)` adding `team_size` and `bonus_pct` via `super().__init__`.',
      'Compute polymorphic `monthly_pay()` across both `Employee` and `Manager` objects.',
      'Summarize total monthly payroll for a mixed department roster.',
    ],
    step_plan: [
      '1. Define base `Employee` class with `monthly_pay()` returning `base_salary`.',
      '2. Subclass `Manager(Employee)` calling `super().__init__(...)` and overriding `monthly_pay()`.',
      '3. Store roster objects inside a list and iterate calling `.monthly_pay()` uniformly.',
      '4. Print each role row and combined payroll total.',
    ],
    flowchart_steps: [
      'START -> Define Employee & Manager(Employee) classes',
      'Instantiate mixed roster list [Employee, Manager, Employee]',
      'Loop roster -> Call obj.monthly_pay() polymorphically -> Accumulate total',
      'Print Payroll Table & Total Budget -> END',
    ],
    starter_code: `class Employee:
    organization = "ASIST Innovations"

    def __init__(self, emp_id, name, base_salary):
        self.emp_id = emp_id
        self.name = name
        self.base_salary = base_salary

    def monthly_pay(self):
        return self.base_salary

    def describe(self):
        return f"[{self.emp_id}] {self.name} ({self.organization}) -> Rs {self.monthly_pay()}"

class Manager(Employee):
    def __init__(self, emp_id, name, base_salary, bonus_pct=15):
        super().__init__(emp_id, name, base_salary)
        self.bonus_pct = bonus_pct

    def monthly_pay(self):
        return round(self.base_salary * (1 + self.bonus_pct / 100), 2)

roster = [
    Employee("E101", "Vikram", 45000),
    Manager("M201", "Meera", 70000, bonus_pct=20),
    Employee("E102", "Neha", 48000),
]

total_payroll = sum(emp.monthly_pay() for emp in roster)
for emp in roster:
    print(emp.describe())
print(f"Total Monthly Payroll: Rs {total_payroll}")`,
    line_explanations: [
      { line: 'super().__init__(emp_id, name, base_salary)', explanation: 'Reuses Employee initialization cleanly in Manager.' },
      { line: 'total_payroll = sum(emp.monthly_pay() for emp in roster)', explanation: 'Polymorphism: calls Employee or Manager version automatically per instance.' },
    ],
    sample_io: {
      input: 'Roster with E101 (45000), M201 Manager (70000 + 20%), E102 (48000)',
      output: '[E101] 45000, [M201] 84000.0, [E102] 48000 -> Total Monthly Payroll: Rs 177000.0',
    },
    extension_challenges: [
      'Implement `__add__(self, other)` on `Employee` to add two salaries directly (`e1 + e2`).',
      'Promote an Employee into a Manager and verify `isinstance(m, Employee)` is True.',
    ],
    testing_instructions:
      'Run payroll roster and confirm Manager bonus applies cleanly while base Employees retain exact salary.',
    milestones: [
      {
        key: 'base-derived-classes',
        title: 'Employee & Manager Inheritance',
        description: 'Connect subclass with super() cleanly.',
        acceptance_criterion: 'Manager shares emp_id, name, organization from Employee.',
      },
      {
        key: 'polymorphic-payroll',
        title: 'Polymorphic Payroll Sum',
        description: 'Call monthly_pay() uniformly over mixed list.',
        acceptance_criterion: 'Total payroll accurately equals 177000.0.',
      },
    ],
  },
  {
    slug: 'number-guessing-game',
    title: 'Number Guessing Game',
    summary:
      'Build an interactive Python number-guessing engine using binary-search feedback, attempt counters, and difficulty bounds.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Loops', 'Conditionals', 'Functions'],
    prerequisites: ['python-programming'],
    estimated_hours: 2,
    xp_reward: 120,
    language: 'python',
    problem_statement:
      'Create a Python number guessing game simulation that picks a secret target between 1 and 100, evaluates a sequence of guesses cleanly, responds Too Low / Too High / Exact Match, and enforces a maximum attempt limit.',
    requirements: [
      'Validate every guess falls inside 1..100.',
      'Track number of attempts taken before matching the target.',
      'Stop immediately when guessed correctly or when attempt limit is exhausted.',
    ],
    step_plan: [
      '1. Store target number and maximum attempts.',
      '2. Loop through guesses comparing each against target.',
      '3. Return "Too low", "Too high", or "Matched in N tries".',
    ],
    flowchart_steps: [
      'START -> Set secret target & attempt = 0',
      'Read next guess -> Increment attempt',
      'guess == target? -> Yes: Print Win & Stop | No: Print Too Low / Too High',
      'Attempts exhausted? -> Print Game Over -> END',
    ],
    starter_code: `def play_guessing_session(target, guesses, max_attempts=5):
    for attempt, guess in enumerate(guesses[:max_attempts], start=1):
        if guess < 1 or guess > 100:
            print(f"Attempt {attempt}: {guess} -> Out of range (1-100)")
        elif guess < target:
            print(f"Attempt {attempt}: {guess} -> Too low")
        elif guess > target:
            print(f"Attempt {attempt}: {guess} -> Too high")
        else:
            print(f"Attempt {attempt}: {guess} -> Correct! Solved in {attempt} tries.")
            return True
    print(f"Out of attempts. Secret number was {target}.")
    return False

play_guessing_session(42, [50, 25, 42])`,
    line_explanations: [
      { line: 'for attempt, guess in enumerate(guesses[:max_attempts], start=1):', explanation: 'Caps guesses cleanly at max_attempts with 1-based counting.' },
      { line: 'elif guess < target: ... elif guess > target:', explanation: 'Guides player using binary-search narrowing feedback.' },
    ],
    sample_io: {
      input: 'Target: 42, Guesses: [50, 25, 42]',
      output: 'Attempt 1: 50 -> Too high | Attempt 2: 25 -> Too low | Attempt 3: 42 -> Correct!',
    },
    extension_challenges: [
      'Read interactive guesses from stdin using input().',
      'Use random.randint(1, 100) for replayable rounds.',
    ],
    testing_instructions: 'Run with winning guess sequence, out-of-range guess, and exhausted attempt list.',
    milestones: [
      { key: 'hint-branches', title: 'High / Low / Match Branches', description: 'Return clear directional hints.', acceptance_criterion: 'Handles <, >, and == cleanly.' },
      { key: 'attempt-cap', title: 'Attempt Limit Enforcement', description: 'Stop cleanly when max attempts reached.', acceptance_criterion: 'Prints fallback message after max attempts.' },
    ],
  },
  {
    slug: 'c-menu-driven-calculator',
    title: 'C Menu-Driven Calculator',
    summary:
      'Build a modular C menu-driven arithmetic calculator using switch-case, functions, and safe division-by-zero checks.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['C Switch-Case', 'Functions', 'Loops'],
    prerequisites: ['c-programming'],
    estimated_hours: 2,
    xp_reward: 150,
    language: 'c',
    problem_statement:
      'Design a C menu-driven calculator structured with dedicated arithmetic helper functions (`add`, `sub`, `mul`, `divide_safe`) dispatched cleanly via `switch(choice)` inside a loop.',
    requirements: [
      'Implement separate modular functions for +, -, *, and /.',
      'Dispatch operation via switch-case statement.',
      'Guard divisor == 0 cleanly before floating-point division.',
    ],
    step_plan: [
      '1. Declare helper functions above main().',
      '2. Dispatch operation selector inside switch(choice).',
      '3. Print formatted result with %.2lf.',
    ],
    flowchart_steps: [
      'START -> Read operation choice & operands a, b',
      'switch(choice) -> 1: add | 2: sub | 3: mul | 4: check b != 0 & divide',
      'Guard division-by-zero & return formatted result',
      'Print result cleanly -> Prompt next menu choice or Exit -> END',
    ],
    starter_code: `#include <stdio.h>

double add(double a, double b) { return a + b; }
double sub(double a, double b) { return a - b; }
double mul(double a, double b) { return a * b; }

int main(void) {
    int choice = 4;
    double a = 45.0, b = 9.0;

    switch (choice) {
        case 1: printf("Result: %.2lf\\n", add(a, b)); break;
        case 2: printf("Result: %.2lf\\n", sub(a, b)); break;
        case 3: printf("Result: %.2lf\\n", mul(a, b)); break;
        case 4:
            if (b == 0) {
                printf("Error: Division by zero\\n");
            } else {
                printf("Result: %.2lf\\n", a / b);
            }
            break;
        default:
            printf("Invalid choice\\n");
    }
    return 0;
}`,
    line_explanations: [
      { line: 'switch (choice)', explanation: 'Routes integer menu selection cleanly without nested else-if chains.' },
      { line: 'if (b == 0)', explanation: 'Protects against undefined division by zero.' },
    ],
    sample_io: {
      input: 'choice = 4, a = 45.0, b = 9.0',
      output: 'Result: 5.00',
    },
    extension_challenges: [
      'Wrap the switch menu inside a do-while loop reading choices from scanf().',
      'Add modulo (%) for integer mode.',
    ],
    testing_instructions: 'Verify each case 1–4 and divisor b = 0 when remote C runner is enabled.',
    milestones: [
      { key: 'c-switch-dispatch', title: 'Modular C Functions & Switch', description: 'Separate helper functions with switch dispatch.', acceptance_criterion: 'All 4 operations calculate accurately.' },
      { key: 'c-zero-check', title: 'Division-by-Zero Guard', description: 'Check b == 0 before division.', acceptance_criterion: 'Zero divisor prints friendly message.' },
    ],
  },
  {
    slug: 'sql-student-database',
    title: 'SQL Student Academic Database',
    summary:
      'Design relational student & marks tables in SQL, insert normalized rows, filter by branch, and compute department GPA aggregates.',
    difficulty: 'beginner',
    category: 'Databases & Developer Tools',
    skills_required: ['CREATE TABLE', 'SELECT & WHERE', 'GROUP BY & AVG'],
    prerequisites: ['sql-fundamentals'],
    estimated_hours: 2,
    xp_reward: 150,
    language: 'sql',
    problem_statement:
      'Build an academic student records schema using SQL DDL and DML statements: create a table enforcing PRIMARY KEY and NOT NULL constraints, populate sample students across branches, and query branch-wise averages using GROUP BY and ORDER BY.',
    requirements: [
      'Define student_records table with roll_no PRIMARY KEY, name, branch, year, and cgpa.',
      'Insert at least 4 sample student records cleanly.',
      'Run aggregation query calculating student count and average CGPA per branch.',
    ],
    step_plan: [
      '1. CREATE TABLE student_records with primary key & types.',
      '2. INSERT multiple student records across CSE, AIML, and DS.',
      '3. SELECT branch, COUNT(*), ROUND(AVG(cgpa), 2) GROUP BY branch.',
    ],
    flowchart_steps: [
      'START -> CREATE TABLE student_records',
      'INSERT student rows across branches',
      'SELECT & GROUP BY branch -> Compute COUNT and AVG(cgpa)',
      'ORDER BY avg_cgpa DESC -> Display Result Table -> END',
    ],
    starter_code: `CREATE TABLE student_records (
  roll_no TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  branch TEXT NOT NULL,
  year INTEGER NOT NULL,
  cgpa REAL NOT NULL
);

INSERT INTO student_records VALUES
  ('24AS1A0501', 'Ananya Sharma', 'CSE', 2, 9.1),
  ('24AS1A4205', 'Rohan Verma', 'CSE-AIML', 2, 8.8),
  ('24AS1A0512', 'Kavya Reddy', 'CSE', 3, 9.3),
  ('24AS1A4408', 'Vikram Nair', 'CSE-DS', 2, 8.5);

SELECT branch, COUNT(*) AS students, ROUND(AVG(cgpa), 2) AS avg_cgpa
FROM student_records
GROUP BY branch
ORDER BY avg_cgpa DESC;`,
    line_explanations: [
      { line: 'roll_no TEXT PRIMARY KEY', explanation: 'Enforces unique non-null roll numbers at database level.' },
      { line: 'GROUP BY branch', explanation: 'Groups student rows per branch before aggregating AVG(cgpa).' },
    ],
    sample_io: {
      input: '4 student records across CSE, CSE-AIML, CSE-DS',
      output: 'CSE (avg 9.2), CSE-AIML (avg 8.8), CSE-DS (avg 8.5)',
    },
    extension_challenges: [
      'Add a HAVING AVG(cgpa) >= 8.8 filter.',
      'Join student_records with an attendance table using roll_no.',
    ],
    testing_instructions: 'Run directly in the browser SQLite WASM sandbox and inspect grouped branch output.',
    milestones: [
      { key: 'ddl-schema', title: 'Normalized Table & Primary Key', description: 'Create student_records with constraints.', acceptance_criterion: 'Table creates and inserts without constraint errors.' },
      { key: 'sql-aggregates', title: 'Branch-Wise SQL Aggregation', description: 'Group records by branch and order by average CGPA.', acceptance_criterion: 'Query returns accurate COUNT(*) and ROUND(AVG(cgpa), 2).' },
    ],
  },
  {
    slug: 'sql-library-database',
    title: 'SQL Library Book Circulation Database',
    summary:
      'Create relational books & loans tables using foreign keys and write JOIN queries tracking issued books per student.',
    difficulty: 'intermediate',
    category: 'Databases & Developer Tools',
    skills_required: ['Foreign Keys', 'INNER JOIN', 'Filtering'],
    prerequisites: ['sql-fundamentals'],
    estimated_hours: 3,
    xp_reward: 170,
    language: 'sql',
    problem_statement:
      'Model a campus library database with separate `books` and `book_loans` tables linked by `book_id`, insert sample inventory and active checkouts, and query currently borrowed titles with borrower roll numbers.',
    requirements: [
      'Create books and book_loans tables with PRIMARY KEY and REFERENCES relationship.',
      'Store return status cleanly to filter unreturned active loans.',
      'Join tables to list borrower roll number, book title, and due days.',
    ],
    step_plan: [
      '1. Define books(book_id, title, author, available_copies).',
      '2. Define book_loans(loan_id, book_id, roll_no, returned).',
      '3. INNER JOIN books and book_loans WHERE returned = 0.',
    ],
    flowchart_steps: [
      'START -> Create books & book_loans relational tables',
      'Insert book catalog & active loan rows',
      'INNER JOIN ON book_id -> Filter returned = 0',
      'Return Active Borrowers Table -> END',
    ],
    starter_code: `CREATE TABLE books (
  book_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL
);

CREATE TABLE book_loans (
  loan_id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books(book_id),
  roll_no TEXT NOT NULL,
  returned INTEGER NOT NULL DEFAULT 0
);

INSERT INTO books VALUES
  (1, 'Programming in C', 'E. Balagurusamy'),
  (2, 'Python Crash Course', 'Eric Matthes'),
  (3, 'Database System Concepts', 'Silberschatz');

INSERT INTO book_loans VALUES
  (101, 1, '24AS1A0501', 0),
  (102, 2, '24AS1A4205', 1),
  (103, 3, '24AS1A0512', 0);

SELECT l.loan_id, l.roll_no, b.title, b.author
FROM book_loans l
INNER JOIN books b ON l.book_id = b.book_id
WHERE l.returned = 0
ORDER BY l.loan_id;`,
    line_explanations: [
      { line: 'REFERENCES books(book_id)', explanation: 'Links every checkout row cleanly to an existing book record.' },
      { line: 'INNER JOIN books b ON l.book_id = b.book_id', explanation: 'Combines loan record with book title and author.' },
    ],
    sample_io: {
      input: '3 books and 3 loan records (2 active, 1 returned)',
      output: 'Loan 101 (24AS1A0501 -> Programming in C), Loan 103 (24AS1A0512 -> Database System Concepts)',
    },
    extension_challenges: [
      'Use LEFT JOIN to find books that have never been borrowed.',
      'Count total loans per book using GROUP BY b.title.',
    ],
    testing_instructions: 'Execute inside the browser SQLite sandbox to verify JOIN output lists only unreturned loans.',
    milestones: [
      { key: 'relational-tables', title: 'Books & Loans Foreign Key Schema', description: 'Link loan rows to books cleanly.', acceptance_criterion: 'Both tables create and populate without key errors.' },
      { key: 'join-active-loans', title: 'INNER JOIN Active Borrowers Query', description: 'Query active loans (returned = 0) with titles.', acceptance_criterion: 'Returns loans 101 and 103 accurately.' },
    ],
  },
];

export const BEGINNER_PROJECT_ENRICHMENTS: Record<
  string,
  Pick<
    ProjectDefinition,
    | 'problem_statement'
    | 'requirements'
    | 'step_plan'
    | 'flowchart_steps'
    | 'line_explanations'
    | 'sample_io'
    | 'extension_challenges'
  >
> = {
  'interactive-calculator': {
    problem_statement:
      'Design a menu-driven arithmetic calculator that evaluates basic operations cleanly, rejects division by zero safely without crashing, and logs recent calculation history.',
    requirements: [
      'Support addition (+), subtraction (-), multiplication (*), and division (/).',
      'Prevent ZeroDivisionError with a readable error response.',
      'Return clear status for unrecognized operators.',
    ],
    step_plan: [
      '1. Define `calculate(a, op, b)` accepting two operands and an operator symbol.',
      '2. Match `op` via `if / elif / else` branches.',
      '3. Guard `op == "/"` with `if b == 0:` before dividing.',
      '4. Extend with a loop/menu to record calculation history.',
    ],
    flowchart_steps: [
      'START -> Read operand a, operator op, operand b',
      'op == "+" / "-" / "*"? -> Compute directly',
      'op == "/"? -> Check b == 0 -> Yes: Return Error | No: Round a / b',
      'Return Result -> END',
    ],
    line_explanations: [
      { line: 'if b == 0: return "Error: Division by zero"', explanation: 'Checks denominator BEFORE division runs.' },
      { line: 'return round(a / b, 4)', explanation: 'Formats clean decimal precision up to 4 digits.' },
    ],
    sample_io: {
      input: 'calculate(15, "/", 3), calculate(15, "/", 0)',
      output: '5.0\nError: Division by zero',
    },
    extension_challenges: [
      'Add modulo (%) and power (**) operators.',
      'Maintain a list `history` recording every calculation tuple.',
    ],
  },
  'student-management-system': {
    problem_statement:
      'Build an in-memory Student Record Manager storing roll numbers, names, branches, and GPAs—supporting record insertion, lookup by roll number, branch filtering, and class topper identification.',
    requirements: [
      'Prevent duplicate roll numbers cleanly.',
      'Compute top GPA student and average cohort GPA.',
      'Support search by roll number or branch.',
    ],
    step_plan: [
      '1. Store student dictionaries in a collection indexed by roll number or list.',
      '2. Write `add_student(roll, name, branch, gpa)` rejecting duplicate IDs.',
      '3. Write lookup & `topper()` helpers using `max()` or loop comparison.',
      '4. Print clean summary roster output.',
    ],
    flowchart_steps: [
      'START -> Initialize Student Collection',
      'add_student -> Check roll uniqueness -> Append if new',
      'query/stats -> Filter by branch or find max GPA',
      'Print Student Record Summary -> END',
    ],
    line_explanations: [
      { line: 'records = {}', explanation: 'Dictionary keyed by roll number ensures O(1) uniqueness check.' },
      { line: 'max(..., key=lambda s: s["gpa"])', explanation: 'Finds student record with highest GPA cleanly.' },
    ],
    sample_io: {
      input: 'Add Ananya (9.1), Vikram (8.7), Diya (9.4)',
      output: 'Total: 3 | Topper: Diya (9.4) | Avg GPA: 9.07',
    },
    extension_challenges: [
      'Persist records to a JSON or CSV file using `with open(...)`.',
      'Refactor student records into a `class Student` + `class Roster` OOP design.',
    ],
  },
};
