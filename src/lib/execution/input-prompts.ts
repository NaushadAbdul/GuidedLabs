import type { SupportedLanguage } from '@/types/database';

/**
 * Detects input-reading calls in student code so the Lesson Workspace can prompt
 * for interactive stdin values before running in non-interactive Web Workers.
 */
export function detectInputPrompts(language: SupportedLanguage, code: string): string[] {
  if (!code.trim()) return [];

  if (language === 'python') {
    const prompts: string[] = [];
    const lines = code.split(/\r?\n/);
    for (const rawLine of lines) {
      const commentIdx = rawLine.indexOf('#');
      const line = commentIdx >= 0 ? rawLine.slice(0, commentIdx) : rawLine;
      const regex = /\binput\s*\(\s*(?:(["'])((?:\\.|(?!\1).)*)\1)?[^)]*\)/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(line)) !== null) {
        const promptText = (match[2] ?? '').trim();
        prompts.push(promptText || `Input #${prompts.length + 1}`);
      }
    }
    return prompts;
  }

  if (language === 'c' || language === 'cpp') {
    const prompts: string[] = [];
    const regex = /\b(scanf|fgets|gets|getchar)\s*\(|\bcin\s*>>/g;
    while (regex.exec(code) !== null) {
      prompts.push(`Input #${prompts.length + 1}`);
    }
    return prompts;
  }

  if (language === 'java') {
    const prompts: string[] = [];
    const regex = /\.\s*next(?:Line|Int|Double|Float|Long|Boolean)?\s*\(/g;
    while (regex.exec(code) !== null) {
      prompts.push(`Input #${prompts.length + 1}`);
    }
    return prompts;
  }

  return [];
}
