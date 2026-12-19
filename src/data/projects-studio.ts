import type { ProjectDefinition } from '@/types/database';

/**
 * Curated Project Studio catalog: exactly 15 guided projects
 * (5 Python + 5 C + 5 Java) with complete step-by-step logic and
 * code-building workflows.
 */
export const STUDIO_PROJECTS: ProjectDefinition[] = [
  // ===================== 5 PYTHON PROJECTS =====================
  {
    slug: 'student-marks-grade-calculator',
    title: 'Student Marks & Grade Calculator',
    summary: 'Collect subject marks, compute total and average, and assign accurate pass/fail status and grades.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Variables', 'Lists', 'Functions', 'Conditionals'],
    prerequisites: ['python-programming'],
    estimated_hours: 2,
    xp_reward: 150,
    language: 'python',
    problem_statement:
      'Build a Python program that accepts marks for 5 subjects, calculates the total and percentage, and prints the student grade (A+, A, B, C, or Fail).',
    requirements: [
      'Store subject marks in a list and validate each mark is between 0 and 100.',
      'Calculate total and average percentage rounded to 2 decimals.',
      'Assign grade using clear if/elif/else thresholds.',
    ],
    step_plan: [
      'Step 1: Define a list of subject names (e.g., Maths, Physics, C, Python, English).',
      'Step 2: Store the 5 marks in a Python list and validate each score is within 0–100.',
      'Step 3: Use sum(marks) to calculate total and divide by len(marks) for average.',
      'Step 4: Write a get_grade(avg) function with if/elif/else conditions.',
      'Step 5: Print a clean formatted marks card with total, percentage, grade, and Pass/Fail status.',
    ],
    flowchart_steps: [
      'START',
      'Read 5 subject marks into a list',
      'Compute total = sum(marks) and avg = total / 5',
      'Check grade range (A+ / A / B / C / Fail)',
      'Display formatted grade report & END',
    ],
    sample_io: {
      input: 'marks = [88, 92, 79, 85, 91]',
      output: 'Total: 435/500\nAverage: 87.0%\nGrade: A\nStatus: PASS',
    },
    starter_code: `def get_grade(avg):
    if avg >= 90:
        return "A+"
    elif avg >= 80:
        return "A"
    elif avg >= 70:
        return "B"
    elif avg >= 60:
        return "C"
    elif avg >= 40:
        return "D"
    return "Fail"

marks = [88, 92, 79, 85, 91]
total = sum(marks)
avg = round(total / len(marks), 2)
grade = get_grade(avg)
status = "PASS" if avg >= 40 else "FAIL"

print(f"Total: {total}/{len(marks) * 100}")
print(f"Average: {avg}%")
print(f"Grade: {grade}")
print(f"Status: {status}")
`,
    testing_instructions: 'Test with high scores (90+), borderline pass (40), and fail scores (<40).',
    milestones: [
      { key: 'read-marks', title: 'Store & Validate Marks', description: 'Store 5 subject marks in a list.', acceptance_criterion: 'All marks are numeric and between 0 and 100.' },
      { key: 'calc-avg', title: 'Calculate Total & Average', description: 'Compute total and percentage.', acceptance_criterion: 'Average prints accurately rounded to 2 decimal places.' },
      { key: 'assign-grade', title: 'Assign Grade & Status', description: 'Map average percentage to grade letter.', acceptance_criterion: 'Prints Grade and PASS/FAIL status clearly.' },
    ],
  },
  {
    slug: 'interactive-calculator',
    title: 'Scientific & Standard Calculator',
    summary: 'Build a reusable Python calculator handling arithmetic, power, modulo, and division-by-zero safety.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Functions', 'Conditionals', 'Error Handling'],
    prerequisites: ['python-programming'],
    estimated_hours: 3,
    xp_reward: 160,
    language: 'python',
    problem_statement:
      'Create a modular calculator function supporting +, -, *, /, %, and ** while safely catching invalid operators and division by zero.',
    requirements: [
      'Support basic and scientific operators (+, -, *, /, %, **).',
      'Return friendly errors instead of crashing on division by zero.',
      'Maintain a history list of recent calculations.',
    ],
    step_plan: [
      'Step 1: Create a calculate(a, op, b) function taking two numbers and an operator string.',
      'Step 2: Handle each operator using if/elif branches.',
      'Step 3: Guard division (/) and modulo (%) when b == 0.',
      'Step 4: Store each formatted result in a history list.',
      'Step 5: Loop through history and print all executed calculations.',
    ],
    flowchart_steps: [
      'START',
      'Receive operands (a, b) and operator (op)',
      'If op is "/" or "%" and b == 0 -> Return Error',
      'Compute result for matching operator',
      'Append to history, print output & END',
    ],
    sample_io: {
      input: 'calculate(15, "/", 3), calculate(15, "/", 0)',
      output: '15 / 3 = 5.0\n15 / 0 = Error: Division by zero',
    },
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
    elif op == "%":
        return "Error: Division by zero" if b == 0 else a % b
    elif op == "**":
        return a ** b
    return "Unsupported operator"

history = []
for a, op, b in [(15, "/", 3), (12, "*", 4), (2, "**", 5), (15, "/", 0)]:
    res = calculate(a, op, b)
    entry = f"{a} {op} {b} = {res}"
    history.append(entry)
    print(entry)
