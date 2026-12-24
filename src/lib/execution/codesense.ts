import type { ExerciseTestCase, SupportedLanguage } from '@/types/database';

export type CodeSenseCategory =
  | 'Syntax Errors'
  | 'Declaration Errors'
  | 'Type Errors'
  | 'Runtime Errors'
  | 'Input Errors'
  | 'Logical Errors'
  | 'Memory Errors'
  | 'Execution Errors'
  | 'Compilation Errors'
  | 'Warnings'
  | 'Unknown Errors';

export type CodeSenseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type CodeSenseSeverity = 'error' | 'warning' | 'logical';

export interface CodeSenseLevelContent {
  whatHappened: string;
  whyItHappened: string;
  howToFix: string;
}

export interface CodeSenseErrorEntry {
  id: string;
  category: CodeSenseCategory;
  secondaryCategories?: CodeSenseCategory[];
  severity: CodeSenseSeverity;
  title: string;
  location?: {
    line?: number;
    column?: number;
    label: string;
  };
  levels: Record<CodeSenseDifficulty, CodeSenseLevelContent>;
  suggestedCode?: string;
  alternativeHints?: string[];
  uncertaintyNote?: string;
  learningConcept: {
    name: string;
    summary: string;
    example?: string;
    reviewTopic: string;
  };
  technicalDetails: string;
  resolved?: boolean;
}

export interface CodeSenseReport {
  errors: CodeSenseErrorEntry[];
  rootErrorSummary?: string;
  groupedCascadingCount?: number;
  hasWarningsOnly: boolean;
}

export interface FailedTestEvidence {
  label: string;
  input: string;
  expected: string;
  actual: string;
  passed?: boolean;
}

interface ParsedDiagnosticChunk {
  line?: number;
  column?: number;
  severity: 'error' | 'warning';
  rawText: string;
  symbolName?: string;
}

interface RuleContext {
  language: SupportedLanguage;
  chunk: ParsedDiagnosticChunk;
  sourceCode: string;
  sourceLine?: string;
  previousLine?: string;
  nearbyIdentifier?: string;
  caseMismatchIdentifier?: string;
  unclosedDelimiter?: string;
  assessmentMode?: boolean;
}

interface DiagnosticRule {
  id: string;
  pattern: RegExp;
  languages?: SupportedLanguage[];
  build: (ctx: RuleContext) => Omit<CodeSenseErrorEntry, 'id' | 'technicalDetails' | 'severity'> & {
    severity?: CodeSenseSeverity;
  };
}

const SENSITIVE_PATTERNS: Array<[RegExp, string]> = [
  [/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]'],
  [/\b(?:AIza|AQ\.|sb_secret_|sk-)[A-Za-z0-9._-]{10,}/g, '[REDACTED_KEY]'],
  [/([A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD|PRIVATE_KEY)[A-Z0-9_]*)=([^\s]+)/gi, '$1=[REDACTED]'],
];

