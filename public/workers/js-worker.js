/* eslint-disable no-undef */
function findMatchingParen(str, openIdx) {
  let depth = 0;
  let quote = null;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function splitTopLevelSemicolons(str) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (ch === ';' && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
}

function instrumentJsForTrace(source) {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  let parenDepth = 0;
  let bracketDepth = 0;
  let inBlockComment = false;
  let prevEndedOpen = false;

  const instrumented = lines.map((raw, idx) => {
    const lineNo = idx + 1;
    const trimmed = raw.trim();

    if (inBlockComment) {
      if (trimmed.includes('*/')) inBlockComment = false;
      return raw;
    }
    if (!trimmed || trimmed.startsWith('//')) return raw;
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true;
      return raw;
    }

    let out = raw;
    if (parenDepth === 0 && bracketDepth === 0 && !prevEndedOpen) {
      const condMatch = raw.match(/^(\s*(?:\}\s*else\s+if|\belse\s+if|\bif|\bwhile)\s*)\(/);
      const forMatch = raw.match(/^(\s*\bfor\s*)\(/);

      if (condMatch) {
        const openIdx = condMatch[1].length;
        const closeIdx = findMatchingParen(raw, openIdx);
        if (closeIdx !== -1) {
          const inner = raw.slice(openIdx + 1, closeIdx);
          out = `${raw.slice(0, openIdx + 1)}(__traceLine(${lineNo}), (${inner}))${raw.slice(closeIdx)}`;
        }
      } else if (forMatch) {
        const openIdx = forMatch[1].length;
        const closeIdx = findMatchingParen(raw, openIdx);
        if (closeIdx !== -1) {
          const inner = raw.slice(openIdx + 1, closeIdx);
          const parts = splitTopLevelSemicolons(inner);
          if (parts.length === 3) {
            const condExpr = parts[1].trim() ? `(__traceLine(${lineNo}), (${parts[1].trim()}))` : `__traceLine(${lineNo})`;
            out = `${raw.slice(0, openIdx + 1)}${parts[0]}; ${condExpr}; ${parts[2]}${raw.slice(closeIdx)}`;
          } else {
            out = `__traceLine(${lineNo}); ${raw}`;
          }
        }
      } else if (
        !/^[{}()[\];]+$/.test(trimmed) &&
        !/^(\}\s*)?else\b/.test(trimmed) &&
        !/^(\}\s*)?(catch|finally)\b/.test(trimmed) &&
        !/^(case\b|default\s*:)/.test(trimmed)
      ) {
        out = `__traceLine(${lineNo}); ${raw}`;
      }
    }

    // Track simple multi-line brackets/continuations
    let q = null;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (q) {
        if (ch === '\\') { i++; continue; }
        if (ch === q) q = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { q = ch; continue; }
      if (ch === '/' && raw[i + 1] === '/') break;
      if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
      else if (ch === '[') bracketDepth++;
      else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    }
    prevEndedOpen = /[,+\-*/.?&|:=]$/.test(trimmed) && !trimmed.endsWith('++') && !trimmed.endsWith('--');

    return out;
  });

  return instrumented.join('\n');
}