`,
    testing_instructions: 'Verify +, -, *, /, %, ** and confirm b=0 never raises ZeroDivisionError.',
    milestones: [
      { key: 'core-ops', title: 'Core Operators', description: 'Implement +, -, *, /, %, **.', acceptance_criterion: 'All 6 operators return accurate answers.' },
      { key: 'zero-guard', title: 'Division-by-Zero Guard', description: 'Check b == 0 before dividing.', acceptance_criterion: 'Prints friendly error instead of crashing.' },
      { key: 'history-log', title: 'Calculation History', description: 'Record results in a list.', acceptance_criterion: 'History contains all evaluated expressions.' },
    ],
  },
  {
    slug: 'number-guessing-game',
    title: 'Number Guessing Game',
    summary: 'Implement a classic guessing game with loops, attempt tracking, high/low hints, and score calculation.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Loops', 'Conditionals', 'Functions'],
    prerequisites: ['python-programming'],
    estimated_hours: 2,
    xp_reward: 150,
    language: 'python',
    problem_statement:
      'Design a Python game that guides a player toward a secret number with "Too High" / "Too Low" hints and counts the number of attempts.',
    requirements: [
      'Track attempts and stop once the secret number is guessed.',
      'Print clear directional hints on each wrong guess.',
      'Award a higher score for fewer attempts.',
    ],
    step_plan: [
      'Step 1: Set a secret target number and a list of simulated player guesses.',
      'Step 2: Initialize attempts = 0.',
      'Step 3: Loop through guesses, incrementing attempts on each turn.',
      'Step 4: Compare guess against secret and print Too Low / Too High / Correct.',
      'Step 5: Compute final score = max(10, 110 - attempts * 15) and display summary.',
    ],
    flowchart_steps: [
      'START',
      'Set secret number & attempts = 0',
      'Read next guess and increment attempts',
      'Compare guess with secret (Low / High / Match)',
      'Print winning summary & score -> END',
    ],
    sample_io: {
      input: 'secret = 42, guesses = [25, 60, 40, 42]',
      output: 'Attempt 1: 25 -> Too Low\nAttempt 2: 60 -> Too High\nAttempt 3: 40 -> Too Low\nAttempt 4: 42 -> Correct! Score: 50',
    },
    starter_code: `def play_game(secret, guesses):
    attempts = 0
    for guess in guesses:
        attempts += 1
        if guess < secret:
            print(f"Attempt {attempts}: {guess} -> Too Low")
        elif guess > secret:
            print(f"Attempt {attempts}: {guess} -> Too High")
        else:
            score = max(10, 110 - attempts * 15)
            print(f"Attempt {attempts}: {guess} -> Correct! Score: {score}")
            return attempts
    print("Out of guesses! Secret was", secret)
    return attempts

play_game(42, [25, 60, 40, 42])
`,
    testing_instructions: 'Test winning on first try, winning on last try, and running out of guesses.',
    milestones: [
      { key: 'hint-loop', title: 'Comparison Loop', description: 'Compare each guess to secret.', acceptance_criterion: 'Prints Too Low / Too High accurately.' },
      { key: 'attempts', title: 'Attempt Counter', description: 'Track turn count accurately.', acceptance_criterion: 'Stops immediately upon matching secret.' },
      { key: 'score-calc', title: 'Score Formula', description: 'Reward fewer guesses with higher score.', acceptance_criterion: 'Score is always positive.' },
    ],
  },
  {
    slug: 'student-management-system',
    title: 'Student Record Management System',
    summary: 'Build an OOP/dictionary-based CRUD manager supporting add, search, update GPA, and delete by roll number.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['OOP', 'Dictionaries', 'Validation', 'Search'],
    prerequisites: ['python-programming'],
    estimated_hours: 4,
    xp_reward: 220,
    language: 'python',
    problem_statement:
      'Create a Python class managing college student records keyed by unique roll number with add, lookup, GPA update, and reporting.',
    requirements: [
      'Enforce unique roll numbers when adding students.',
      'Support searching and updating GPA cleanly.',
      'Display all student records and top scorer.',
    ],
    step_plan: [
      'Step 1: Create a StudentManager class with self.records = {} inside __init__.',
      'Step 2: Write add_student(roll, name, branch, gpa) checking for duplicate roll numbers.',
      'Step 3: Write find_student(roll) and update_gpa(roll, new_gpa).',
      'Step 4: Write top_student() using max() with a key function on GPA.',
      'Step 5: Run a demo adding 3 students, updating one GPA, and printing the report.',
    ],
    flowchart_steps: [
      'START',
      'Initialize StudentManager with empty dictionary',
      'Add students (reject duplicate roll numbers)',
      'Search & update target student GPA',
      'Compute top student, print report & END',
    ],
    sample_io: {
      input: '3 students added, update 23AS1A0502 GPA to 9.4',
      output: 'Added 3 students.\nTop Student: Priya (9.4 GPA)',
    },
    starter_code: `class StudentManager:
    def __init__(self):
        self.records = {}

    def add_student(self, roll, name, branch, gpa):
        if roll in self.records:
            print(f"Duplicate roll number: {roll}")
            return False
        self.records[roll] = {"name": name, "branch": branch, "gpa": gpa}
        return True

    def update_gpa(self, roll, new_gpa):
        if roll not in self.records:
            return False
        self.records[roll]["gpa"] = new_gpa
        return True

    def top_student(self):
        if not self.records:
            return None
        return max(self.records.items(), key=lambda item: item[1]["gpa"])

