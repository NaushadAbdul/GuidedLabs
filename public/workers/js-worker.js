/* eslint-disable no-undef */
self.onmessage = (event) => {
  const { id, code, assertions = [] } = event.data;
  const started = performance.now();
  const stdoutLines = [];
  const stderrLines = [];

  const formatArg = (arg) => {
    if (typeof arg === 'string') return arg;
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  };

  const sandboxConsole = {
    log: (...args) => stdoutLines.push(args.map(formatArg).join(' ')),
    info: (...args) => stdoutLines.push(args.map(formatArg).join(' ')),
    warn: (...args) => stderrLines.push('[warn] ' + args.map(formatArg).join(' ')),
    error: (...args) => stderrLines.push(args.map(formatArg).join(' ')),
  };

  const assertResults = {};

  try {
    const assertBlocks = assertions
      .map(
        (a) =>
          `try { ${a.code}; __assertResults[${JSON.stringify(a.id)}] = true; } catch (_) { __assertResults[${JSON.stringify(a.id)}] = false; }`
      )
      .join('\n');

    const wrapped = `"use strict";
      const console = __sandboxConsole;
      ${code}
      ;
      ${assertBlocks}
    `;

    const fn = new Function('__sandboxConsole', '__assertResults', wrapped);
    fn(sandboxConsole, assertResults);

    self.postMessage({
      id,
      success: stderrLines.length === 0,
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      assertResults,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (err) {
    self.postMessage({
      id,
      success: false,
      stdout: stdoutLines.join('\n'),
      stderr: err && err.message ? err.message : String(err),
      assertResults,
      durationMs: Math.round(performance.now() - started),
    });
  }
};