self.onmessage = (event) => {
  const {
    id,
    mode = 'run',
    code,
    stdin = '',
    stdinLines: rawStdinLines,
    interactive = false,
    assertions = [],
  } = event.data;
  const started = performance.now();
  const stdoutLines = [];
  const stdoutChunks = [];
  const stderrLines = [];
  const isTrace = mode === 'trace';
  const needPauseOnMissingInput = interactive || isTrace;

  const normalizedStdin = String(stdin || '').replace(/\r\n/g, '\n');
  const stdinLines = Array.isArray(rawStdinLines)
    ? rawStdinLines.map((v) => String(v))
    : normalizedStdin.length > 0
      ? normalizedStdin.split('\n')
      : [];
  let stdinCursor = 0;
  let lastPrompt = '';

  const formatArg = (arg) => {
    if (typeof arg === 'string') return arg;
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  };

  const sandboxConsole = {
    log: (...args) => {
      const line = args.map(formatArg).join(' ');
      stdoutLines.push(line);
      stdoutChunks.push(line + '\n');
    },
    info: (...args) => {
      const line = args.map(formatArg).join(' ');
      stdoutLines.push(line);
      stdoutChunks.push(line + '\n');
    },
    warn: (...args) => stderrLines.push('[warn] ' + args.map(formatArg).join(' ')),
    error: (...args) => stderrLines.push(args.map(formatArg).join(' ')),
  };

  const sandboxReadline = () => {
    if (stdinCursor < stdinLines.length) {
      const val = stdinLines[stdinCursor++];
      if (needPauseOnMissingInput) stdoutChunks.push(val + '\n');
      return val;
    }
    if (needPauseOnMissingInput) {
      throw { __needsInput: true, prompt: lastPrompt || 'Enter input:' };
    }
    return '';
  };

  const sandboxPrompt = (message = '') => {
    lastPrompt = String(message || '');
    if (message) {
      stdoutLines.push(String(message));
      stdoutChunks.push(String(message));
    }
    return sandboxReadline();
  };

  const steps = [];
  const sourceLines = String(code || '').replace(/\r\n/g, '\n').split('\n');
  const traceLine = (lineNo) => {
    if (steps.length >= 120) return true;
    const text = (sourceLines[lineNo - 1] || '').trim();
    steps.push({
      stepNumber: steps.length + 1,
      label: `Line ${lineNo}`,
      line: lineNo,
      explanation: `Executing line ${lineNo}: ${text.slice(0, 80) || 'statement'}`,
      variables: [],
      output: stdoutChunks.join(''),
      callStack: [],
      status: 'running',
    });
    return true;
  };

  const assertResults = {};

  try {
    const assertBlocks = isTrace
      ? ''
      : assertions
          .map(
            (a) =>
              `try { ${a.code}; __assertResults[${JSON.stringify(a.id)}] = true; } catch (_) { __assertResults[${JSON.stringify(a.id)}] = false; }`
          )
          .join('\n');

    const bodyCode = isTrace ? instrumentJsForTrace(code) : code;
    const wrapped = `"use strict";
      const console = __sandboxConsole;
      const prompt = __sandboxPrompt;
      const readline = __sandboxReadline;
      ${bodyCode}
      ;
      ${assertBlocks}
    `;

    const fn = new Function(
      '__sandboxConsole',
      '__sandboxPrompt',
      '__sandboxReadline',
      '__assertResults',
      '__traceLine',
      wrapped
    );
    fn(sandboxConsole, sandboxPrompt, sandboxReadline, assertResults, traceLine);

    if (isTrace && steps.length > 0) {
      steps[steps.length - 1].output = stdoutChunks.join('');
      steps[steps.length - 1].status = stderrLines.length === 0 ? 'completed' : 'error';
    }

    self.postMessage({
      id,
      mode,
      success: stderrLines.length === 0,
      needsInput: false,
      steps,
      stdout: needPauseOnMissingInput ? stdoutChunks.join('') : stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      assertResults,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (err) {
    if (needPauseOnMissingInput && err && typeof err === 'object' && err.__needsInput) {
      self.postMessage({
        id,
        mode,
        success: true,
        needsInput: true,
        inputPrompt: err.prompt || 'Enter input:',
        steps,
        stdout: stdoutChunks.join(''),
        stderr: stderrLines.join('\n'),
        assertResults,
        durationMs: Math.round(performance.now() - started),
      });
      return;
    }
    if (isTrace && steps.length > 0) {
      steps[steps.length - 1].status = 'error';
    }
    self.postMessage({
      id,
      mode,
      success: false,
      needsInput: false,
      steps,
      stdout: needPauseOnMissingInput ? stdoutChunks.join('') : stdoutLines.join('\n'),
      stderr: err && err.message ? err.message : String(err),
      assertResults,
      durationMs: Math.round(performance.now() - started),
    });
  }
};