mgr = StudentManager()
mgr.add_student("23AS1A0501", "Ananya", "CSE", 8.9)
mgr.add_student("23AS1A0502", "Priya", "CSE", 9.1)
mgr.add_student("23AS1A0503", "Vikram", "ECE", 8.5)
mgr.update_gpa("23AS1A0502", 9.4)
roll, info = mgr.top_student()
print(f"Top Student: {info['name']} ({roll}) - GPA {info['gpa']}")
`,
    testing_instructions: 'Try inserting a duplicate roll number and verify it is rejected cleanly.',
    milestones: [
      { key: 'class-init', title: 'Manager Class & Storage', description: 'Use a dict keyed by roll number.', acceptance_criterion: 'Prevents duplicate roll entries.' },
      { key: 'crud-ops', title: 'Add & Update GPA', description: 'Mutate existing records safely.', acceptance_criterion: 'Returns False when roll is missing.' },
      { key: 'top-report', title: 'Top Student Report', description: 'Find student with highest GPA.', acceptance_criterion: 'Outputs accurate name, roll, and GPA.' },
    ],
  },
  {
    slug: 'simple-banking-application',
    title: 'Bank Account Simulation',
    summary: 'Simulate deposits, withdrawals, overdraft protection, and transaction statements using Python classes.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['Classes', 'Encapsulation', 'Lists', 'Validation'],
    prerequisites: ['python-programming'],
    estimated_hours: 3,
    xp_reward: 200,
    language: 'python',
    problem_statement:
      'Build a BankAccount class in Python that tracks balance, rejects negative deposits or overdrafts, and logs every transaction.',
    requirements: [
      'Protect against negative deposits and insufficient balance withdrawals.',
      'Record every valid transaction in a ledger list.',
      'Print a formatted account statement.',
    ],
    step_plan: [
      'Step 1: Define BankAccount(owner, balance=0) storing self.history = [].',
      'Step 2: Implement deposit(amount) validating amount > 0.',
      'Step 3: Implement withdraw(amount) validating 0 < amount <= self.balance.',
      'Step 4: Append timestamp-style descriptions to self.history.',
      'Step 5: Add print_statement() showing all transactions and closing balance.',
    ],
    flowchart_steps: [
      'START',
      'Create BankAccount with opening balance',
      'Process deposit / withdraw with guard checks',
      'Append valid entries to transaction history',
      'Print full statement & END',
    ],
    sample_io: {
      input: 'open(5000), deposit(2000), withdraw(1500), withdraw(9000)',
      output: 'Opening: 5000\n+2000 -> 7000\n-1500 -> 5500\nInsufficient funds!\nFinal Balance: 5500',
    },
    starter_code: `class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance
        self.history = [f"Opening Balance: {balance}"]

    def deposit(self, amount):
        if amount <= 0:
            print("Deposit must be positive.")
            return
        self.balance += amount
        self.history.append(f"Deposited +{amount} | Balance: {self.balance}")

    def withdraw(self, amount):
        if amount <= 0:
            print("Withdrawal must be positive.")
            return
        if amount > self.balance:
            print(f"Insufficient funds for {amount}!")
            return
        self.balance -= amount
        self.history.append(f"Withdrew -{amount} | Balance: {self.balance}")

    def print_statement(self):
        print(f"--- Statement: {self.owner} ---")
        for line in self.history:
            print(line)

acc = BankAccount("Nithin", 5000)
acc.deposit(2000)
acc.withdraw(1500)
acc.withdraw(9000)
acc.print_statement()
`,
    testing_instructions: 'Confirm overdraft withdrawal does not change balance or ledger.',
    milestones: [
      { key: 'deposit', title: 'Validated Deposits', description: 'Reject zero or negative deposits.', acceptance_criterion: 'Balance increases only for positive amounts.' },
      { key: 'withdraw', title: 'Overdraft Guard', description: 'Prevent withdrawing more than balance.', acceptance_criterion: 'Prints warning and leaves balance intact.' },
      { key: 'statement', title: 'Transaction Statement', description: 'Display ordered transaction log.', acceptance_criterion: 'Matches closing balance.' },
    ],
  },

  // ===================== 5 C PROJECTS =====================
  {
    slug: 'c-menu-driven-calculator',
    title: 'C Menu-Driven Calculator',
    summary: 'Write a switch-case calculator in C supporting arithmetic operations and zero-division checks.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Switch-Case', 'Functions', 'Loops', 'Stdio'],
    prerequisites: ['c-programming'],
    estimated_hours: 3,
    xp_reward: 160,
    language: 'c',
    problem_statement:
      'Build a menu-driven C program using switch-case that performs addition, subtraction, multiplication, and division safely.',
    requirements: [
      'Include <stdio.h> and structure logic inside helper functions or switch.',
      'Check denominator == 0 before division.',
      'Display clear output formatted to 2 decimal places.',
    ],
    step_plan: [
      'Step 1: Include <stdio.h> and declare double variables a, b and char op.',
      'Step 2: Display the menu of supported operators (+, -, *, /).',
      'Step 3: Use switch(op) to route to each arithmetic case.',
      'Step 4: Add an if (b == 0) guard inside case "/".',
      'Step 5: Print result with printf and return 0 from main().',
    ],
    flowchart_steps: [
      'START',
      'Set operands a, b and operator choice',
      'Switch on operator (+, -, *, /)',
      'Guard division by zero if op == "/"',
      'Print formatted result & return 0',
    ],
    sample_io: {
      input: 'a = 24, b = 6, op = /',
      output: 'Result: 24.00 / 6.00 = 4.00',
    },
    starter_code: `#include <stdio.h>

