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
  const { id, mode = 'run', code, stdin = '', assertions = [] } = event.data;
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

    if (mode === 'trace') {
      const globals = pyodide.toPy({});
      globals.set('__student_code__', String(code || ''));
      globals.set('__stdin_raw__', String(stdin || '').replace(/\r\n/g, '\n'));

      let traceJson = '';
      try {
        traceJson = await pyodide.runPythonAsync(
          `
import builtins, io, json, sys

_captured_stdout = io.StringIO()
_orig_stdout = sys.stdout
sys.stdout = _captured_stdout
sys.stdin = io.StringIO(__stdin_raw__)

_stdin_iter = iter(__stdin_raw__.split('\\n') if __stdin_raw__ else [])
def _trace_input(prompt=""):
    if prompt:
        _captured_stdout.write(str(prompt))
    try:
        return next(_stdin_iter)
    except StopIteration:
        return ""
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
        if k.startswith('__') or k in ('_captured_stdout', '_orig_stdout', '_stdin_iter', '_trace_input', '_steps', '_max_steps', '_truncated', '_error', '_error_kind', '_prev_vars', '_safe_repr', '_extract_array', '_snapshot_vars', '_tracer'):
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
except SyntaxError as e:
    _error_kind = 'syntax'
    _error = f"SyntaxError on line {e.lineno}: {e.msg}"
except Exception as e:
    _error_kind = 'runtime'
    _error = f"{type(e).__name__}: {e}"
finally:
    sys.stdout = _orig_stdout

if _steps and not _error:
    _steps[-1]['status'] = 'completed'
elif _steps and _error:
    _steps[-1]['status'] = 'error'

json.dumps({
    'steps': _steps,
    'output': _captured_stdout.getvalue(),
    'error': _error,
    'errorKind': _error_kind,
    'truncated': _truncated,
})
`,
          { globals }
        );
      } finally {
        globals.destroy();
      }

      const parsed = JSON.parse(traceJson || '{}');
      self.postMessage({
        id,
        mode: 'trace',
        success: !parsed.error,
        steps: parsed.steps || [],
        stdout: parsed.output || '',
        stderr: parsed.error || '',
        errorKind: parsed.errorKind || null,
        truncated: Boolean(parsed.truncated),
        durationMs: Math.round(performance.now() - started),
      });
      return;
    }

    // Run inside a fresh isolated namespace per execution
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
