import type { SupportedLanguage } from '@/types/database';

export type VisualStepKind =
  | 'variable'
  | 'loop'
  | 'condition'
  | 'function'
  | 'output'
  | 'query'
  | 'markup'
  | 'import'
  | 'statement';

export interface VisualStep {
  id: string;
  lineNumber: number;
  kind: VisualStepKind;
  codeLine: string;
  title: string;
  shortLabel: string;
  explanation: string;
  indentLevel: number;
  inLoop?: boolean;
  inBranch?: boolean;
}

export interface VisualVariable {
  name: string;
  kind: 'scalar' | 'list' | 'object' | 'function';
  valuePreview: string;
  lineNumber: number;
}

export interface CodeVisualizationModel {
  language: SupportedLanguage;
  summary: string;
  steps: VisualStep[];
  variables: VisualVariable[];
  sqlStages?: { clause: string; detail: string }[];
  htmlNodes?: { tag: string; lineNumber: number; depth: number; preview: string }[];
}

export function analyzeCodeForVisualization(
  language: SupportedLanguage,
  code: string
): CodeVisualizationModel {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const steps: VisualStep[] = [];
  const variables: VisualVariable[] = [];
  const sqlStages: { clause: string; detail: string }[] = [];
  const htmlNodes: { tag: string; lineNumber: number; depth: number; preview: string }[] = [];

  if (language === 'html' || language === 'css') {
    let depth = 0;
    rawLines.forEach((raw, idx) => {
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('<!--')) return;
      const lineNumber = idx + 1;

      const closingOnly = /^<\/([a-zA-Z0-9-]+)>/.test(trimmed);
      if (closingOnly) {
        depth = Math.max(0, depth - 1);
        return;
      }

      const openMatch = trimmed.match(/^<([a-zA-Z0-9-]+)([^>]*)>/);
      if (openMatch) {
        const tag = openMatch[1].toLowerCase();
        const selfClosing =
          trimmed.endsWith('/>') ||
          trimmed.includes(`</${tag}>`) ||
          ['meta', 'link', 'br', 'hr', 'img', 'input'].includes(tag);
        const textPreview = trimmed.replace(/<[^>]+>/g, '').trim();

        htmlNodes.push({
          tag,
          lineNumber,
          depth,
          preview: textPreview || (tag === 'style' ? 'CSS styling rules' : `<${tag}> element`),
        });

        steps.push({
          id: `step-${lineNumber}`,
          lineNumber,
          kind: 'markup',
          codeLine: trimmed,
          title: `Render <${tag}> element`,
          shortLabel: `<${tag}>`,
          explanation: describeHtmlTag(tag, textPreview),
          indentLevel: depth,
        });

        if (!selfClosing) depth += 1;
      } else if (trimmed.includes('{') || trimmed.includes(':')) {
        steps.push({
          id: `step-${lineNumber}`,
          lineNumber,
          kind: 'markup',
          codeLine: trimmed,
          title: 'Apply CSS Rule',
          shortLabel: trimmed.slice(0, 26),
          explanation: `Styles visual appearance: ${trimmed}`,
          indentLevel: 1,
        });
      }
    });

    return {
      language,
      summary:
        htmlNodes.length > 0
          ? `Builds a webpage layout with ${htmlNodes.length} HTML element(s) rendered safely inside an isolated sandbox.`
          : 'Write HTML tags or CSS styles on the left to see the live page structure tree here.',
      steps,
      variables,
      htmlNodes,
    };
  }

  if (language === 'sql') {
    rawLines.forEach((raw, idx) => {
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('--')) return;
      const lineNumber = idx + 1;
      const upper = trimmed.toUpperCase();

      const clauseMatch = upper.match(
        /^(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|INSERT INTO|CREATE TABLE|CREATE TEMP TABLE|JOIN|INNER JOIN|LEFT JOIN)/
      );
      const clause = clauseMatch ? clauseMatch[1] : 'SQL';
      sqlStages.push({ clause, detail: trimmed });

      steps.push({
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'query',
        codeLine: trimmed,
        title: `${clause} Clause`,
        shortLabel: `${clause}: ${trimmed.replace(new RegExp(`^${clause}\\s*`, 'i'), '').slice(0, 24)}`,
        explanation: describeSqlLine(clause, trimmed),
        indentLevel: 0,
      });
    });

    return {
      language,
      summary:
        sqlStages.length > 0
          ? `Executes a ${sqlStages.length}-step SQL query pipeline against the local SQLite database.`
          : 'Write a SQL query on the left to visualize each execution clause (FROM → WHERE → GROUP BY → SELECT).',
      steps,
      variables,
      sqlStages,
    };
  }

  // Imperative languages: Python, JavaScript, C, C++, Java
  let activeLoopIndent: number | null = null;
  let activeBranchIndent: number | null = null;

  rawLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('//') ||
      trimmed === '{' ||
      trimmed === '}'
    ) {
      return;
    }

    const lineNumber = idx + 1;
    const indentSpaces = raw.length - raw.trimStart().length;
    const indentLevel = Math.min(4, Math.floor(indentSpaces / 2));

    if (activeLoopIndent !== null && indentLevel <= activeLoopIndent) {
      activeLoopIndent = null;
    }
    if (activeBranchIndent !== null && indentLevel <= activeBranchIndent) {
      activeBranchIndent = null;
    }

    const analyzed = analyzeImperativeLine(language, trimmed, lineNumber, indentLevel);
    analyzed.step.inLoop = activeLoopIndent !== null;
    analyzed.step.inBranch = activeBranchIndent !== null;

    if (analyzed.step.kind === 'loop') {
      activeLoopIndent = indentLevel;
    } else if (analyzed.step.kind === 'condition') {
      activeBranchIndent = indentLevel;
    }

    steps.push(analyzed.step);
    if (analyzed.variable) {
      const existingIdx = variables.findIndex((v) => v.name === analyzed.variable!.name);
      if (existingIdx >= 0) {
        variables[existingIdx] = analyzed.variable;
      } else {
        variables.push(analyzed.variable);
      }
    }
  });

  const fnCount = variables.filter((v) => v.kind === 'function').length;
  const varCount = variables.filter((v) => v.kind !== 'function').length;
  const loopCount = steps.filter((s) => s.kind === 'loop').length;
  const outCount = steps.filter((s) => s.kind === 'output').length;

  const summary =
    steps.length === 0
      ? 'Start typing code in the terminal on the left to see a live visual breakdown.'
      : `Your ${language.toUpperCase()} program defines ${varCount} variable(s), ${fnCount} function(s), ${loopCount} loop(s), and ${outCount} output statement(s) across ${steps.length} execution step(s).`;

  return {
    language,
    summary,
    steps,
    variables,
  };
}