int main(void) {
    double a = 24.0, b = 6.0;
    char op = '/';

    switch (op) {
        case '+':
            printf("Result: %.2f\\n", a + b);
            break;
        case '-':
            printf("Result: %.2f\\n", a - b);
            break;
        case '*':
            printf("Result: %.2f\\n", a * b);
            break;
        case '/':
            if (b == 0) {
                printf("Error: Division by zero!\\n");
            } else {
                printf("Result: %.2f\\n", a / b);
            }
            break;
        default:
            printf("Invalid operator\\n");
    }
    return 0;
}
`,
    testing_instructions: 'Change op to +, -, *, / and test b = 0.',
    milestones: [
      { key: 'menu-switch', title: 'Switch-Case Routing', description: 'Handle all 4 operators cleanly.', acceptance_criterion: 'Default branch catches invalid operators.' },
      { key: 'div-zero', title: 'Zero Guard', description: 'Prevent dividing by 0.', acceptance_criterion: 'Prints clear error message when b is 0.' },
      { key: 'format', title: 'Formatted Output', description: 'Use %.2f precision.', acceptance_criterion: 'Prints readable result ending cleanly.' },
    ],
  },
  {
    slug: 'c-attendance-eligibility-checker',
    title: 'Attendance Eligibility Checker (C)',
    summary: 'Compute student attendance percentage in C and classify Exam Eligible vs Condonation vs Detained.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['If-Else', 'Type Casting', 'Printf'],
    prerequisites: ['c-programming'],
    estimated_hours: 2,
    xp_reward: 150,
    language: 'c',
    problem_statement:
      'Write a C program to compute attendance percentage from attended and total classes and print college exam eligibility.',
    requirements: [
      'Use floating-point casting so division does not truncate to 0.',
      'Check thresholds: >=75% Eligible, 65–74% Condonation, <65% Detained.',
      'Print exact percentage and eligibility message.',
    ],
    step_plan: [
      'Step 1: Declare int attended and total, plus float percentage.',
      'Step 2: Cast (float)attended / total * 100.0 to avoid integer division.',
      'Step 3: Write if / else if / else for >=75, >=65, and <65.',
      'Step 4: Print percentage with %.2f%% and status message.',
      'Step 5: Return 0 from main().',
    ],
    flowchart_steps: [
      'START',
      'Read attended and total classes',
      'Calculate percentage = (float)attended / total * 100',
      'Check eligibility thresholds (75% / 65%)',
      'Print percentage & status -> END',
    ],
    sample_io: {
      input: 'attended = 42, total = 50',
      output: 'Attendance: 84.00%\nStatus: Eligible for Exams',
    },
    starter_code: `#include <stdio.h>

int main(void) {
    int attended = 42;
    int total = 50;
    float percentage = ((float)attended / total) * 100.0f;

    printf("Attendance: %.2f%%\\n", percentage);
    if (percentage >= 75.0f) {
        printf("Status: Eligible for Exams\\n");
    } else if (percentage >= 65.0f) {
        printf("Status: Condonation Required\\n");
    } else {
        printf("Status: Not Eligible (Detained)\\n");
    }
    return 0;
}
`,
    testing_instructions: 'Test attended values 42 (84%), 34 (68%), and 28 (56%).',
    milestones: [
      { key: 'float-cast', title: 'Accurate Percentage', description: 'Avoid integer division truncation.', acceptance_criterion: '42 / 50 prints 84.00%.' },
      { key: 'branches', title: 'Three-Tier Classification', description: 'Cover Eligible, Condonation, Detained.', acceptance_criterion: 'All boundary values (75, 65) handled.' },
      { key: 'clean-io', title: 'Readable Report', description: 'Print both percentage and status.', acceptance_criterion: 'Matches sample output format.' },
    ],
  },
  {
    slug: 'c-shopping-bill-calculator',
    title: 'Shopping Bill Calculator (C)',
    summary: 'Loop through purchased items, compute subtotal, apply discount and GST tax, and print an invoice.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Arrays', 'For Loops', 'Arithmetic'],
    prerequisites: ['c-programming'],
    estimated_hours: 2,
    xp_reward: 160,
    language: 'c',
    problem_statement:
      'Create a C program storing item prices and quantities in arrays, calculating subtotal, discount, GST (18%), and grand total.',
    requirements: [
      'Iterate over arrays using a for loop to sum line totals.',
      'Apply 10% discount when subtotal >= 1000.',
      'Add 18% GST on discounted amount.',
    ],
    step_plan: [
      'Step 1: Declare prices[] and qty[] arrays plus item count n.',
      'Step 2: Loop i = 0..n-1 adding prices[i] * qty[i] to subtotal.',
      'Step 3: Compute discount = (subtotal >= 1000) ? subtotal * 0.10 : 0.',
      'Step 4: Compute gst = (subtotal - discount) * 0.18.',
      'Step 5: Print Subtotal, Discount, GST, and Grand Total.',
    ],
    flowchart_steps: [
      'START',
      'Initialize prices[] and qty[] arrays',
      'Loop items -> accumulate subtotal',
      'Apply conditional discount & 18% GST',
      'Display itemized invoice -> END',
    ],
    sample_io: {
      input: 'prices={450, 200, 150}, qty={2, 1, 3}',
      output: 'Subtotal: 1550.00\nDiscount: 155.00\nGST (18%): 251.10\nGrand Total: 1646.10',
    },
    starter_code: `#include <stdio.h>

