'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Terminal,
} from 'lucide-react';
import { AcademyLogo } from '@/components/brand/AcademyLogo';
import { CodeEditor } from '@/components/coding/CodeEditor';
import { CodeVisualizerPane } from '@/components/playground/CodeVisualizerPane';
import { useTheme } from '@/components/theme/ThemeProvider';
import { executeStudentCode, type ExtendedExecutionResult } from '@/lib/execution/runner';
import type { SupportedLanguage } from '@/types/database';

interface StarterSpec {
  id: SupportedLanguage;
  label: string;
  runnerType: 'browser' | 'remote';
  starter: string;
  example: string;
}

const LANGUAGE_SPECS: StarterSpec[] = [
  {
    id: 'python',
    label: 'Python 3',
    runnerType: 'browser',
    starter: `# Python 3 runs locally in a Pyodide WebAssembly Worker\nname = "Amrita Sai Student"\nscores = [85, 92, 78]\nfor i in range(1, 4):\n    print(f"Step {i}: Ready to code, {name}!")\n`,
    example: `def fibonacci(n):\n    a, b = 0, 1\n    seq = []\n    for _ in range(n):\n        seq.append(a)\n        a, b = b, a + b\n    return seq\n\nresult = fibonacci(8)\nprint("Fibonacci(8):", result)\n`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    runnerType: 'browser',
    starter: `// Executes in an isolated Web Worker\nconst tracks = ["Python", "Web Dev", "SQL", "AI Lab"];\nconsole.log("Tracks:", tracks.join(" -> "));\n`,
    example: `const scores = [78, 92, 85, 96];\nconst avg = scores.reduce((a, b) => a + b, 0) / scores.length;\nconsole.log("Average score:", avg.toFixed(1));\n`,
  },
  {
    id: 'html',
    label: 'HTML & CSS',
    runnerType: 'browser',
    starter: `<style>\n  body { font-family: system-ui; background: #0f172a; color: #f8fafc; padding: 24px; }\n  .badge { display: inline-block; padding: 6px 12px; border-radius: 999px; background: #6366f1; font-size: 12px; }\n</style>\n<main>\n  <span class="badge">Live Sandbox</span>\n  <h1>Hello Amrita Sai!</h1>\n  <p>Edit HTML and CSS on the left to preview and visualize the flowchart.</p>\n</main>\n`,
    example: `<style>\n  body { font-family: system-ui; background: #090d1a; color: #e2e8f0; padding: 24px; }\n  .grid { display: flex; gap: 12px; flex-wrap: wrap; }\n  .card { flex: 1 1 140px; padding: 16px; border-radius: 12px; background: #1e293b; border: 1px solid #334155; }\n</style>\n<section class="grid">\n  <div class="card"><strong>Python</strong><p>Algorithms & AI</p></div>\n  <div class="card"><strong>SQL</strong><p>Relational Data</p></div>\n  <div class="card"><strong>Web</strong><p>UI & APIs</p></div>\n</section>\n`,
  },
  {
    id: 'sql',
    label: 'SQL (SQLite)',
    runnerType: 'browser',
    starter: `-- Runs locally via SQLite WASM with seeded 'students' & 'courses' tables\nSELECT name, branch, year, xp\nFROM students\nWHERE year >= 1\nORDER BY xp DESC;\n`,
    example: `SELECT branch, COUNT(*) AS count, ROUND(AVG(xp), 1) AS avg_xp\nFROM students\nGROUP BY branch\nORDER BY avg_xp DESC;\n`,
  },
  {
    id: 'c',
    label: 'C',
    runnerType: 'remote',
    starter: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello from C!\\n");\n    return 0;\n}\n`,
    example: `#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) sum += i;\n    printf("Sum 1..5 = %d\\n", sum);\n    return 0;\n}\n`,
  },
  {
    id: 'cpp',
    label: 'C++',
    runnerType: 'remote',
    starter: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> v = {1, 2, 3};\n    std::cout << "Size: " << v.size() << "\\n";\n    return 0;\n}\n`,
    example: `#include <iostream>\n#include <algorithm>\n#include <vector>\n\nint main() {\n    std::vector<int> nums = {9, 3, 7, 1};\n    std::sort(nums.begin(), nums.end());\n    for (int n : nums) std::cout << n << " ";\n    return 0;\n}\n`,
  },
  {
    id: 'java',
    label: 'Java',
    runnerType: 'remote',
    starter: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}\n`,
    example: `public class Main {\n    public static void main(String[] args) {\n        int[] arr = {10, 20, 30};\n        int total = 0;\n        for (int x : arr) total += x;\n        System.out.println("Total: " + total);\n    }\n}\n`,
  },
];

export function PlaygroundClient({
  remoteRunnerConfigured,
  isAuthenticated,
}: {
  remoteRunnerConfigured: boolean;
  isAuthenticated: boolean;
}) {
  const { theme, toggleTheme } = useTheme();
  const [language, setLanguage] = useState<SupportedLanguage>('python');
  const [code, setCode] = useState(LANGUAGE_SPECS[0].starter);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExtendedExecutionResult | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);

  const activeSpec = LANGUAGE_SPECS.find((s) => s.id === language) ?? LANGUAGE_SPECS[0];
  const isUnavailableRemote = activeSpec.runnerType === 'remote' && !remoteRunnerConfigured;

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    const spec = LANGUAGE_SPECS.find((s) => s.id === nextLang)!;
    setLanguage(nextLang);
    setCode(spec.starter);
    setResult(null);
  };

  const handleRun = useCallback(async () => {
    setRunning(true);
    const exec = await executeStudentCode({ language, code });
    setResult(exec);
    setRunning(false);
  }, [language, code]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-bg-primary text-text-primary lg:h-screen lg:overflow-hidden">
      {/* Full-Screen IDE Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-secondary px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-3">
          <Link
            href={isAuthenticated ? '/dashboard' : '/'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Academy</span>
          </Link>
          <div className="flex items-center gap-2">
            <AcademyLogo size={26} showWordmark={false} />
            <h1 className="font-display text-sm font-bold leading-tight sm:text-base">
              Coding Terminal & Flowchart Visualizer
            </h1>
          </div>
        </div>

        {/* Language Selector */}
        <div className="flex flex-wrap items-center gap-1">
          {LANGUAGE_SPECS.map((spec) => {
            const unavailable = spec.runnerType === 'remote' && !remoteRunnerConfigured;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => handleLanguageChange(spec.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  language === spec.id
                    ? 'border-brand-indigo bg-indigo-500/20 text-indigo-300'
                    : 'border-border-subtle bg-bg-primary text-text-secondary hover:text-text-primary'
                }`}
              >
                {spec.label}
                {unavailable && <span className="ml-1 text-[9px] text-amber-400">• Unset</span>}
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCode(activeSpec.example)}
            className="rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary"
          >
            Example
          </button>
          <button
            type="button"
            onClick={() => setCode(activeSpec.starter)}
            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={running || isUnavailableRemote}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-indigo to-brand-violet px-3.5 py-1.5 text-xs font-semibold text-white shadow-glow disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            {running ? 'Running...' : 'Run Code'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {isUnavailableRemote && (
        <div className="flex shrink-0 items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>{activeSpec.label} Runner Unavailable:</strong>{' '}
            <code>CODE_EXECUTION_API_URL</code> is unset. Flowchart visualization still updates
            live, or switch to Python 3, JavaScript, HTML/CSS, or SQL for local execution.
          </span>
        </div>
      )}

      {/* Full-Screen Split Terminal (Left) + Dedicated Flowchart Visualization (Right) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT: Full-Height Coding Terminal & Output Console */}
        <section
          aria-label="Coding terminal"
          className="flex min-h-[520px] flex-col border-b border-border-subtle p-3 lg:col-span-7 lg:min-h-0 lg:border-b-0 lg:border-r"
        >
          <div className="min-h-[280px] flex-1">
            <CodeEditor
              language={language}
              value={code}
              onChange={setCode}
              onRunShortcut={isUnavailableRemote ? undefined : handleRun}
              highlightedLine={highlightedLine}
              height="100%"
            />
          </div>

          <div className="mt-3 flex h-48 shrink-0 flex-col rounded-xl border border-border-subtle bg-bg-secondary p-3 lg:h-52">
            <div className="flex shrink-0 items-center justify-between border-b border-border-subtle pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <Terminal className="h-3.5 w-3.5" />
                {language === 'html' ? 'Isolated Live Preview' : 'Terminal Output'}
              </span>
              {result && (
                <span className="font-mono text-[10px] text-text-muted">
                  {result.runner} • {result.durationMs}ms
                </span>
              )}
            </div>

            {language === 'html' ? (
              <iframe
                title="Playground HTML Preview"
                sandbox="allow-scripts"
                srcDoc={code}
                className="mt-2 w-full flex-1 rounded-lg border border-border-subtle bg-white"
              />
            ) : (
              <pre className="mt-2 flex-1 overflow-auto font-mono text-xs leading-6 text-text-primary">
                {!result
                  ? '$ Ready. Type your code above and press Run Code (Ctrl/Cmd + Enter).'
                  : result.stderr
                    ? `Error:\n${result.stderr}`
                    : result.stdout || '(Finished with no output)'}
              </pre>
            )}
          </div>
        </section>

        {/* RIGHT: Dedicated Flowchart Visualization Only */}
        <aside
          aria-label="Flowchart code visualization"
          className="flex min-h-[420px] flex-col bg-bg-secondary/50 p-3 lg:col-span-5 lg:min-h-0"
        >
          <CodeVisualizerPane
            language={language}
            code={code}
            execResult={result}
            onSelectLine={setHighlightedLine}
          />
        </aside>
      </div>
    </div>
  );
}
