import type { SupportedLanguage } from '@/types/database';

export const LANGUAGE_RUNTIME_BADGES: Record<SupportedLanguage, string> = {
  python: 'Python 3.12 · Built-in & PyPI libraries auto-loaded',
  javascript: 'JavaScript ES2023 · Instant browser sandbox',
  sql: 'SQLite WASM · In-browser relational SQL engine',
  html: 'HTML5 Sandbox · Live DOM preview',
  css: 'CSS3 Sandbox · Live style preview',
  c: 'GCC 15 · OnlineCompiler.io',
  cpp: 'G++ 15 · OnlineCompiler.io',
  java: 'OpenJDK 25 · OnlineCompiler.io (use "public class Main")',
};

interface ErrorHintRule {
  pattern: RegExp;
  hint: string;
}

const PYTHON_HINTS: ErrorHintRule[] = [
  {
    pattern: /EOFError:\s*EOF when reading a line/i,
    hint: 'Tip: Your program called input(), but no input was provided. Enter each input value on its own line in the Input (stdin) box below, then click Run Code again.',
  },
  {
    pattern: /ValueError:\s*invalid literal for int\(\)/i,
    hint: 'Tip: int() received empty text or non-digits. When using input(), enter numbers in Custom Input (stdin) — one per line.',
  },
  {
    pattern: /ValueError:\s*could not convert string to float/i,
    hint: 'Tip: float() received empty text or letters. Enter a valid decimal like 3.14 in Custom Input (stdin).',
  },
  {
    pattern: /ModuleNotFoundError:\s*No module named ['"]([^'"]+)['"]/i,
    hint: 'Tip: That module was not found in Pyodide or PyPI. Check the spelling (for example: math, random, numpy, pandas, sympy).',
  },
  {
    pattern: /IndentationError/i,
    hint: 'Tip: Python uses consistent indentation (4 spaces) for lines inside if, for, while, and def blocks.',
  },
  {
    pattern: /SyntaxError/i,
    hint: 'Tip: Check the marked line (or the line right above it) for a missing colon (:), unclosed quote, or unclosed parenthesis.',
  },
  {
    pattern: /NameError:\s*name ['"][^'"]+['"] is not defined/i,
    hint: 'Tip: Define the variable or import the module before using it, and check spelling and capitalization.',
  },
  {
    pattern: /TypeError/i,
    hint: 'Tip: Incompatible data types were mixed (such as adding a string and an integer). Convert with str(), int(), or float() first.',
  },
  {
    pattern: /ZeroDivisionError/i,
    hint: 'Tip: You cannot divide by 0. Make sure the divisor is non-zero before dividing.',
  },
  {
    pattern: /IndexError/i,
    hint: 'Tip: List index out of range — remember Python list indices start at 0 and end at len(items) - 1.',
  },
  {
    pattern: /KeyError/i,
    hint: 'Tip: That dictionary key does not exist. Use dict.get(key) if the key might be missing.',
  },
];

const C_CPP_HINTS: ErrorHintRule[] = [
  {
    pattern: /expected ['"]?;['"]?|expected expression before/i,
    hint: 'Tip: In C/C++, every statement must end with a semicolon (;), and braces { } must match.',
  },
  {
    pattern: /implicit declaration of function|was not declared in this scope|undeclared/i,
    hint: 'Tip: Include the required header at the top (e.g. #include <stdio.h>, #include <stdlib.h>, #include <math.h>) and declare variables with a type before use.',
  },
  {
    pattern: /undefined reference to [`']main[`']/i,
    hint: 'Tip: Every C/C++ program needs an entry point function: int main(void) { ... return 0; }.',
  },
  {
    pattern: /segmentation fault|SIGSEGV/i,
    hint: 'Tip: A pointer or array index went out of bounds. Check array sizes and pass &variable to scanf().',
  },
];

const JAVA_HINTS: ErrorHintRule[] = [
  {
    pattern: /NoSuchElementException/i,
    hint: 'Tip: Scanner tried to read input, but no stdin value was provided. Enter each input value on its own line in the Input (stdin) box and click Run Code again.',
  },
  {
    pattern: /class\s+\S+\s+is public, should be declared in a file named/i,
    hint: 'Tip: Name your top-level public class "Main" (public class Main { ... }) so the online Java runner compiles it cleanly.',
  },
  {
    pattern: /Main method not found/i,
    hint: 'Tip: Include public static void main(String[] args) inside class Main.',
  },
  {
    pattern: /';' expected/i,
    hint: 'Tip: Add a semicolon (;) at the end of the Java statement.',
  },
  {
    pattern: /cannot find symbol/i,
    hint: 'Tip: Check spelling/capitalization and make sure classes like Scanner are imported (import java.util.Scanner;).',
  },
];

const JS_HINTS: ErrorHintRule[] = [
  {
    pattern: /ReferenceError/i,
    hint: 'Tip: Declare variables with let or const before using them, and double-check spelling.',
  },
  {
    pattern: /SyntaxError/i,
    hint: 'Tip: Check for matching brackets { }, parentheses ( ), or unclosed string quotes.',
  },
  {
    pattern: /TypeError/i,
    hint: 'Tip: A variable is undefined, null, or not a function. Check its value with console.log() before calling it.',
  },
];

const SQL_HINTS: ErrorHintRule[] = [
  {
    pattern: /no such table/i,
    hint: 'Tip: Create the table first with CREATE TABLE ... or check the table name spelling.',
  },
  {
    pattern: /no such column/i,
    hint: 'Tip: Check column names in your SELECT / WHERE clause against the CREATE TABLE columns.',
  },
  {
    pattern: /syntax error/i,
    hint: 'Tip: Check SQL clause order (SELECT ... FROM ... WHERE ... GROUP BY ... ORDER BY ...) and commas.',
  },
];

function getRulesForLanguage(language: SupportedLanguage): ErrorHintRule[] {
  switch (language) {
    case 'python':
      return PYTHON_HINTS;
    case 'c':
    case 'cpp':
      return C_CPP_HINTS;
    case 'java':
      return JAVA_HINTS;
    case 'javascript':
      return JS_HINTS;
    case 'sql':
      return SQL_HINTS;
    default:
      return [];
  }
}

import {
  analyzeDiagnosticWithCodeSense,
  sanitizeDiagnosticText,
  type CodeSenseReport,
} from './codesense';

export function formatBeginnerError(
  language: SupportedLanguage,
  rawStderr: string,
  sourceCode?: string,
  assessmentMode?: boolean
): { cleanedStderr: string; friendlyHint?: string; codeSense?: CodeSenseReport | null } {
  const cleanedStderr = sanitizeDiagnosticText(rawStderr);
  if (!cleanedStderr) {
    return { cleanedStderr: '', codeSense: null };
  }

  const codeSense = analyzeDiagnosticWithCodeSense({
    language,
    rawStderr: cleanedStderr,
    sourceCode,
    assessmentMode,
  });

  const primary = codeSense?.errors[0];
  const rules = getRulesForLanguage(language);
  const matched = rules.find((r) => r.pattern.test(cleanedStderr));

  const friendlyHint = primary
    ? `${primary.title}: ${primary.levels.beginner.howToFix}`
    : matched?.hint;

  return {
    cleanedStderr,
    friendlyHint,
    codeSense,
  };
}