function analyzeImperativeLine(
  language: SupportedLanguage,
  trimmed: string,
  lineNumber: number,
  indentLevel: number
): { step: VisualStep; variable?: VisualVariable } {
  // Imports / Includes
  if (/^(import |from .+ import |#include )/.test(trimmed)) {
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'import',
        codeLine: trimmed,
        title: 'Load Library / Module',
        shortLabel: trimmed.slice(0, 28),
        explanation: `Brings external helper functions or standard library tools into scope (${trimmed}).`,
        indentLevel,
      },
    };
  }

  // Function definitions
  const pyDef = trimmed.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)/);
  const jsFn = trimmed.match(/^(?:async\s+)?function\s+([a-zA-Z_$][\w$]*)\s*\(([^)]*)\)/);
  const cJavaFn = trimmed.match(
    /^(?:public\s+static\s+|static\s+)?(?:void|int|double|float|String|bool|boolean)\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*\{?$/
  );

  if (pyDef || jsFn || cJavaFn) {
    const fnName = (pyDef || jsFn || cJavaFn)![1];
    const params = (pyDef || jsFn || cJavaFn)![2].trim() || 'no parameters';
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'function',
        codeLine: trimmed,
        title: `Define Function "${fnName}"`,
        shortLabel: `fn ${fnName}(${params === 'no parameters' ? '' : params})`,
        explanation: `Creates a reusable function named "${fnName}" accepting (${params}). Code inside runs only when called.`,
        indentLevel,
      },
      variable: {
        name: fnName,
        kind: 'function',
        valuePreview: `(${params})`,
        lineNumber,
      },
    };
  }

  // Return statements
  if (/^return\b/.test(trimmed)) {
    const expr = trimmed.replace(/^return\s*/, '').replace(/;$/, '') || 'None';
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'function',
        codeLine: trimmed,
        title: 'Return Result',
        shortLabel: `return ${expr.slice(0, 22)}`,
        explanation: `Exits the current function and sends back the value: ${expr}.`,
        indentLevel,
      },
    };
  }

  // Loops
  const pyFor = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+):$/);
  const cFor = trimmed.match(/^for\s*\(([^)]+)\)/);
  const whileLoop = trimmed.match(/^while\s+(.+?)(?::|\{)?$/);
  if (pyFor) {
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'loop',
        codeLine: trimmed,
        title: `Loop over ${pyFor[2]}`,
        shortLabel: `for ${pyFor[1]} in ${pyFor[2].slice(0, 18)}`,
        explanation: `Repeats the indented block once for each item in ${pyFor[2]}, storing the current item in "${pyFor[1]}".`,
        indentLevel,
      },
    };
  }
  if (cFor) {
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'loop',
        codeLine: trimmed,
        title: 'For Loop Cycle',
        shortLabel: `for (${cFor[1].slice(0, 22)})`,
        explanation: `Repeats the loop body controlled by (${cFor[1]}).`,
        indentLevel,
      },
    };
  }
  if (whileLoop) {
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'loop',
        codeLine: trimmed,
        title: 'While Loop',
        shortLabel: `while ${whileLoop[1].slice(0, 20)}`,
        explanation: `Keeps repeating as long as the condition (${whileLoop[1]}) stays true.`,
        indentLevel,
      },
    };
  }

  // Conditionals
  if (/^(if|elif|else if|else)\b/.test(trimmed)) {
    const isElse = /^else\b/.test(trimmed);
    const condText = trimmed.replace(/^(elif|else if|if)\s*/, '').replace(/[:{]\s*$/, '');
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'condition',
        codeLine: trimmed,
        title: isElse ? 'Fallback Branch (else)' : 'Decision Branch',
        shortLabel: isElse ? 'else (fallback)' : `${condText.slice(0, 22)} ?`,
        explanation: isElse
          ? 'Runs only if all previous if/elif conditions evaluated to false.'
          : `Checks condition "${condText}" and runs this block only when true.`,
        indentLevel,
      },
    };
  }

  // Print / Output statements
  if (
    /^(print\(|console\.(log|info|warn|error)\(|printf\(|std::cout|System\.out\.print)/.test(
      trimmed
    )
  ) {
    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'output',
        codeLine: trimmed,
        title: 'Print to Console',
        shortLabel: trimmed.slice(0, 28),
        explanation: `Evaluates the expression and displays the result in the output console (${language}).`,
        indentLevel,
      },
    };
  }

  // Variable assignments
  const jsAssign = trimmed.match(/^(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*(.+?);?$/);
  const pyAssign = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*(?!=)(.+)$/);
  const typedAssign = trimmed.match(
    /^(?:int|double|float|String|char|bool|boolean|std::vector<[^>]+>)\s+([a-zA-Z_]\w*)\s*=\s*(.+?);?$/
  );
  const match = jsAssign || pyAssign || typedAssign;
  if (match) {
    const name = match[1];
    const rhs = match[2].replace(/;$/, '').trim();
    const kind: VisualVariable['kind'] =
      rhs.startsWith('[') || (rhs.startsWith('{') && !rhs.includes(':'))
        ? 'list'
        : rhs.startsWith('{')
          ? 'object'
          : rhs.includes('=>')
            ? 'function'
            : 'scalar';

    return {
      step: {
        id: `step-${lineNumber}`,
        lineNumber,
        kind: 'variable',
        codeLine: trimmed,
        title: `Store "${name}"`,
        shortLabel: `${name} = ${rhs.slice(0, 20)}`,
        explanation: `Evaluates ${rhs} and saves it into variable "${name}" in memory.`,
        indentLevel,
      },
      variable: {
        name,
        kind,
        valuePreview: rhs,
        lineNumber,
      },
    };
  }

  return {
    step: {
      id: `step-${lineNumber}`,
      lineNumber,
      kind: 'statement',
      codeLine: trimmed,
      title: 'Execute Statement',
      shortLabel: trimmed.slice(0, 28),
      explanation: `Runs instruction: ${trimmed}`,
      indentLevel,
    },
  };
}

