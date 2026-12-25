/* eslint-disable no-undef */
let pyodideReadyPromise = null;

async function getPyodide() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = (async () => {
      importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js');
      return await loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/',
      });
    })();
  }
  return pyodideReadyPromise;
}

let inspectorLoaded = false;

self.onmessage = async (event) => {
  const { id, code, inspectorScript } = event.data;
  try {
    const pyodide = await getPyodide();
    if (!inspectorLoaded && typeof inspectorScript === 'string') {
      pyodide.globals.set('__cg_skip_main__', true);
      await pyodide.runPythonAsync(inspectorScript);
      inspectorLoaded = true;
    }

    pyodide.globals.set('__cg_source_input__', String(code ?? ''));
    const rawJson = await pyodide.runPythonAsync(
      'json.dumps(analyze_python_source(__cg_source_input__))'
    );
    self.postMessage({
      id,
      ok: true,
      raw: JSON.parse(String(rawJson)),
    });
  } catch (err) {
    inspectorLoaded = false;
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
