/* eslint-disable no-undef */
let pyodideReadyPromise = null;
let micropipReadyPromise = null;
const installedPyPiPackages = new Set();
const failedPyPiPackages = new Set();

const PACKAGE_ALIAS_MAP = {
  bs4: 'beautifulsoup4',
  PIL: 'pillow',
  yaml: 'pyyaml',
  sklearn: 'scikit-learn',
  cv2: 'opencv-python',
  dotenv: 'python-dotenv',
  dateutil: 'python-dateutil',
  Crypto: 'pycryptodome',
  jwt: 'pyjwt',
  Bio: 'biopython',
};

async function getPyodide() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = (async () => {
      importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js');
      const pyodide = await loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/',
      });
      await pyodide.runPythonAsync(`
import os
os.environ.setdefault("MPLBACKEND", "Agg")
`);
      return pyodide;
    })();
  }
  return pyodideReadyPromise;
}

async function ensureMicropip(pyodide) {
  if (!micropipReadyPromise) {
    micropipReadyPromise = (async () => {
      await pyodide.loadPackage('micropip');
      return pyodide.pyimport('micropip');
    })();
  }
  return micropipReadyPromise;
}

function extractMissingModuleName(errorMessage) {
  const match = String(errorMessage || '').match(
    /ModuleNotFoundError:\s+No module named ['"]([^'"]+)['"]/
  );
  if (!match) return null;
  return match[1].split('.')[0].trim();
}

function resolvePackageName(moduleName) {
  return PACKAGE_ALIAS_MAP[moduleName] || moduleName;
}

async function preloadPyodideImports(pyodide, code) {
  try {
    await pyodide.loadPackagesFromImports(code);
  } catch {
    // Non-Pyodide packages are handled on demand via micropip fallback below.
  }
}

async function tryInstallMissingModule(pyodide, errorMessage) {
  const modName = extractMissingModuleName(errorMessage);
  if (!modName) return { installed: false, pkgName: null };

  const pkgName = resolvePackageName(modName);
  if (installedPyPiPackages.has(pkgName) || failedPyPiPackages.has(pkgName)) {
    return { installed: false, pkgName };
  }

  try {
    const micropip = await ensureMicropip(pyodide);
    await micropip.install(pkgName);
    installedPyPiPackages.add(pkgName);
    return { installed: true, pkgName };
  } catch {
    failedPyPiPackages.add(pkgName);
    return { installed: false, pkgName };
  }
}

function cleanPythonTraceback(rawError) {
  const text = String(rawError || '');
  if (!text) return '';
  const lines = text.split('\n');
  const cleaned = [];
  let skipWrapperFrame = false;

  for (const line of lines) {
    if (line.includes('/_pyodide/_base.py') || line.includes('/pyodide/')) {
      skipWrapperFrame = true;
      continue;
    }
    if (skipWrapperFrame) {
      if (line.startsWith('    ') || /^\s*\^+\s*$/.test(line)) {
        continue;
      }
      skipWrapperFrame = false;
    }
    cleaned.push(line.replace('File "<exec>"', 'Your code'));
  }

  return cleaned.join('\n').trim() || text.trim();
}

async function configureHeadlessMatplotlib(pyodide) {
  await pyodide
    .runPythonAsync(
      `
import sys
if "matplotlib.pyplot" in sys.modules:
    _plt = sys.modules["matplotlib.pyplot"]
    _plt.show = lambda *args, **kwargs: None
`
    )
    .catch(() => {});
}