int main(void) {
    double prices[] = {450.0, 200.0, 150.0};
    int qty[] = {2, 1, 3};
    int n = 3;
    double subtotal = 0.0;

    for (int i = 0; i < n; i++) {
        subtotal += prices[i] * qty[i];
    }

    double discount = (subtotal >= 1000.0) ? subtotal * 0.10 : 0.0;
    double taxable = subtotal - discount;
    double gst = taxable * 0.18;
    double total = taxable + gst;

    printf("Subtotal: %.2f\\n", subtotal);
    printf("Discount: %.2f\\n", discount);
    printf("GST (18%%): %.2f\\n", gst);
    printf("Grand Total: %.2f\\n", total);
    return 0;
}
`,
    testing_instructions: 'Test both subtotal >= 1000 and subtotal < 1000.',
    milestones: [
      { key: 'loop-sum', title: 'Array Subtotal Loop', description: 'Multiply price × quantity for each item.', acceptance_criterion: 'Subtotal equals 1550.00.' },
      { key: 'discount', title: 'Conditional Discount', description: 'Apply 10% off at >= 1000.', acceptance_criterion: 'Discount is 0 below 1000.' },
      { key: 'gst', title: 'GST & Grand Total', description: 'Compute tax after discount.', acceptance_criterion: 'Prints Grand Total accurately.' },
    ],
  },
  {
    slug: 'c-student-record-manager',
    title: 'Student Record Manager (C Structs)',
    summary: 'Model student records with C structs, compute averages, and find the highest scorer using arrays of structs.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['Structs', 'Arrays', 'Functions'],
    prerequisites: ['c-programming'],
    estimated_hours: 3,
    xp_reward: 200,
    language: 'c',
    problem_statement:
      'Build a C program using struct Student to store roll numbers, names, and marks, then locate the class topper.',
    requirements: [
      'Define struct Student with roll, name, and marks fields.',
      'Store multiple records in an array of structs.',
      'Traverse the array to print all records and the topper.',
    ],
    step_plan: [
      'Step 1: Define struct Student { int roll; char name[30]; float marks; };',
      'Step 2: Create an array of 3 initialized student records.',
      'Step 3: Loop to print each student row.',
      'Step 4: Track topIndex whenever s[i].marks > s[topIndex].marks.',
      'Step 5: Print class average and topper summary.',
    ],
    flowchart_steps: [
      'START',
      'Define struct Student and array s[3]',
      'Loop all records, sum marks & find max',
      'Print table & topper summary',
      'Return 0 -> END',
    ],
    sample_io: {
      input: '3 student structs',
      output: 'Topper: Priya (Marks: 94.50)\nClass Average: 87.67',
    },
    starter_code: `#include <stdio.h>

struct Student {
    int roll;
    char name[30];
    float marks;
};

int main(void) {
    struct Student s[3] = {
        {101, "Ananya", 86.5f},
        {102, "Priya", 94.5f},
        {103, "Vikram", 82.0f}
    };

    int top = 0;
    float sum = 0.0f;

    for (int i = 0; i < 3; i++) {
        printf("%d - %s: %.2f\\n", s[i].roll, s[i].name, s[i].marks);
        sum += s[i].marks;
        if (s[i].marks > s[top].marks) {
            top = i;
        }
    }

    printf("Topper: %s (Marks: %.2f)\\n", s[top].name, s[top].marks);
    printf("Class Average: %.2f\\n", sum / 3.0f);
    return 0;
}
`,
    testing_instructions: 'Reorder marks and confirm topper index updates correctly.',
    milestones: [
      { key: 'struct-def', title: 'Struct Definition', description: 'Group roll, name, marks.', acceptance_criterion: 'Array holds 3 student structs.' },
      { key: 'max-scan', title: 'Topper Search', description: 'Track max marks index.', acceptance_criterion: 'Correctly identifies Priya as topper.' },
      { key: 'avg-print', title: 'Average Calculation', description: 'Sum and divide by count.', acceptance_criterion: 'Prints 87.67 average.' },
    ],
  },
  {
    slug: 'c-temperature-converter',
    title: 'Pointer Swap & Temperature Converter (C)',
    summary: 'Practice C functions, pointers, and Celsius/Fahrenheit/Kelvin conversions with clean modular code.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['Pointers', 'Functions', 'Formulas'],
    prerequisites: ['c-programming'],
    estimated_hours: 2,
    xp_reward: 180,
    language: 'c',
    problem_statement:
      'Write a modular C program that converts Celsius to Fahrenheit and Kelvin and demonstrates swapping two readings using pointers.',
    requirements: [
      'Implement toFahrenheit(float c) and toKelvin(float c) helper functions.',
      'Implement swap(float *x, float *y) using pointers.',
      'Print values before and after swapping.',
    ],
    step_plan: [
      'Step 1: Declare helper functions for Fahrenheit and Kelvin conversions.',
      'Step 2: Write swap(float *x, float *y) using a temporary variable.',
      'Step 3: Print conversion table for sample Celsius temperatures.',
      'Step 4: Demonstrate pointer swap(&low, &high).',
      'Step 5: Verify before/after values in stdout.',
    ],
    flowchart_steps: [
      'START',
      'Convert Celsius -> Fahrenheit & Kelvin',
      'Pass addresses &low, &high to swap()',
      'Dereference pointers to exchange values',
      'Print swapped readings -> END',
    ],
    sample_io: {
      input: 'celsius = 25.0, low = 18.0, high = 36.0',
      output: '25.0 C = 77.0 F = 298.15 K\nAfter swap: low = 36.0, high = 18.0',
    },
    starter_code: `#include <stdio.h>