function describeHtmlTag(tag: string, textPreview: string): string {
  const map: Record<string, string> = {
    main: 'Defines the primary unique landmark content of the page.',
    section: 'Groups related content into a thematic section.',
    article: 'Represents an independent, self-contained card or post.',
    h1: 'Main top-level heading for screen readers and visual hierarchy.',
    h2: 'Section sub-heading.',
    p: 'Displays a readable paragraph of text.',
    button: 'Creates an interactive clickable button.',
    style: 'Defines CSS styling rules applied to HTML elements.',
    div: 'Generic container used for layout styling.',
    span: 'Inline text/badge wrapper.',
  };
  const base = map[tag] ?? `Renders a <${tag}> HTML element.`;
  return textPreview ? `${base} Text: "${textPreview}".` : base;
}

function describeSqlLine(clause: string, line: string): string {
  switch (clause) {
    case 'SELECT':
      return `Picks which columns or computed expressions appear in the output table (${line}).`;
    case 'FROM':
      return `Loads rows from the source table (${line}).`;
    case 'WHERE':
      return `Filters rows, keeping only records matching the condition (${line}).`;
    case 'GROUP BY':
      return `Combines rows sharing identical values into summary groups.`;
    case 'ORDER BY':
      return `Sorts the final result rows ascending or descending.`;
    case 'INSERT INTO':
      return `Adds new record(s) into the specified table.`;
    case 'CREATE TABLE':
    case 'CREATE TEMP TABLE':
      return `Defines a new table schema with typed columns.`;
    default:
      return `Processes SQL clause: ${line}`;
  }
}