self.onmessage = async (event) => {
  const {
    id,
    mode = 'run',
    code,
    stdin = '',
    stdinLines,
    interactive = false,
    assertions = [],
  } = event.data;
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

    await preloadPyodideImports(pyodide, String(code || ''));

    if (mode === 'run' && interactive) {
      const providedLines = Array.isArray(stdinLines)
        ? stdinLines.map((v) => String(v))
        : String(stdin || '').length > 0
          ? String(stdin).replace(/\r\n/g, '\n').split('\n')
          : [];

      const runInteractive = async () => {
        const globals = pyodide.toPy({});
        globals.set('__student_code__', String(code || ''));
        globals.set('__stdin_list__', pyodide.toPy(providedLines));

        let resultJson = '';
        try {
          resultJson = await pyodide.runPythonAsync(
            `
import builtins, io, json, sys, traceback

_io_out = io.StringIO()
_io_err = io.StringIO()
_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
sys.stdout = _io_out
sys.stderr = _io_err
sys.stdin = io.StringIO("\\n".join(__stdin_list__))

class _NeedsInputError(BaseException):
    pass

_stdin_idx = 0
def _interactive_input(prompt=""):
    global _stdin_idx
    if prompt:
        _io_out.write(str(prompt))
    if _stdin_idx < len(__stdin_list__):
        _val = str(__stdin_list__[_stdin_idx])
        _stdin_idx += 1
        _io_out.write(_val + "\\n")
        return _val
    raise _NeedsInputError()

builtins.input = _interactive_input

_needs_input = False
_error_msg = ""
_ns = {"__name__": "__main__"}
try:
    _compiled = compile(__student_code__, "<exec>", "exec")
    exec(_compiled, _ns)
except _NeedsInputError:
    _needs_input = True
except SyntaxError:
    _error_msg = traceback.format_exc()
except Exception:
    _error_msg = traceback.format_exc()
finally:
    sys.stdout = _orig_stdout
    sys.stderr = _orig_stderr

json.dumps({
    "needsInput": _needs_input,
    "stdout": _io_out.getvalue(),
    "stderr": _io_err.getvalue(),
    "error": _error_msg,
})
`,
            { globals }
          );
        } finally {
          globals.destroy();
        }
        return JSON.parse(resultJson || '{}');
      };

      let outcome = await runInteractive();
      for (let attempt = 0; attempt < 4 && outcome.error && outcome.error.includes('ModuleNotFoundError'); attempt++) {
        const installRes = await tryInstallMissingModule(pyodide, outcome.error);
        if (!installRes.installed) break;
        outcome = await runInteractive();
      }

      const rawErr = outcome.error || outcome.stderr || '';
      self.postMessage({
        id,
        success: !rawErr,
        needsInput: Boolean(outcome.needsInput),
        stdout: String(outcome.stdout || ''),
        stderr: rawErr ? cleanPythonTraceback(rawErr) : '',
        assertResults: {},
        durationMs: Math.round(performance.now() - started),
      });
      return;
    }

    if (mode === 'trace') {
      const traceLines = Array.isArray(stdinLines)
        ? stdinLines.map((v) => String(v))
        : String(stdin || '').length > 0
          ? String(stdin).replace(/\r\n/g, '\n').split('\n')
          : [];

      const runTrace = async () => {
        const globals = pyodide.toPy({});
        globals.set('__student_code__', String(code || ''));
        globals.set('__stdin_list__', pyodide.toPy(traceLines));

        let traceJson = '';
        try {
          traceJson = await pyodide.runPythonAsync(
            `
import builtins, io, json, sys

_captured_stdout = io.StringIO()
_orig_stdout = sys.stdout
sys.stdout = _captured_stdout
sys.stdin = io.StringIO("\\n".join(__stdin_list__))

class _TraceNeedsInput(BaseException):
    pass

_stdin_idx = 0
_pending_prompt = ""
_needs_input = False

def _trace_input(prompt=""):
    global _stdin_idx, _pending_prompt
    if prompt:
        _captured_stdout.write(str(prompt))
    if _stdin_idx < len(__stdin_list__):
        _val = str(__stdin_list__[_stdin_idx])
        _stdin_idx += 1
        _captured_stdout.write(_val + "\\n")
        return _val
    _pending_prompt = str(prompt) if prompt else "Enter input:"
    raise _TraceNeedsInput()
builtins.input = _trace_input

_steps = []
_max_steps = 120
_truncated = False
_error = None
_error_kind = None
_prev_vars = {}

def _safe_repr(val):
    try:
        s = repr(val)
        return s[:120] + ('...' if len(s) > 120 else '')
    except Exception:
        return '<unprintable>'

def _extract_array(val):
    if isinstance(val, (list, tuple)) and len(val) <= 16:
        items = []
        for x in val:
            if isinstance(x, (int, float, bool, str)):
                items.append(x if not isinstance(x, str) else x[:20])
            else:
                items.append(_safe_repr(x)[:16])
        return items
    return None

def _snapshot_vars(frame_locals):
    vars_list = []
    curr_map = {}
    array_preview = None
    for k, v in frame_locals.items():
        if k.startswith('__') or k in ('_captured_stdout', '_orig_stdout', '_stdin_idx', '_pending_prompt', '_needs_input', '_TraceNeedsInput', '_trace_input', '_steps', '_max_steps', '_truncated', '_error', '_error_kind', '_prev_vars', '_safe_repr', '_extract_array', '_snapshot_vars', '_tracer'):
            continue
        if callable(v) and getattr(v, '__module__', '') in ('builtins', None):
            continue
        tname = type(v).__name__
        if tname == 'module':
            continue
        rep = _safe_repr(v)
        curr_map[k] = rep
        prev = _prev_vars.get(k)
        changed = (prev != rep)
        vars_list.append({
            'name': k,
            'type': tname,
            'value': rep,
            'changed': changed,
            'previousValue': prev if (prev is not None and changed) else None,
        })
        if array_preview is None and changed and isinstance(v, (list, tuple)):
            extracted = _extract_array(v)
            if extracted is not None:
                array_preview = {'name': k, 'items': extracted}
    return vars_list, curr_map, array_preview

def _build_stack(frame):
    frames = []
    f = frame
    while f is not None and len(frames) < 10:
        if f.f_code.co_filename == '<student>':
            fn = f.f_code.co_name
            frames.append({
                'fnName': '<module>' if fn == '<module>' else fn,
                'args': '',
                'locals': [],
                'active': (f is frame),
            })
        f = f.f_back
    frames.reverse()
    return frames

_source_lines = __student_code__.splitlines()

def _tracer(frame, event, arg):
    global _truncated, _prev_vars
    if frame.f_code.co_filename != '<student>':
        return _tracer
    if len(_steps) >= _max_steps:
        _truncated = True
        return None
    if event in ('line', 'return'):
        vars_list, curr_map, array_preview = _snapshot_vars(frame.f_locals)
        lineno = frame.f_lineno
        line_text = _source_lines[lineno - 1].strip() if 1 <= lineno <= len(_source_lines) else ''
        changed_names = [v['name'] + '=' + v['value'] for v in vars_list if v['changed']]
        if event == 'return' and frame.f_code.co_name != '<module>':
            expl = f"Function '{frame.f_code.co_name}' returns {_safe_repr(arg)}."
            label = f"Return from {frame.f_code.co_name}"
        elif changed_names:
            expl = f"Line {lineno} (\`{line_text[:60]}\`) updates: {', '.join(changed_names[:4])}."
            label = f"Line {lineno}"
        else:
            expl = f"Executing line {lineno}: {line_text[:80] or 'statement'}."
            label = f"Line {lineno}"
        _steps.append({
            'stepNumber': len(_steps) + 1,
            'label': label,
            'line': lineno,
            'explanation': expl,
            'variables': vars_list[:20],
            'output': _captured_stdout.getvalue(),
            'callStack': _build_stack(frame),
            'highlightArray': array_preview,
            'status': 'running',
        })
        _prev_vars = curr_map
    return _tracer

_ns = {'__name__': '__main__'}
try:
    _compiled = compile(__student_code__, '<student>', 'exec')
    sys.settrace(_tracer)
    try:
        exec(_compiled, _ns)
    finally:
        sys.settrace(None)
except _TraceNeedsInput:
    _needs_input = True
except SyntaxError as e:
    _error_kind = 'syntax'
    _error = f"SyntaxError on line {e.lineno}: {e.msg}"
except Exception as e:
    _error_kind = 'runtime'
    _error = f"{type(e).__name__}: {e}"
finally:
    sys.stdout = _orig_stdout

if _steps and not _error and not _needs_input:
    _steps[-1]['status'] = 'completed'
elif _steps and _error:
    _steps[-1]['status'] = 'error'

json.dumps({
    'steps': _steps,
    'output': _captured_stdout.getvalue(),
    'error': _error,
    'errorKind': _error_kind,
    'needsInput': _needs_input,
    'inputPrompt': _pending_prompt,
    'truncated': _truncated,
})
`,
            { globals }
          );
        } finally {
          globals.destroy();
        }
        return JSON.parse(traceJson || '{}');
      };

      let parsed = await runTrace();
      for (let attempt = 0; attempt < 3 && parsed.error && parsed.error.includes('ModuleNotFoundError'); attempt++) {
        const res = await tryInstallMissingModule(pyodide, parsed.error);
        if (!res.installed) break;
        parsed = await runTrace();
      }

      self.postMessage({
        id,
        mode: 'trace',
        success: !parsed.error,
        needsInput: Boolean(parsed.needsInput),
        inputPrompt: parsed.inputPrompt ? String(parsed.inputPrompt) : undefined,
        steps: parsed.steps || [],
        stdout: parsed.output || '',
        stderr: parsed.error || '',
        errorKind: parsed.errorKind || null,
        truncated: Boolean(parsed.truncated),
        durationMs: Math.round(performance.now() - started),
      });
      return;
    }

    // Run inside a fresh isolated namespace per execution (with auto-install retry for PyPI modules)
    const executePythonWithImports = async () => {
      stdoutLines = [];
      stderrLines = [];
      const globals = pyodide.toPy({});
      const normalizedStdin = String(stdin || '').replace(/\r\n/g, '\n');
      const stdinLines = normalizedStdin.length > 0 ? normalizedStdin.split('\n') : [];
      globals.set('__stdin_raw__', normalizedStdin);
      globals.set('__stdin_lines__', pyodide.toPy(stdinLines));

      try {
        await pyodide.runPythonAsync(
          `
import builtins, io, sys
sys.stdin = io.StringIO(__stdin_raw__)
_stdin_iter = iter(__stdin_lines__)
def _custom_input(prompt=""):
    if prompt:
        print(prompt, end="", flush=True)
    try:
        return next(_stdin_iter)
    except StopIteration:
        return ""
builtins.input = _custom_input
`,
          { globals }
        );
        await configureHeadlessMatplotlib(pyodide);
        await pyodide.runPythonAsync(code, { globals });
        return { globals, error: null };
      } catch (err) {
        globals.destroy();
        return { globals: null, error: err };
      }
    };

    let runOutcome = await executePythonWithImports();
    for (let attempt = 0; attempt < 4 && runOutcome.error; attempt++) {
      const errMsg = runOutcome.error?.message || String(runOutcome.error);
      const installRes = await tryInstallMissingModule(pyodide, errMsg);
      if (!installRes.installed) break;
      runOutcome = await executePythonWithImports();
    }

    if (runOutcome.error) {
      const rawMsg = runOutcome.error?.message || String(runOutcome.error);
      self.postMessage({
        id,
        success: false,
        stdout: stdoutLines.join('\n'),
        stderr: cleanPythonTraceback(rawMsg),
        assertResults: {},
        durationMs: Math.round(performance.now() - started),
      });
      return;
    }

    const assertResults = {};
    for (const item of assertions) {
      try {
        await pyodide.runPythonAsync(item.code, { globals: runOutcome.globals });
        assertResults[item.id] = true;
      } catch {
        assertResults[item.id] = false;
      }
    }

    runOutcome.globals.destroy();

    self.postMessage({
      id,
      success: stderrLines.length === 0,
      stdout: stdoutLines.join('\n'),
      stderr: cleanPythonTraceback(stderrLines.join('\n')),
      assertResults,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    self.postMessage({
      id,
      success: false,
      stdout: '',
      stderr: cleanPythonTraceback(message),
      assertResults: {},
      durationMs: Math.round(performance.now() - started),
    });
  }
};