float toFahrenheit(float c) { return (c * 9.0f / 5.0f) + 32.0f; }
float toKelvin(float c) { return c + 273.15f; }

void swap(float *x, float *y) {
    float temp = *x;
    *x = *y;
    *y = temp;
}

int main(void) {
    float c = 25.0f;
    printf("%.1f C = %.1f F = %.2f K\\n", c, toFahrenheit(c), toKelvin(c));

    float low = 18.0f, high = 36.0f;
    printf("Before swap: low=%.1f, high=%.1f\\n", low, high);
    swap(&low, &high);
    printf("After swap:  low=%.1f, high=%.1f\\n", low, high);
    return 0;
}
`,
    testing_instructions: 'Try c = 0 (32 F) and c = 100 (212 F).',
    milestones: [
      { key: 'converters', title: 'Conversion Functions', description: 'Implement C->F and C->K.', acceptance_criterion: '25 C prints 77.0 F and 298.15 K.' },
      { key: 'ptr-swap', title: 'Pointer Swap', description: 'Exchange values via addresses.', acceptance_criterion: 'Swaps low and high permanently.' },
      { key: 'traceable', title: 'Clear Output', description: 'Print before and after lines.', acceptance_criterion: 'Readable formatted output.' },
    ],
  },

  // ===================== 5 JAVA PROJECTS =====================
  {
    slug: 'java-student-grade-tracker',
    title: 'Student Grade Tracker (Java)',
    summary: 'Create a clean Java class to store subject scores, compute averages, and print letter grades.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Java Classes', 'Arrays', 'Methods'],
    prerequisites: ['c-programming'],
    estimated_hours: 3,
    xp_reward: 170,
    language: 'java',
    problem_statement:
      'Build a Java program using a Student class with an int[] marks array, average calculation method, and grade classifier.',
    requirements: [
      'Encapsulate name and marks inside a class.',
      'Calculate average accurately using double division.',
      'Map average to letter grade (A+, A, B, C, Fail).',
    ],
    step_plan: [
      'Step 1: Define class Student with fields String name and int[] marks.',
      'Step 2: Add constructor initializing both fields.',
      'Step 3: Write getAverage() looping over marks and returning double.',
      'Step 4: Write getGrade() returning the grade string.',
      'Step 5: Instantiate in Main.main() and print report.',
    ],
    flowchart_steps: [
      'START',
      'Create Student object with marks array',
      'Compute average via loop',
      'Determine letter grade via if/else',
      'Print formatted report -> END',
    ],
    sample_io: {
      input: 'marks = {88, 91, 79, 85, 92}',
      output: 'Student: Ananya | Avg: 87.0 | Grade: A',
    },
    starter_code: `public class Main {
    static String getGrade(double avg) {
        if (avg >= 90) return "A+";
        if (avg >= 80) return "A";
        if (avg >= 70) return "B";
        if (avg >= 60) return "C";
        return avg >= 40 ? "D" : "Fail";
    }

    public static void main(String[] args) {
        String name = "Ananya";
        int[] marks = {88, 91, 79, 85, 92};
        int sum = 0;
        for (int m : marks) sum += m;
        double avg = (double) sum / marks.length;
        System.out.printf("Student: %s | Avg: %.1f | Grade: %s%n", name, avg, getGrade(avg));
    }
}
`,
    testing_instructions: 'Modify marks array to verify grade thresholds.',
    milestones: [
      { key: 'array-avg', title: 'Average Method', description: 'Compute exact double average.', acceptance_criterion: 'Avoids integer truncation.' },
      { key: 'grade-map', title: 'Grade Mapping', description: 'Classify into A+/A/B/C/D/Fail.', acceptance_criterion: 'Handles edge scores cleanly.' },
      { key: 'formatted', title: 'Formatted Output', description: 'Use System.out.printf.', acceptance_criterion: 'Matches sample output.' },
    ],
  },
  {
    slug: 'java-bank-account-sim',
    title: 'OOP Bank Account Simulator (Java)',
    summary: 'Implement encapsulation, private balance fields, deposit/withdraw guards, and mini statements in Java.',
    difficulty: 'beginner',
    category: 'Programming Fundamentals',
    skills_required: ['Encapsulation', 'OOP', 'Validation'],
    prerequisites: ['c-programming'],
    estimated_hours: 3,
    xp_reward: 190,
    language: 'java',
    problem_statement:
      'Design a Java BankAccount class keeping balance private and exposing safe deposit(), withdraw(), and getBalance() methods.',
    requirements: [
      'Mark balance field private to enforce encapsulation.',
      'Reject negative deposits and overdraft withdrawals.',
      'Print every action clearly to stdout.',
    ],
    step_plan: [
      'Step 1: Define BankAccount with private double balance and String owner.',
      'Step 2: Write constructor setting initial balance.',
      'Step 3: Implement deposit(double amount) with amount > 0 check.',
      'Step 4: Implement withdraw(double amount) with balance check.',
      'Step 5: Run sample transactions inside Main.main().',
    ],
    flowchart_steps: [
      'START',
      'Construct BankAccount object',
      'Validate & execute deposit / withdraw',
      'Reject overdraft without mutating balance',
      'Print final balance -> END',
    ],
    sample_io: {
      input: 'balance=5000, deposit(1500), withdraw(2000), withdraw(8000)',
      output: 'Deposited 1500.0\nWithdrew 2000.0\nInsufficient funds!\nFinal Balance: 4500.0',
    },
    starter_code: `class BankAccount {
    private final String owner;
    private double balance;

    BankAccount(String owner, double balance) {
        this.owner = owner;
        this.balance = balance;
    }

    void deposit(double amount) {
        if (amount <= 0) {
            System.out.println("Invalid deposit amount");
            return;
        }
        balance += amount;
        System.out.println("Deposited " + amount);
    }

    void withdraw(double amount) {
        if (amount > balance) {
            System.out.println("Insufficient funds!");
            return;
        }
        balance -= amount;
        System.out.println("Withdrew " + amount);
    }

    double getBalance() { return balance; }
    String getOwner() { return owner; }
}

