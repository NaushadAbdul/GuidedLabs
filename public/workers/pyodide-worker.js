/* eslint-disable no-undef */
let pyodideReadyPromise = null;

async function getPyodide() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = (async () => {
      importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js');
      const pyodide = await loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/',
      });
      return pyodide;
    })();
  }
  return pyodideReadyPromise;
}

self.onmessage = async (event) => {
  const { id, code, stdin = '', assertions = [] } = event.data;
  const started = performance.now();

  try {
    const pyodide = await getPyodide();

    let stdoutLines = [];
    let stderrLines = [];

    pyodide.setStdout({
      batched: (msg) => stdoutLines.push(msg),
    });
    pyodide.setStderr({
      batched: (msg) => stderrLines.push(msg),
    });

    // Run inside a fresh isolated namespace per execution
    const globals = pyodide.toPy({});
    const stdinLines = String(stdin || '').replace(/\r\n/g, '\n').split('\n');
    globals.set('__stdin_lines__', pyodide.toPy(stdinLines));

    try {
      await pyodide.runPythonAsync(
        `
import builtins
_stdin_iter = iter(__stdin_lines__)
def _custom_input(prompt=""):
    if prompt:
        print(prompt, end="")
    try:
        return next(_stdin_iter)
    except StopIteration:
        return ""
builtins.input = _custom_input
`,
        { globals }
      );
      await pyodide.runPythonAsync(code, { globals });
    } finally {
      // Keep globals for assertions, then destroy
    }

    const assertResults = {};
    for (const item of assertions) {
      try {
        await pyodide.runPythonAsync(item.code, { globals });
        assertResults[item.id] = true;
      } catch {
        assertResults[item.id] = false;
      }
    }

    globals.destroy();

    self.postMessage({
      id,
      success: stderrLines.length === 0,
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      assertResults,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    self.postMessage({
      id,
      success: false,
      stdout: '',
      stderr: message,
      assertResults: {},
      durationMs: Math.round(performance.now() - started),
    });
  }
};