const TEMP_PATH_PATTERNS: Array<[RegExp, string]> = [
  [/[A-Za-z]:\\(?:Users|Windows|tmp|temp)[^\s:'"]*[\\/]([^\\/:\s'"]+)/gi, '$1'],
  [/\/(?:tmp|var\/folders|home\/runner|app|workspace|sandbox)[^\s:'"]*\/([^/:\s'"]+)/gi, '$1'],
  [/File "<exec>"/g, 'File "main.py"'],
];

export function sanitizeDiagnosticText(raw: string): string {
  let clean = String(raw || '').trim();
  for (const [pattern, replacement] of SENSITIVE_PATTERNS) {
    clean = clean.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of TEMP_PATH_PATTERNS) {
    clean = clean.replace(pattern, replacement);
  }
  return clean;
}

function getSourceLines(sourceCode: string): string[] {
  return sourceCode ? sourceCode.replace(/\r\n/g, '\n').split('\n') : [];
}

function formatLocation(line?: number, column?: number): CodeSenseErrorEntry['location'] {
  if (!line || line < 1) return undefined;
  const label = column && column > 0 ? `Line ${line}, Column ${column}` : `Line ${line}`;
  return { line, column: column && column > 0 ? column : undefined, label };
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 4;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function extractDeclaredIdentifiers(language: SupportedLanguage, sourceCode: string): string[] {
  if (!sourceCode) return [];
  const found = new Set<string>();

  if (language === 'python' || language === 'javascript') {
    const patterns = [
      /(?:^|\n)\s*(?:let|const|var|def|function|class)?\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?:=|\()/g,
      /\bfor\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\b/g,
      /\bimport\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    ];
    for (const re of patterns) {
      let m: RegExpExecArray | null;
      while ((m = re.exec(sourceCode)) !== null) {
        if (m[1] && m[1].length >= 2) found.add(m[1]);
      }
    }
  } else if (language === 'c' || language === 'cpp' || language === 'java') {
    const declRe =
      /\b(?:int|long(?:\s+long)?|double|float|char|short|boolean|bool|String|void|auto)\s+(?:\*\s*)?([A-Za-z_][A-Za-z0-9_]*)/g;
    let m: RegExpExecArray | null;
    while ((m = declRe.exec(sourceCode)) !== null) {
      if (m[1] && m[1].length >= 2) found.add(m[1]);
    }
  }

  return Array.from(found);
}

function findIdentifierSuggestion(
  symbol: string | undefined,
  declared: string[]
): { caseMismatch?: string; nearMatch?: string } {
  if (!symbol || declared.length === 0) return {};
  const lower = symbol.toLowerCase();
  const caseMatch = declared.find((id) => id !== symbol && id.toLowerCase() === lower);
  if (caseMatch) return { caseMismatch: caseMatch };

  let best: string | undefined;
  let bestDist = 3;
  for (const id of declared) {
    if (id === symbol) continue;
    const dist = levenshtein(lower, id.toLowerCase());
    if (dist <= 2 && dist < bestDist) {
      bestDist = dist;
      best = id;
    }
  }
  return best ? { nearMatch: best } : {};
}

function detectUnclosedDelimiter(sourceCode: string): string | undefined {
  if (!sourceCode) return undefined;
  const pairs: Record<string, string> = { '(': ')', '{': '}', '[': ']' };
  const closing = new Set([')', '}', ']']);
  const stack: string[] = [];
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < sourceCode.length; i++) {
    const ch = sourceCode[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (!inDouble && ch === "'") {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && ch === '"') {
      inDouble = !inDouble;
      continue;
    }
    if (inSingle || inDouble) continue;

    if (pairs[ch]) stack.push(ch);
    else if (closing.has(ch)) {
      const top = stack[stack.length - 1];
      if (top && pairs[top] === ch) stack.pop();
    }
  }
  const unclosed = stack.pop();
  return unclosed ? `${unclosed} (missing closing ${pairs[unclosed]})` : undefined;
}

function extractSymbolFromDiagnostic(text: string): string | undefined {
  const patterns = [
    /name ['"]([^'"]+)['"] is not defined/i,
    /[`']([^'`]+)['"]\s+(?:undeclared|was not declared in this scope)/i,
    /implicit declaration of function [`']([^'`]+)['`]/i,
    /cannot find symbol[\s\S]{0,120}?symbol:\s*(?:variable|method|class)\s+([A-Za-z_][A-Za-z0-9_]*)/i,
    /ReferenceError:\s*([A-Za-z_$][A-Za-z0-9_$]*)\s+is not defined/i,
    /No module named ['"]([^'"]+)['"]/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) return m[1];
  }
  return undefined;
}

function parseDiagnosticChunks(
  language: SupportedLanguage,
  cleanedStderr: string,
  totalSourceLines: number
): ParsedDiagnosticChunk[] {
  if (!cleanedStderr) return [];
  const lines = cleanedStderr.split(/\r?\n/);
  const chunks: ParsedDiagnosticChunk[] = [];

  const clampLine = (rawLine: number | undefined): number | undefined => {
    if (!rawLine || rawLine < 1) return undefined;
    if (totalSourceLines > 0 && rawLine > totalSourceLines) return undefined;
    return rawLine;
  };

  if (language === 'c' || language === 'cpp' || language === 'java') {
    const headerRe =
      /(?:^|\s)[^\s:]+\.(?:c|cpp|cc|cxx|h|hpp|java):(\d+):(?:(\d+):)?\s*(fatal error|error|warning|note)?/i;
    let current: { line?: number; column?: number; severity: 'error' | 'warning'; lines: string[] } | null = null;

    for (const rawLine of lines) {
      const m = rawLine.match(headerRe);
      const kind = m?.[3]?.toLowerCase();
      if (m && kind !== 'note') {
        if (current) {
          const text = current.lines.join('\n').trim();
          chunks.push({
            line: clampLine(current.line),
            column: current.column,
            severity: current.severity,
            rawText: text,
            symbolName: extractSymbolFromDiagnostic(text),
          });
        }
        current = {
          line: Number(m[1]),
          column: m[2] ? Number(m[2]) : undefined,
          severity: kind === 'warning' ? 'warning' : 'error',
          lines: [rawLine],
        };
      } else if (current) {
        current.lines.push(rawLine);
      } else if (rawLine.trim()) {
        current = { severity: 'error', lines: [rawLine] };
      }
    }
    if (current) {
      const text = current.lines.join('\n').trim();
      chunks.push({
        line: clampLine(current.line),
        column: current.column,
        severity: current.severity,
        rawText: text,
        symbolName: extractSymbolFromDiagnostic(text),
      });
    }
    if (chunks.length > 0) return chunks;
  }

  // Python, JS, SQL, or single runtime stacktrace
  let detectedLine: number | undefined;
  let detectedColumn: number | undefined;

  if (language === 'python') {
    const pyLines = Array.from(cleanedStderr.matchAll(/File "[^"]+", line (\d+)/g));
    const last = pyLines[pyLines.length - 1];
    if (last?.[1]) detectedLine = clampLine(Number(last[1]));
    const caretLine = lines.find((l) => /^\s*\^+\s*$/.test(l));
    if (caretLine) detectedColumn = caretLine.indexOf('^') + 1;
  } else if (language === 'javascript') {
    const jsMatch = cleanedStderr.match(/(?:line |:)(\d+)(?::(\d+))?/i);
    if (jsMatch?.[1]) {
      detectedLine = clampLine(Number(jsMatch[1]));
      detectedColumn = jsMatch[2] ? Number(jsMatch[2]) : undefined;
    }
  } else if (language === 'java') {
    const stackMatch = cleanedStderr.match(/\(\w+\.java:(\d+)\)/);
    if (stackMatch?.[1]) detectedLine = clampLine(Number(stackMatch[1]));
  }

  return [
    {
      line: detectedLine,
      column: detectedColumn,
      severity: /\bwarning\b/i.test(cleanedStderr) && !/\berror\b/i.test(cleanedStderr) ? 'warning' : 'error',
      rawText: cleanedStderr,
      symbolName: extractSymbolFromDiagnostic(cleanedStderr),
    },
  ];
}

function getRequiredHeaderForSymbol(lang: SupportedLanguage, symbol?: string): string | null {
  if (!symbol) return null;
  if (lang === 'c') {
    if (/^(printf|scanf|fgets|puts|putchar|getchar)$/.test(symbol)) return '#include <stdio.h>';
    if (/^(strlen|strcpy|strcat|strcmp|memset|memcpy)$/.test(symbol)) return '#include <string.h>';
    if (/^(sqrt|pow|fabs|ceil|floor|round)$/.test(symbol)) return '#include <math.h>';
    if (/^(malloc|calloc|free|atoi|abs|exit)$/.test(symbol)) return '#include <stdlib.h>';
    if (/^(isalpha|isdigit|tolower|toupper|isspace)$/.test(symbol)) return '#include <ctype.h>';
  }
  if (lang === 'cpp') {
    if (/^(cout|cin|endl)$/.test(symbol)) return '#include <iostream>';
    if (/^(vector)$/.test(symbol)) return '#include <vector>';
    if (/^(string)$/.test(symbol)) return '#include <string>';
    if (/^(sort|min|max)$/.test(symbol)) return '#include <algorithm>';
    if (/^(sqrt|pow|abs)$/.test(symbol)) return '#include <cmath>';
  }
  if (lang === 'java') {
    if (/^(Scanner|Arrays|List|ArrayList|Set|HashSet|Map|HashMap|Locale)$/.test(symbol)) {
      return 'import java.util.*;';
    }
  }
  return null;
}

const RULES: DiagnosticRule[] = [
  // Execution / Service unavailable (Section 3: Execution Errors)
  {
    id: 'exec-timeout-or-service',
    pattern: /timed out|timeout|Remote execution service unavailable|Network error|Execution stopped/i,
    build: ({ chunk }) => {
      const isTimeout = /timed out|timeout/i.test(chunk.rawText);
      const isStopped = /Execution stopped/i.test(chunk.rawText);
      return {
        category: 'Execution Errors',
        title: isTimeout
          ? 'Program Timed Out'
          : isStopped
            ? 'Execution Stopped'
            : 'Execution Service Unavailable',
        levels: {
          beginner: {
            whatHappened: isTimeout
              ? 'Your program took too long to finish and was stopped automatically.'
              : isStopped
                ? 'You stopped the program before it finished running.'
                : 'The code runner could not complete your request right now.',
            whyItHappened: isTimeout
              ? 'A `while` or `for` loop may be repeating forever (an infinite loop), or the program is waiting for input that never arrived.'
              : isStopped
                ? 'Execution was manually cancelled.'
                : 'There may be a temporary connection or runner issue.',
            howToFix: isTimeout
              ? 'Check every loop condition (`while`, `for`) to make sure the loop variable moves closer to stopping each step, and verify input values if your code reads input.'
              : 'Click Run Code again in a moment.',
          },
          intermediate: {
            whatHappened: isTimeout ? 'Execution exceeded the maximum allowed runtime limit.' : 'Execution aborted before completion.',
            whyItHappened: isTimeout
              ? 'Possible non-terminating loop condition or blocking stdin read.'
              : 'Transport or user cancellation interrupted execution.',
            howToFix: isTimeout
              ? 'Verify termination conditions on iterative/recursive paths and confirm required stdin lines exist.'
              : 'Retry execution cleanly.',
          },
          advanced: {
            whatHappened: isTimeout ? 'Process terminated due to execution timeout.' : 'Execution halted prior to exit code.',
            whyItHappened: isTimeout ? 'Possible infinite loop, un-bounded recursion, or blocking I/O wait.' : 'Runner request aborted or unavailable.',
            howToFix: isTimeout ? 'Inspect loop invariants, recursion base cases, and stdin buffering.' : 'Check runtime connectivity and retry.',
          },
        },
        learningConcept: {
          name: 'Loop Termination & Execution Bounds',
          summary: 'Every loop needs a clear stopping rule so the program finishes in finite steps.',
          reviewTopic: 'Loop invariants and base cases',
        },
      };
    },
  },

  // Python Input Errors
  {
    id: 'py-eof-input',
    languages: ['python'],
    pattern: /EOFError:\s*EOF when reading a line/i,
    build: () => ({
      category: 'Input Errors',
      secondaryCategories: ['Runtime Errors'],
      title: 'Missing Program Input (EOFError)',
      levels: {
        beginner: {
          whatHappened: 'Your code tried to read input with `input()`, but no input was typed or provided.',
          whyItHappened: 'When `input()` reaches the end of available input without receiving a line, Python stops with an `EOFError`.',
          howToFix: 'Provide each required input value in the terminal (or Custom Input box — one per line) and run your code again.',
        },
        intermediate: {
          whatHappened: '`input()` encountered End-Of-File (EOF) with no line available to read.',
          whyItHappened: 'More `input()` calls were executed than input lines supplied on stdin.',
          howToFix: 'Ensure stdin contains a line for every `input()` call or guard reads inside a loop.',
        },
        advanced: {
          whatHappened: 'Unfulfilled stdin read raised `EOFError` on `input()`.',
          whyItHappened: 'Standard input stream closed before supplying expected tokens/lines.',
          howToFix: 'Match stdin line count to sequential `input()` calls or read via `sys.stdin` safely.',
        },
      },
      learningConcept: {
        name: 'Standard Input (stdin)',
        summary: '`input()` pauses and reads one line of text from standard input each time it is called.',
        example: 'name = input("Enter name: ")',
        reviewTopic: 'Interactive input() vs Custom Input (stdin)',
      },
    }),
  },
  {
    id: 'py-int-float-parse',
    languages: ['python'],
    pattern: /ValueError:\s*(?:invalid literal for int\(\)|could not convert string to float)/i,
    build: ({ chunk }) => {
      const isFloat = /float/i.test(chunk.rawText);
      const fn = isFloat ? 'float()' : 'int()';
      return {
        category: 'Input Errors',
        secondaryCategories: ['Type Errors'],
        title: `Cannot Convert Input Text Using ${fn}`,
        levels: {
          beginner: {
            whatHappened: `${fn} tried to turn text into a number, but the text was empty or contained non-number characters.`,
            whyItHappened: `Either an input was left blank, letters/spaces were entered instead of digits, or two numbers on one line were passed to ${fn} without \`.split()\`.`,
            howToFix: `Enter valid numbers in Custom Input (stdin), or use \`map(${isFloat ? 'float' : 'int'}, input().split())\` when reading space-separated numbers on one line.`,
          },
          intermediate: {
            whatHappened: `${fn} failed to parse the provided string value.`,
            whyItHappened: `String contains whitespace-separated values, alphabetic characters, or empty string.`,
            howToFix: `Verify input format matches single-value vs space-separated tokens (\`.split()\`).`,
          },
          advanced: {
            whatHappened: `\`ValueError\` raised inside ${fn} conversion.`,
            whyItHappened: `Malformed numeric literal on stdin or unsplit multi-token input line.`,
            howToFix: `Validate token splitting and strip extraneous whitespace before parsing.`,
          },
        },
        learningConcept: {
          name: 'Type Conversion & Parsing',
          summary: '`input()` always returns text (`str`). Converting text to numbers requires matching input formatting.',
          example: 'a, b = map(int, input().split())',
          reviewTopic: 'int(), float(), and input().split()',
        },
      };
    },
  },

  // Python IndentationError
  {
    id: 'py-indentation',
    languages: ['python'],
    pattern: /IndentationError|TabError/i,
    build: ({ sourceLine }) => ({
      category: 'Syntax Errors',
      title: 'Inconsistent Indentation (Spacing)',
      levels: {
        beginner: {
          whatHappened: 'Python found spaces or tabs at the start of a line that do not line up properly.',
          whyItHappened: 'Python uses indentation (leading spaces) to know which lines belong inside `if`, `else`, `for`, `while`, or `def` blocks. Too few spaces, extra spaces, or mixing tabs and spaces triggers this error.',
          howToFix: sourceLine
            ? `Align the line \`${sourceLine.trim()}\` cleanly using 4 spaces per block level (never mix tabs and spaces).`
            : 'Indent every line inside a block by exactly 4 spaces, and do not add extra spaces at the start of top-level lines.',
        },
        intermediate: {
          whatHappened: 'Block indentation level does not match Python nesting rules or mixes tabs and spaces.',
          whyItHappened: 'Missing indent after `:` header, unexpected extra indent, or inconsistent whitespace.',
          howToFix: 'Normalize block indentation to 4 spaces per nesting level cleanly.',
        },
        advanced: {
          whatHappened: 'Parser rejected token stream due to invalid `INDENT`/`DEDENT` or mixed tabs (`TabError`).',
          whyItHappened: 'Leading whitespace violates PEP 8 block alignment rules.',
          howToFix: 'Ensure uniform 4-space indentation matching the enclosing suite.',
        },
      },
      learningConcept: {
        name: 'Python Code Blocks & Indentation',
        summary: 'Unlike C or Java that use `{ }`, Python groups statements strictly by equal leading spaces after `:`.',
        example: 'if x > 0:\n    print("Positive")',
        reviewTopic: 'Code blocks and consistent 4-space indentation',
      },
    }),
  },

  // Java Input Errors
  {
    id: 'java-scanner-input',
    languages: ['java'],
    pattern: /NoSuchElementException|InputMismatchException/i,
    build: ({ chunk }) => {
      const mismatch = /InputMismatchException/i.test(chunk.rawText);
      return {
        category: 'Input Errors',
        secondaryCategories: ['Runtime Errors'],
        title: mismatch ? 'Input Type Does Not Match Scanner Method' : 'Scanner Ran Out of Input',
        levels: {
          beginner: {
            whatHappened: mismatch
              ? '`Scanner` expected one kind of data (like an integer), but received text or another format.'
              : '`Scanner` tried to read an input value, but there was no more input provided.',
            whyItHappened: mismatch
              ? 'For example, calling `sc.nextInt()` when the input has letters or a decimal point causes a mismatch.'
              : 'Every `sc.nextInt()`, `sc.next()`, or `sc.nextLine()` call requires a matching value in stdin.',
            howToFix: mismatch
              ? 'Make sure the input values match what your `Scanner` method expects, and watch out for leftover newlines when mixing `nextInt()` and `nextLine()`.'
              : 'Provide enough input values in the terminal or Custom Input (stdin) before clicking Run Code.',
          },
          intermediate: {
            whatHappened: mismatch ? '`InputMismatchException` thrown by `java.util.Scanner`.' : '`NoSuchElementException` thrown while reading from `System.in`.',
            whyItHappened: mismatch ? 'Next token cannot be parsed as requested primitive type.' : 'Stdin stream exhausted prior to read.',
            howToFix: mismatch ? 'Verify stdin token format or read line-based with `nextLine()`.' : 'Supply all expected inputs on stdin or guard with `hasNext*()`.',
          },
          advanced: {
            whatHappened: mismatch ? '`java.util.InputMismatchException` during token conversion.' : '`java.util.NoSuchElementException` from empty `Scanner` buffer.',
            whyItHappened: mismatch ? 'Token regex failed target type grammar.' : 'EOF reached on `System.in`.',
            howToFix: mismatch ? 'Use `Integer.parseInt(sc.nextLine().trim())` for predictable line framing.' : 'Guard reads with `sc.hasNext()` / `sc.hasNextLine()`.',
          },
        },
        learningConcept: {
          name: 'Java Scanner & Standard Input',
          summary: '`Scanner` reads tokens from `System.in`. Matching data types and newlines keeps input reliable.',
          example: 'int n = sc.nextInt();',
          reviewTopic: 'Java Scanner input methods',
        },
      };
    },
  },

  // Java Public Class Name Rule
  {
    id: 'java-public-class-main',
    languages: ['java'],
    pattern: /class\s+(\S+)\s+is public, should be declared in a file named/i,
    build: ({ chunk, sourceCode, assessmentMode }) => {
      const m = chunk.rawText.match(/class\s+(\S+)\s+is public/i);
      const clsName = m?.[1] || 'YourClass';
      const suggested =
        !assessmentMode && sourceCode.includes(`public class ${clsName}`)
          ? sourceCode.replace(`public class ${clsName}`, 'public class Main')
          : undefined;
      return {
        category: 'Compilation Errors',
        title: `Public Java Class "${clsName}" Must Be Named "Main"`,
        levels: {
          beginner: {
            whatHappened: `You named your public class \`${clsName}\`, but the online Java compiler saves and runs the file as \`Main.java\`.`,
            whyItHappened: 'In Java, a `public class` must always have the exact same name as its `.java` file.',
            howToFix: `Rename \`public class ${clsName}\` to \`public class Main\` (or remove \`public\` and keep \`class Main\` as your entry class).`,
          },
          intermediate: {
            whatHappened: `Public class \`${clsName}\` conflicts with filename \`Main.java\`.`,
            whyItHappened: 'Java compiler requires public top-level class name to match source file basename.',
            howToFix: `Change \`public class ${clsName}\` to \`public class Main\`.`,
          },
          advanced: {
            whatHappened: `\`javac\` rejected top-level public class \`${clsName}\` in \`Main.java\`.`,
            whyItHappened: 'JLS §7.6 requires public top-level type identifiers to match compilation unit filename.',
            howToFix: 'Rename top-level public class declaration to `Main`.',
          },
        },
        suggestedCode: suggested,
        learningConcept: {
          name: 'Java File & Class Naming Rule',
          summary: 'In Java, `public class Foo` must live in `Foo.java`. Here the runner compiles `Main.java`, so use `public class Main`.',
          example: 'public class Main {\n    public static void main(String[] args) {\n    }\n}',
          reviewTopic: 'Java class structure and main entry point',
        },
      };
    },
  },

  // C / C++ Missing main()
  {
    id: 'c-missing-main',
    languages: ['c', 'cpp'],
    pattern: /undefined reference to [`']main[`']/i,
    build: () => ({
      category: 'Compilation Errors',
      title: 'Missing main() Entry Point',
      levels: {
        beginner: {
          whatHappened: 'The compiler could not find the starting function `main()` in your program.',
          whyItHappened: 'Every runnable C or C++ program must have a `main()` function so the computer knows where execution begins.',
          howToFix: 'Add `int main(void) { ... return 0; }` (C) or `int main() { ... return 0; }` (C++) to your code.',
        },
        intermediate: {
          whatHappened: 'Linker failed with undefined reference to `main`.',
          whyItHappened: 'No `main` symbol was defined in the compiled translation unit.',
          howToFix: 'Define `int main(void)` returning `0`.',
        },
        advanced: {
          whatHappened: 'CRT startup could not resolve symbol `main` during linking (`ld`).',
          whyItHappened: 'Missing program entry function definition or misspelled `main`.',
          howToFix: 'Provide valid `int main(void)` / `int main(int argc, char **argv)` definition.',
        },
      },
      learningConcept: {
        name: 'Program Entry Point (main)',
        summary: 'Execution in C and C++ always starts inside `main()`.',
        example: '#include <stdio.h>\nint main(void) {\n    return 0;\n}',
        reviewTopic: 'Structure of a C/C++ program',
      },
    }),
  },

  // Missing Semicolon (C, C++, Java)
  {
    id: 'missing-semicolon',
    languages: ['c', 'cpp', 'java'],
    pattern: /expected ['"]?;['"]?|';' expected/i,
    build: ({ sourceLine, previousLine, chunk, assessmentMode }) => {
      const targetLine =
        previousLine && previousLine.trim() && !/[;{}]$/.test(previousLine.trim()) && !previousLine.trim().startsWith('#') && !previousLine.trim().startsWith('//')
          ? previousLine
          : sourceLine && !/[;{}]$/.test(sourceLine.trim())
            ? sourceLine
            : undefined;
      const suggested =
        !assessmentMode && targetLine && !/[;{}]$/.test(targetLine.trimEnd())
          ? `${targetLine.replace(/\s+$/, '')};`
          : undefined;
      return {
        category: 'Syntax Errors',
        secondaryCategories: ['Compilation Errors'],
        title: 'Missing Semicolon (;)',
        levels: {
          beginner: {
            whatHappened: 'A statement is missing a semicolon (`;`) at the end.',
            whyItHappened:
              'Languages like C, C++, and Java use `;` like a period at the end of an instruction. Sometimes the compiler notices the missing `;` only when it reaches the start of the next line.',
            howToFix: targetLine
              ? `Check the end of \`${targetLine.trim()}\` (and the line just before line ${chunk.line ?? 'marked'}) and add \`;\`.`
              : 'Add `;` at the end of the incomplete statement (often on the line right above the reported line).',
          },
          intermediate: {
            whatHappened: 'Compiler expected a `;` statement terminator.',
            whyItHappened: 'Missing `;` before closing brace, `return`, or subsequent statement.',
            howToFix: 'Terminate the statement above or at the indicated location with `;`.',
          },
          advanced: {
            whatHappened: 'Syntax error: missing `;` delimiter before token.',
            whyItHappened: 'Statement/declaration grammar production lacked terminating semicolon.',
            howToFix: 'Inspect token boundary at reported line/previous line and terminate declaration/expression cleanly.',
          },
        },
        suggestedCode: suggested,
        learningConcept: {
          name: 'Statement Terminators (;)',
          summary: 'In C, C++, and Java, `;` marks where one statement ends so the compiler can read statements unambiguously.',
          example: 'int x = 10;\nprintf("%d\\n", x);',
          reviewTopic: 'Basic C/C++/Java statement syntax',
        },
      };
    },
  },

  // Undeclared / Undefined Variables, Functions, Modules
  {
    id: 'undeclared-or-undefined-symbol',
    pattern:
      /NameError:\s*name ['"][^'"]+['"] is not defined|was not declared in this scope|implicit declaration of function|undeclared \(first use|cannot find symbol|ReferenceError:/i,
    build: ({ language, chunk, caseMismatchIdentifier, nearbyIdentifier, sourceCode, assessmentMode }) => {
      const symbol = chunk.symbolName;
      const requiredHeader = getRequiredHeaderForSymbol(language, symbol);
      const isCaseOrTypo = Boolean(caseMismatchIdentifier || nearbyIdentifier);

      const category: CodeSenseCategory =
        language === 'python' || language === 'javascript' ? 'Runtime Errors' : 'Declaration Errors';
      const secondary: CodeSenseCategory[] =
        language === 'c' || language === 'cpp' || language === 'java'
          ? ['Compilation Errors']
          : ['Declaration Errors'];

      const whatHappened = symbol
        ? `The program used \`${symbol}\`, which has not been defined or imported yet.`
        : 'An identifier or function was used without being declared or imported first.';

      let whyItHappened =
        'Variables, functions, and library utilities must be created (or imported/included) before the line that uses them.';
      let howToFix =
        'Check the spelling and capitalization, or define/import the identifier above where it is used.';
      let suggested: string | undefined;

      if (caseMismatchIdentifier && symbol) {
        whyItHappened = `You defined \`${caseMismatchIdentifier}\`, but wrote \`${symbol}\` with different uppercase/lowercase letters. Programming languages treat uppercase and lowercase as completely different names.`;
        howToFix = `Change \`${symbol}\` to \`${caseMismatchIdentifier}\` so the spelling matches exactly.`;
        if (!assessmentMode) suggested = `Use \`${caseMismatchIdentifier}\` instead of \`${symbol}\``;
      } else if (nearbyIdentifier && symbol) {
        whyItHappened = `\`${symbol}\` was not declared, which looks very similar to \`${nearbyIdentifier}\` already in your code.`;
        howToFix = `Check whether \`${symbol}\` is a spelling typo for \`${nearbyIdentifier}\`, or declare \`${symbol}\` if it is meant to be a new variable.`;
      } else if (requiredHeader && symbol) {
        whyItHappened = `\`${symbol}\` belongs to standard library \`${requiredHeader}\`, which is missing from the top of your file.`;
        howToFix = `Add \`${requiredHeader}\` at the very top of your file.`;
        if (!assessmentMode) suggested = `${requiredHeader}\n// ... rest of your code`;
      } else if (language === 'python' && symbol && !sourceCode.includes(symbol + ' =')) {
        howToFix = `Assign a value to \`${symbol}\` before using it (e.g., \`${symbol} = 0\`), or import its module if it is a library function.`;
      }

      return {
        category,
        secondaryCategories: secondary,
        title: isCaseOrTypo && symbol
          ? `Possible Spelling / Case Mismatch: "${symbol}"`
          : requiredHeader && symbol
            ? `Missing Header / Import for "${symbol}"`
            : symbol
              ? `Undefined Name "${symbol}"`
              : 'Undefined Variable or Function',
        levels: {
          beginner: { whatHappened, whyItHappened, howToFix },
          intermediate: {
            whatHappened: symbol ? `Symbol \`${symbol}\` could not be resolved.` : whatHappened,
            whyItHappened: requiredHeader
              ? `Standard symbol \`${symbol}\` requires \`${requiredHeader}\`.`
              : isCaseOrTypo
                ? `Declared identifier \`${caseMismatchIdentifier || nearbyIdentifier}\` differs in case or spelling.`
                : 'Identifier not found in current lexical scope.',
            howToFix,
          },
          advanced: {
            whatHappened: symbol ? `Unresolved identifier \`${symbol}\` in ${language.toUpperCase()} lookup.` : 'Symbol resolution failure.',
            whyItHappened: requiredHeader
              ? `Missing translation unit header/import (\`${requiredHeader}\`).`
              : 'Identifier absent from symbol table or enclosing scope.',
            howToFix,
          },
        },
        suggestedCode: suggested,
        uncertaintyNote: !caseMismatchIdentifier && nearbyIdentifier
          ? `Possible typo detected: \`${nearbyIdentifier}\` is similar to \`${symbol}\`, though you may also have intended to declare a new variable.`
          : undefined,
        learningConcept: {
          name: requiredHeader ? 'Headers & Imports' : 'Variable Scope & Case Sensitivity',
          summary: requiredHeader
            ? 'Library functions live in modules/headers that must be loaded at the top before calling them.'
            : 'Every identifier must be declared before use, and names like `total` and `Total` are distinct.',
          example: requiredHeader || 'count = 0\nprint(count)',
          reviewTopic: requiredHeader ? 'Standard library imports' : 'Declarations, scope, and naming',
        },
      };
    },
  },

  // Python SyntaxError (general) + C/Java Delimiter / Syntax errors
  {
    id: 'general-syntax-error',
    pattern: /SyntaxError|syntax error|expected [`'"]?[)}\]][`'"]?|unterminated|unexpected EOF|illegal start of expression|reached end of file while parsing/i,
    build: ({ language, unclosedDelimiter, sourceLine }) => {
      const hasDelim = Boolean(unclosedDelimiter);
      return {
        category: 'Syntax Errors',
        title: hasDelim ? 'Unclosed Bracket, Brace, or Parenthesis' : 'Invalid Code Syntax',
        levels: {
          beginner: {
            whatHappened: hasDelim
              ? `There appears to be an unclosed symbol in your code: ${unclosedDelimiter}.`
              : 'The computer found code arranged in a way it does not understand.',
            whyItHappened: hasDelim
              ? 'Opening brackets `(`, `{`, `[` always need a matching closing `)`, `}`, `]` in the right place.'
              : language === 'python'
                ? 'Common causes in Python are a missing colon `:` after `if`/`for`/`while`/`def`, an unclosed quote `"..."`, or typing `=` instead of `==` inside a condition.'
                : language === 'sql'
                  ? 'SQL commands must follow clause order (`SELECT ... FROM ... WHERE ...`) with commas between columns and quotes around text values.'
                  : 'Check for missing brackets, quotes, commas, or misplaced keywords near this line.',
            howToFix: hasDelim
              ? `Match every opening symbol with its closing pair (${unclosedDelimiter}), especially around line ${sourceLine ? `\`${sourceLine.trim()}\`` : 'indicated above'}.`
              : 'Inspect the highlighted line and the line directly above it carefully for missing punctuation (`:`, `;`, `,`, quotes, or parentheses).',
          },
          intermediate: {
            whatHappened: hasDelim ? `Delimiter mismatch: ${unclosedDelimiter}.` : 'Grammar/syntax check failed while parsing.',
            whyItHappened: hasDelim
              ? 'Opening delimiter lacks a balanced closing delimiter before block/statement end.'
              : 'Malformed expression, missing separator, or unclosed string literal.',
            howToFix: hasDelim ? `Close \`${unclosedDelimiter}\` cleanly.` : 'Check punctuation and expression grammar at or directly before the marked line.',
          },
          advanced: {
            whatHappened: hasDelim ? `Unbalanced delimiter (${unclosedDelimiter}) broke parser state.` : 'Parser syntax error at reported token.',
            whyItHappened: 'Source violates target language context-free grammar rules.',
            howToFix: 'Balance parentheses/braces/quotes and inspect the token immediately preceding the error line.',
          },
        },
        learningConcept: {
          name: 'Language Grammar & Balanced Delimiters',
          summary: 'Code structures like strings, function calls, and blocks rely on paired symbols and exact separators.',
          reviewTopic: `${language.toUpperCase()} syntax fundamentals`,
        },
      };
    },
  },

  // Zero Division
  {
    id: 'zero-division',
    pattern: /ZeroDivisionError|ArithmeticException:\s*\/\s*by zero|division by zero/i,
    build: ({ chunk }) => {
      const isWarning = chunk.severity === 'warning';
      return {
        category: isWarning ? 'Warnings' : 'Runtime Errors',
        secondaryCategories: isWarning ? ['Logical Errors'] : undefined,
        severity: isWarning ? 'warning' : 'error',
        title: 'Division or Modulo by Zero',
        levels: {
          beginner: {
            whatHappened: 'Your program tried to divide (or take `%` remainder) by `0`.',
            whyItHappened: 'In math and programming, dividing any number by zero is undefined, so the program stops.',
            howToFix: 'Check the divisor with an `if` statement before dividing (for example: `if divisor == 0: ...`) to handle zero safely.',
          },
          intermediate: {
            whatHappened: 'Zero divisor encountered in `/` or `%` operation.',
            whyItHappened: 'Denominator evaluated to `0` at runtime without a guard condition.',
            howToFix: 'Add an explicit guard checking `divisor != 0` before computing the quotient or remainder.',
          },
          advanced: {
            whatHappened: 'Arithmetic exception caused by integer division/modulo with divisor `0`.',
            whyItHappened: 'Denominator reached zero along current execution path.',
            howToFix: 'Enforce pre-condition `denom != 0` or handle zero-denominator edge cases explicitly.',
          },
        },
        learningConcept: {
          name: 'Defensive Input & Divisor Validation',
          summary: 'Always check boundary values like `0` before performing division or modulo.',
          example: 'if b != 0:\n    print(a / b)',
          reviewTopic: 'Edge cases & conditional guards',
        },
      };
    },
  },

  // Out of Bounds / Memory Errors
  {
    id: 'index-memory-error',
    pattern: /IndexError|ArrayIndexOutOfBoundsException|StringIndexOutOfBoundsException|Segmentation fault|SIGSEGV|NullPointerException|KeyError/i,
    build: ({ chunk }) => {
      const raw = chunk.rawText;
      const isSegfault = /Segmentation fault|SIGSEGV/i.test(raw);
      const isNull = /NullPointerException/i.test(raw);
      const isKey = /KeyError/i.test(raw);
      return {
        category: isSegfault ? 'Memory Errors' : 'Runtime Errors',
        secondaryCategories: isSegfault ? ['Runtime Errors'] : undefined,
        title: isSegfault
          ? 'Invalid Memory Access (Segmentation Fault)'
          : isNull
            ? 'Used an Uninitialized / Null Object (NullPointerException)'
            : isKey
              ? 'Missing Dictionary Key (KeyError)'
              : 'Index Out of Bounds',
        levels: {
          beginner: {
            whatHappened: isSegfault
              ? 'Your C/C++ program tried to read or write memory outside what it owns.'
              : isNull
                ? 'Your code called a method on an object variable that currently holds `null` (nothing).'
                : isKey
                  ? 'Your code looked up a key in a dictionary that is not inside it.'
                  : 'Your code tried to access a list, array, or string position that does not exist.',
            whyItHappened: isSegfault
              ? 'Common causes: accessing an array past its size, forgetting `&` in `scanf("%d", &x)`, or reading through a `NULL` / uninitialized pointer.'
              : isNull
                ? 'The variable was declared, or returned `null`, before being assigned a real object.'
                : isKey
                  ? 'Using `my_dict[key]` fails if `key` is missing.'
                  : 'Arrays and strings of length `N` only have valid indices from `0` up to `N - 1` (not `N`).',
            howToFix: isSegfault
              ? 'Check all array loop limits (`i < n`, not `i <= n`), ensure `scanf` passes `&variable` for numbers, and verify pointers before dereferencing.'
              : isNull
                ? 'Check that the variable is initialized with `new ...` or add `if (obj != null)` before using it.'
                : isKey
                  ? 'Use `my_dict.get(key)` or check `if key in my_dict:` before looking it up.'
                  : 'Ensure your index stays strictly between `0` and `length - 1` (check for `i < n` vs `i <= n`).',
          },
          intermediate: {
            whatHappened: isSegfault ? 'SIGSEGV invalid memory address dereference.' : isNull ? 'Null reference dereferenced.' : isKey ? 'Dictionary lookup missed key.' : 'Collection/string bounds exceeded.',
            whyItHappened: isSegfault
              ? 'Out-of-bounds array write, dangling/null pointer, or missing address-of `&` in `scanf`.'
              : isKey
                ? 'Subscript access on absent key.'
                : 'Off-by-one loop bound (`<= length`) or negative index where disallowed.',
            howToFix: isSegfault
              ? 'Audit pointer validity, `scanf` arguments, and array index bounds.'
              : 'Verify valid index range `0 .. len - 1` or use `.get()` / null guards.',
          },
          advanced: {
            whatHappened: isSegfault ? 'Hardware memory protection fault (SIGSEGV).' : `Runtime exception: ${raw.split('\n')[0]}`,
            whyItHappened: isSegfault ? 'Invalid virtual address dereference or stack/heap buffer overrun.' : 'Invalid index/key/null dereference at runtime.',
            howToFix: isSegfault ? 'Inspect pointer lifetimes, buffer bounds, and format specifier argument pointers.' : 'Add bounds/existence invariants prior to access.',
          },
        },
        learningConcept: {
          name: isSegfault ? 'Pointers & Memory Bounds' : '0-Based Indexing',
          summary: isSegfault
            ? 'In C/C++, arrays and pointers do not automatically check bounds; staying within allocated memory is critical.'
            : 'In almost every programming language, an item count of `n` means valid positions are `0` through `n - 1`.',
          reviewTopic: isSegfault ? 'C arrays, pointers, and scanf(&var)' : 'Loop bounds and 0-based indexing',
        },
      };
    },
  },

  // Type Errors
  {
    id: 'type-mismatch',
    pattern: /TypeError|incompatible types|invalid operands to binary|cannot convert|conversion from/i,
    build: () => ({
      category: 'Type Errors',
      title: 'Incompatible Data Types Mixed Together',
      levels: {
        beginner: {
          whatHappened: 'Your code tried to combine or pass two incompatible data types (such as text and a number, or calling something that is not a function).',
          whyItHappened: 'Operations require matching types — for instance, adding a string `"5"` directly to integer `2` without converting first, or calling a number as if it were a function.',
          howToFix: 'Check the variable types on this line and convert values explicitly (`str(...)`, `int(...)`, or matching declared C/Java types) before combining them.',
        },
        intermediate: {
          whatHappened: 'Type mismatch in expression, assignment, or function call.',
          whyItHappened: 'Operands or arguments do not match expected types or callable protocol.',
          howToFix: 'Align types via explicit casting/conversion or check parameter order.',
        },
        advanced: {
          whatHappened: 'Static/dynamic type check failed on incompatible operands or invocation.',
          whyItHappened: 'Value type violates operator or signature constraints.',
          howToFix: 'Inspect operand types and function signatures at the flagged location.',
        },
      },
      learningConcept: {
        name: 'Data Types & Type Safety',
        summary: 'Numbers (`int`, `float`) and text (`str`, `String`) store data differently and cannot always be mixed directly.',
        example: 'age = 20\nprint("Age: " + str(age))',
        reviewTopic: 'Primitive types and explicit conversions',
      },
    }),
  },

  // Compiler Warnings (Section 3 Rule 4: Do NOT classify warnings as errors!)
  {
    id: 'compiler-warning',
    pattern: /\bwarning:/i,
    build: ({ chunk }) => ({
      category: 'Warnings',
      severity: 'warning',
      title: 'Compiler Warning (Code May Still Compile)',
      levels: {
        beginner: {
          whatHappened: 'The compiler noticed something suspicious that might cause unexpected results, even if it is only a warning.',
          whyItHappened: 'Common reasons include an unused variable, mismatched `printf`/`scanf` format specifiers (like `%d` for `long long`), or missing a `return` statement.',
          howToFix: 'Read the warning line carefully and fix it so your program behaves reliably in all cases.',
        },
        intermediate: {
          whatHappened: 'Compiler emitted a non-fatal diagnostic warning.',
          whyItHappened: 'Possible format specifier mismatch, unused variable, implicit conversion, or non-void missing return.',
          howToFix: 'Resolve the flagged line to prevent subtle runtime bugs.',
        },
        advanced: {
          whatHappened: `Compiler warning raised${chunk.line ? ` at line ${chunk.line}` : ''}.`,
          whyItHappened: 'Diagnostic detected potentially unsafe or non-portable construct.',
          howToFix: 'Address the underlying type/format/control-flow issue cleanly.',
        },
      },
      learningConcept: {
        name: 'Compiler Warnings vs Errors',
        summary: 'Errors stop compilation, while warnings highlight risky code you should still clean up.',
        reviewTopic: 'Clean compiler diagnostics & format specifiers',
      },
    }),
  },

  // SQL Errors
  {
    id: 'sql-errors',
    languages: ['sql'],
    pattern: /no such table|no such column|UNIQUE constraint failed|ambiguous column/i,
    build: ({ chunk }) => {
      const raw = chunk.rawText;
      const missingTable = /no such table/i.test(raw);
      const missingCol = /no such column/i.test(raw);
      const dupKey = /UNIQUE constraint/i.test(raw);
      return {
        category: missingTable || missingCol ? 'Declaration Errors' : 'Runtime Errors',
        title: missingTable
          ? 'SQL Table Not Found'
          : missingCol
            ? 'SQL Column Not Found'
            : dupKey
              ? 'Duplicate Unique Value in SQL'
              : 'Ambiguous SQL Column',
        levels: {
          beginner: {
            whatHappened: missingTable
              ? 'Your SQL query names a table that does not exist yet.'
              : missingCol
                ? 'Your SQL query names a column that does not exist in the table.'
                : dupKey
                  ? 'You tried to insert a duplicate value into a `PRIMARY KEY` or `UNIQUE` column.'
                  : 'Two tables in your `JOIN` share a column name, so SQL does not know which one you mean.',
            whyItHappened: missingTable
              ? 'Either `CREATE TABLE` was not run first or the table name was misspelled.'
              : missingCol
                ? 'Check the spelling of the column name, or make sure text values use single quotes `\'text\'` (double quotes can be treated as a column name in SQLite!).'
                : dupKey
                  ? 'Unique columns require every row to hold a distinct value.'
                  : 'Both joined tables contain a column with the same name.',
            howToFix: missingTable
              ? 'Create the table first or check table name spelling.'
              : missingCol
                ? 'Verify column names against your `CREATE TABLE` statement, and wrap text literals in single quotes `\'...\'`.'
                : dupKey
                  ? 'Use a different unique ID/key value.'
                  : 'Prefix the column with its table name (for example `students.name`).',
          },
          intermediate: {
            whatHappened: raw.split('\n')[0],
            whyItHappened: missingCol
              ? 'Unknown identifier in query or unquoted/double-quoted string literal.'
              : 'Schema mismatch or constraint violation.',
            howToFix: 'Verify schema identifiers, quote string literals with single quotes, or qualify joined columns.',
          },
          advanced: {
            whatHappened: `SQLite execution failed: ${raw.split('\n')[0]}`,
            whyItHappened: 'Schema catalog lookup or constraint check failed.',
            howToFix: 'Align identifiers with table DDL definitions and qualify ambiguous attributes.',
          },
        },
        learningConcept: {
          name: 'SQL Schema & Quotes',
          summary: 'In SQL, table and column names must match `CREATE TABLE`, and text values use single quotes (`\'Alice\'`).',
          reviewTopic: 'SQL schema & single-quote strings',
        },
      };
    },
  },
];

function buildFallbackEntry(
  language: SupportedLanguage,
  chunk: ParsedDiagnosticChunk
): CodeSenseErrorEntry {
  const isWarning = chunk.severity === 'warning';
  return {
    id: 'cs-unknown',
    category: isWarning ? 'Warnings' : 'Unknown Errors',
    severity: isWarning ? 'warning' : 'error',
    title: isWarning ? 'Compiler Notice / Warning' : 'Unclassified Program Error',
    location: formatLocation(chunk.line, chunk.column),
    levels: {
      beginner: {
        whatHappened: isWarning
          ? 'The compiler shared a warning message about part of your code.'
          : 'Your program stopped with an error that does not match a common beginner pattern.',
        whyItHappened:
          'We could not confirm the exact single root cause automatically from this diagnostic message alone.',
        howToFix: chunk.line
          ? `Look closely at Line ${chunk.line} (and the line just above it), read the Technical Details below, and test small changes step by step.`
          : 'Read the Technical Details below carefully, check recent edits, and test a smaller part of your code.',
      },
      intermediate: {
        whatHappened: `${language.toUpperCase()} reported a diagnostic that did not match a specific rule.`,
        whyItHappened: 'Cause could not be deterministically narrowed down from stderr alone.',
        howToFix: 'Inspect the original diagnostic under Technical Details alongside the surrounding lines.',
      },
      advanced: {
        whatHappened: 'Unmatched diagnostic emitted by compiler/runtime.',
        whyItHappened: 'Preserved verbatim diagnostic for manual inspection.',
        howToFix: 'Review full diagnostic details and surrounding source context.',
      },
    },
    uncertaintyNote:
      'Exact root cause could not be determined automatically — original compiler output is preserved below so nothing is guessed.',
    learningConcept: {
      name: 'Reading Error Traces Step by Step',
      summary: 'When an unfamiliar message appears, checking the reported line number and recent edits narrows down the issue quickly.',
      reviewTopic: 'Incremental debugging',
    },
    technicalDetails: chunk.rawText,
    resolved: false,
  };
}

export function analyzeDiagnosticWithCodeSense(params: {
  language: SupportedLanguage;
  rawStderr: string;
  sourceCode?: string;
  assessmentMode?: boolean;
}): CodeSenseReport | null {
  const cleanedStderr = sanitizeDiagnosticText(params.rawStderr);
  if (!cleanedStderr) return null;

  const sourceCode = params.sourceCode || '';
  const sourceLines = getSourceLines(sourceCode);
  const declared = extractDeclaredIdentifiers(params.language, sourceCode);
  const unclosedDelimiter = detectUnclosedDelimiter(sourceCode);

  const chunks = parseDiagnosticChunks(params.language, cleanedStderr, sourceLines.length);
  const entries: CodeSenseErrorEntry[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const lineIdx = chunk.line ? chunk.line - 1 : -1;
    const sourceLine = lineIdx >= 0 && lineIdx < sourceLines.length ? sourceLines[lineIdx] : undefined;
    const previousLine = lineIdx > 0 && lineIdx - 1 < sourceLines.length ? sourceLines[lineIdx - 1] : undefined;
    const suggestion = findIdentifierSuggestion(chunk.symbolName, declared);

    const matchedRule = RULES.find(
      (r) =>
        (!r.languages || r.languages.includes(params.language)) &&
        r.pattern.test(chunk.rawText)
    );

    let entry: CodeSenseErrorEntry;
    if (matchedRule) {
      const built = matchedRule.build({
        language: params.language,
        chunk,
        sourceCode,
        sourceLine,
        previousLine,
        caseMismatchIdentifier: suggestion.caseMismatch,
        nearbyIdentifier: suggestion.nearMatch,
        unclosedDelimiter,
        assessmentMode: params.assessmentMode,
      });
      const severity: CodeSenseSeverity =
        built.severity ?? (chunk.severity === 'warning' ? 'warning' : 'error');
      entry = {
        id: `cs-${i + 1}-${matchedRule.id}`,
        ...built,
        severity,
        category: severity === 'warning' && built.category !== 'Warnings' ? 'Warnings' : built.category,
        location: built.location ?? formatLocation(chunk.line, chunk.column),
        technicalDetails: chunk.rawText,
        resolved: false,
      };
    } else {
      entry = {
        ...buildFallbackEntry(params.language, chunk),
        id: `cs-${i + 1}-unknown`,
      };
    }

    // Deduplicate identical root entries (Section 7 Rule 3 & 4)
    const dedupKey = `${entry.category}|${entry.title}|${entry.location?.line ?? 'x'}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    entries.push(entry);
  }

  // Prioritize critical errors BEFORE warnings (Section 7 Rule 1)
  entries.sort((a, b) => {
    const rank = (s: CodeSenseSeverity) => (s === 'error' ? 0 : s === 'logical' ? 1 : 2);
    return rank(a.severity) - rank(b.severity);
  });

  // Group cascading secondary compiler messages when > 3 errors occur cleanly (keep top 5 concise)
  const totalCount = entries.length;
  const visible = entries.slice(0, 5);
  const groupedCascadingCount = totalCount > visible.length ? totalCount - visible.length : 0;

  return {
    errors: visible,
    rootErrorSummary: visible[0]?.title,
    groupedCascadingCount: groupedCascadingCount > 0 ? groupedCascadingCount : undefined,
    hasWarningsOnly: visible.length > 0 && visible.every((e) => e.severity === 'warning'),
  };
}

export function buildLogicalErrorReport(params: {
  language: SupportedLanguage;
  failedTests: FailedTestEvidence[];
  passedCount: number;
  totalCount: number;
  assessmentMode?: boolean;
}): CodeSenseReport | null {
  const { language, failedTests, passedCount, totalCount, assessmentMode } = params;
  if (failedTests.length === 0) return null;

  const first = failedTests[0];
  const expectedTrim = first.expected.trim();
  const actualTrim = first.actual.trim();
  const caseOnlyMismatch =
    expectedTrim.length > 0 &&
    expectedTrim.toLowerCase() === actualTrim.toLowerCase() &&
    expectedTrim !== actualTrim;

  const emptyOutput = actualTrim.length === 0;
  const whitespaceOrFormatting =
    !caseOnlyMismatch &&
    expectedTrim.replace(/\s+/g, '') === actualTrim.replace(/\s+/g, '');

  let whyBeginner =
    'Your code ran without crashing, so the syntax is valid — however, its logic or output format differed from what the test case expects.';
  let fixBeginner =
    'Trace your variables step by step on the failing input and compare your printed output against the expected output.';

  if (emptyOutput) {
    whyBeginner = 'Your program finished running cleanly, but did not print anything.';
    fixBeginner = 'Make sure your final answer is printed cleanly with the required output statement (e.g., `print`, `printf`, or `System.out.println`).';
  } else if (caseOnlyMismatch) {
    whyBeginner = 'Your logic produced the right word(s), but the uppercase/lowercase capitalization does not match exactly.';
    fixBeginner = assessmentMode
      ? 'Check the required capitalization in the problem description carefully.'
      : `Match the exact capitalization expected (\`${expectedTrim}\` vs your \`${actualTrim}\`).`;
  } else if (whitespaceOrFormatting) {
    whyBeginner = 'The values look right, but extra/missing spaces or line breaks changed the output formatting.';
    fixBeginner = 'Check spaces between values and newlines between lines carefully.';
  }

  const comparisonSnippet = assessmentMode
    ? `Failed ${failedTests.length} of ${totalCount} test checks (${passedCount}/${totalCount} passed). Review edge cases for test "${first.label}".`
    : [
        `Test: ${first.label}`,
        first.input ? `Input: ${first.input}` : null,
        `Expected Output: ${expectedTrim || '(empty)'}`,
        `Your Output: ${actualTrim || '(empty)'}`,
      ]
        .filter(Boolean)
        .join('\n');

  const entry: CodeSenseErrorEntry = {
    id: 'cs-logical-1',
    category: 'Logical Errors',
    severity: 'logical',
    title: emptyOutput
      ? 'Program Produced No Output'
      : caseOnlyMismatch
        ? 'Output Capitalization Mismatch'
        : whitespaceOrFormatting
          ? 'Output Spacing or Line-Break Mismatch'
          : `Output Did Not Match Test Case (${passedCount}/${totalCount} Passed)`,
    levels: {
      beginner: {
        whatHappened: `Your ${language.toUpperCase()} code compiled and ran cleanly, but failed ${failedTests.length} of ${totalCount} test cases.`,
        whyItHappened: whyBeginner,
        howToFix: fixBeginner,
      },
      intermediate: {
        whatHappened: `Runtime succeeded with 0 compiler/runtime errors, but ${failedTests.length}/${totalCount} assertions failed.`,
        whyItHappened: emptyOutput
          ? 'No stdout emitted during execution.'
          : caseOnlyMismatch
            ? 'Character casing mismatch between stdout and expected output.'
            : whitespaceOrFormatting
              ? 'Whitespace/newline formatting mismatch.'
              : 'Branch condition, loop boundary, or formula output differs from test specification.',
        howToFix: 'Dry-run the failing input and inspect edge cases (0, negatives, boundaries, formatting).',
      },
      advanced: {
        whatHappened: `Logical verification failed: ${passedCount}/${totalCount} test cases passed.`,
        whyItHappened: `Assertion delta on test "${first.label}" with clean exit status.`,
        howToFix: 'Compare computed state transitions against problem invariants and boundary conditions.',
      },
    },
    uncertaintyNote:
      !emptyOutput && !caseOnlyMismatch && !whitespaceOrFormatting
        ? 'Possible causes include an off-by-one loop bound (`<` vs `<=`), integer vs floating division, or an unhandled edge case.'
        : undefined,
    learningConcept: {
      name: 'Logical Errors vs Compiler Errors',
      summary: 'A program can have zero syntax errors and still produce wrong results if the step-by-step logic or boundary check is slightly off.',
      reviewTopic: 'Tracing edge cases and output formatting',
    },
    technicalDetails: comparisonSnippet,
    resolved: false,
  };

  return {
    errors: [entry],
    rootErrorSummary: entry.title,
    hasWarningsOnly: false,
  };
}

export function formatCodeSenseForTests(
  language: SupportedLanguage,
  testCases: ExerciseTestCase[],
  actualStdout: string,
  passedResults?: Array<{ label: string; passed: boolean; expected?: string; actual?: string }>,
  assessmentMode?: boolean
): CodeSenseReport | null {
  if (!passedResults || passedResults.every((r) => r.passed)) return null;
  const failed: FailedTestEvidence[] = passedResults
    .map((r, idx) => ({ r, tc: testCases[idx] }))
    .filter(({ r }) => !r.passed)
    .map(({ r, tc }) => ({
      label: r.label,
      input: tc?.input_data ?? '',
      expected: r.expected ?? tc?.expected_output ?? '',
      actual: r.actual ?? actualStdout,
    }));
  return buildLogicalErrorReport({
    language,
    failedTests: failed,
    passedCount: passedResults.filter((r) => r.passed).length,
    totalCount: passedResults.length,
    assessmentMode,
  });
}