public class Main {
    public static void main(String[] args) {
        BankAccount acc = new BankAccount("Nithin", 5000);
        acc.deposit(1500);
        acc.withdraw(2000);
        acc.withdraw(8000);
        System.out.println(acc.getOwner() + " Final Balance: " + acc.getBalance());
    }
}
`,
    testing_instructions: 'Try depositing negative amounts and withdrawing more than balance.',
    milestones: [
      { key: 'encap', title: 'Private State', description: 'Keep balance private.', acceptance_criterion: 'Only modified via deposit/withdraw.' },
      { key: 'guards', title: 'Validation Checks', description: 'Block invalid transactions.', acceptance_criterion: 'Prints error on overdraft.' },
      { key: 'summary', title: 'Final Balance', description: 'Print owner and closing balance.', acceptance_criterion: 'Equals 4500.0 for sample run.' },
    ],
  },
  {
    slug: 'java-library-book-manager',
    title: 'Library Book Manager (Java)',
    summary: 'Manage book inventory with ArrayList, checkout/return state flags, and title search in Java.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['ArrayList', 'OOP', 'Searching'],
    prerequisites: ['c-programming'],
    estimated_hours: 4,
    xp_reward: 210,
    language: 'java',
    problem_statement:
      'Build a Java library catalog allowing students to add books, borrow available titles, return books, and list availability.',
    requirements: [
      'Create a Book class with title, author, and boolean available.',
      'Use ArrayList<Book> to store the collection.',
      'Support borrowBook(title) preventing double checkout.',
    ],
    step_plan: [
      'Step 1: Define class Book with title, author, and available = true.',
      'Step 2: Store Book instances inside an ArrayList.',
      'Step 3: Implement borrow(String title) checking case-insensitive match.',
      'Step 4: Flip available flag to false on checkout and true on return.',
      'Step 5: Print full inventory status.',
    ],
    flowchart_steps: [
      'START',
      'Populate ArrayList<Book>',
      'Search title case-insensitively',
      'Toggle availability if permitted',
      'Print updated catalog -> END',
    ],
    sample_io: {
      input: 'Borrow "Clean Code" twice',
      output: 'Borrowed: Clean Code\nAlready borrowed: Clean Code',
    },
    starter_code: `import java.util.ArrayList;

class Book {
    String title;
    String author;
    boolean available = true;

    Book(String title, String author) {
        this.title = title;
        this.author = author;
    }
}

public class Main {
    static void borrow(ArrayList<Book> books, String title) {
        for (Book b : books) {
            if (b.title.equalsIgnoreCase(title)) {
                if (b.available) {
                    b.available = false;
                    System.out.println("Borrowed: " + b.title);
                } else {
                    System.out.println("Already borrowed: " + b.title);
                }
                return;
            }
        }
        System.out.println("Book not found: " + title);
    }

    public static void main(String[] args) {
        ArrayList<Book> catalog = new ArrayList<>();
        catalog.add(new Book("Clean Code", "Robert Martin"));
        catalog.add(new Book("Effective Java", "Joshua Bloch"));
        borrow(catalog, "Clean Code");
        borrow(catalog, "Clean Code");
        for (Book b : catalog) {
            System.out.println(b.title + " -> " + (b.available ? "Available" : "Checked Out"));
        }
    }
}
`,
    testing_instructions: 'Try borrowing a missing title and returning a borrowed book.',
    milestones: [
      { key: 'book-class', title: 'Book Model', description: 'Track title, author, available.', acceptance_criterion: 'Defaults to available = true.' },
      { key: 'borrow-logic', title: 'Double-Checkout Guard', description: 'Prevent borrowing twice.', acceptance_criterion: 'Prints Already borrowed.' },
      { key: 'inventory', title: 'Catalog Listing', description: 'Show status of all books.', acceptance_criterion: 'Accurate availability flags.' },
    ],
  },
  {
    slug: 'java-employee-payroll',
    title: 'Employee Payroll System (Java Inheritance)',
    summary: 'Apply inheritance and method overriding in Java to calculate salaries for full-time and contract staff.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['Inheritance', 'Polymorphism', 'Override'],
    prerequisites: ['c-programming'],
    estimated_hours: 4,
    xp_reward: 220,
    language: 'java',
    problem_statement:
      'Create a base Employee class and extend it into FullTimeEmployee and ContractEmployee overriding calculateSalary().',
    requirements: [
      'Use abstract/base Employee class with common name field.',
      'Override calculateSalary() in each subclass.',
      'Compute total payroll polymorphically in a loop.',
    ],
    step_plan: [
      'Step 1: Define abstract class Employee with String name and abstract double calculateSalary().',
      'Step 2: Create FullTimeEmployee returning monthlyBase + bonus.',
      'Step 3: Create ContractEmployee returning hours * rate.',
      'Step 4: Place both objects in an Employee[] array.',
      'Step 5: Loop through Employee[] printing salaries and total payroll.',
    ],
    flowchart_steps: [
      'START',
      'Create FullTimeEmployee & ContractEmployee',
      'Store in polymorphic Employee[] array',
      'Invoke overridden calculateSalary()',
      'Print total company payroll -> END',
    ],
    sample_io: {
      input: 'FullTime(50000+8000), Contract(120*400)',
      output: 'Ananya: 58000.0\nVikram: 48000.0\nTotal Payroll: 106000.0',
    },
    starter_code: `abstract class Employee {
    String name;
    Employee(String name) { this.name = name; }
    abstract double calculateSalary();
}

class FullTimeEmployee extends Employee {
    double base, bonus;
    FullTimeEmployee(String name, double base, double bonus) {
        super(name);
        this.base = base;
        this.bonus = bonus;
    }
    @Override double calculateSalary() { return base + bonus; }
}

class ContractEmployee extends Employee {
    int hours;
    double rate;
    ContractEmployee(String name, int hours, double rate) {
        super(name);
        this.hours = hours;
        this.rate = rate;
    }
    @Override double calculateSalary() { return hours * rate; }
}

public class Main {
    public static void main(String[] args) {
        Employee[] staff = {
            new FullTimeEmployee("Ananya", 50000, 8000),
            new ContractEmployee("Vikram", 120, 400)
        };
        double total = 0;
        for (Employee e : staff) {
            double sal = e.calculateSalary();
            total += sal;
            System.out.println(e.name + ": " + sal);
        }
        System.out.println("Total Payroll: " + total);
    }
}
`,
    testing_instructions: 'Add a third InternEmployee subclass and verify total updates.',
    milestones: [
      { key: 'base-class', title: 'Base Employee Class', description: 'Define abstract calculateSalary().', acceptance_criterion: 'Subclasses override cleanly.' },
      { key: 'poly-array', title: 'Polymorphic Loop', description: 'Iterate via Employee[].', acceptance_criterion: 'Dispatches correct salary formula.' },
      { key: 'total', title: 'Payroll Total', description: 'Sum all salaries.', acceptance_criterion: 'Prints 106000.0.' },
    ],
  },
  {
    slug: 'java-quiz-engine',
    title: 'Interactive Quiz Engine (Java)',
    summary: 'Build an object-oriented quiz runner in Java scoring answers and printing detailed feedback.',
    difficulty: 'intermediate',
    category: 'Programming Fundamentals',
    skills_required: ['OOP', 'Arrays', 'Loops'],
    prerequisites: ['c-programming'],
    estimated_hours: 3,
    xp_reward: 200,
    language: 'java',
    problem_statement:
      'Implement a Java quiz engine with a Question class holding prompt, choices, and answer index, computing final score percentage.',
    requirements: [
      'Encapsulate question prompt, options, and correctIndex.',
      'Evaluate submitted answers in a loop.',
      'Print total score and percentage.',
    ],
    step_plan: [
      'Step 1: Define class Question with prompt, String[] options, and int correctIndex.',
      'Step 2: Create an array of 3 CS fundamental questions.',
      'Step 3: Loop through questions comparing student choice to correctIndex.',
      'Step 4: Increment score for each correct response and print feedback.',
      'Step 5: Output final score and percentage.',
    ],
    flowchart_steps: [
      'START',
      'Initialize Question[] array and answers[]',
      'Check each answer against correctIndex',
      'Accumulate score & print feedback',
      'Display final percentage -> END',
    ],
    sample_io: {
      input: 'answers = {1, 0, 2}',
      output: 'Q1: Correct\nQ2: Correct\nQ3: Wrong\nScore: 2/3 (66.7%)',
    },
    starter_code: `class Question {
    String prompt;
    int correctIndex;
    Question(String prompt, int correctIndex) {
        this.prompt = prompt;
        this.correctIndex = correctIndex;
    }
}

public class Main {
    public static void main(String[] args) {
        Question[] quiz = {
            new Question("Size of int in Java (bytes)? [0:2, 1:4, 2:8]", 1),
            new Question("Entry point method? [0:main, 1:start, 2:run]", 0),
            new Question("Inheritance keyword? [0:implements, 1:extends, 2:super]", 1)
        };
        int[] answers = {1, 0, 2};
        int score = 0;

        for (int i = 0; i < quiz.length; i++) {
            boolean ok = answers[i] == quiz[i].correctIndex;
            if (ok) score++;
            System.out.println("Q" + (i + 1) + ": " + (ok ? "Correct" : "Wrong"));
        }
        double pct = (score * 100.0) / quiz.length;
        System.out.printf("Score: %d/%d (%.1f%%)%n", score, quiz.length, pct);
    }
}
`,
    testing_instructions: 'Change answers to {1, 0, 1} and confirm 100.0% score.',
    milestones: [
      { key: 'q-model', title: 'Question Class', description: 'Hold prompt and correct answer.', acceptance_criterion: 'Array stores 3+ questions.' },
      { key: 'eval', title: 'Scoring Loop', description: 'Compare user answers accurately.', acceptance_criterion: 'Prints Correct/Wrong per question.' },
      { key: 'pct', title: 'Percentage Summary', description: 'Compute score percentage.', acceptance_criterion: 'Prints readable percentage.' },
    ],
  },
];
