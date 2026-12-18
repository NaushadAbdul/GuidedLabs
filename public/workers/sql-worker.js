/* eslint-disable no-undef */
let sqlPromise = null;

async function getSqlEngine() {
  if (!sqlPromise) {
    importScripts('/wasm/sql-wasm.js');
    sqlPromise = initSqlJs({
      locateFile: () => '/wasm/sql-wasm.wasm',
    });
  }
  return sqlPromise;
}

const CAMPUS_SEED_SQL = `
  CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    branch TEXT NOT NULL,
    year INTEGER NOT NULL,
    xp INTEGER NOT NULL
  );
  INSERT INTO students (id, name, branch, year, xp) VALUES
    (1, 'Ananya', 'CSE', 2, 420),
    (2, 'Vikram', 'CSE', 3, 350),
    (3, 'Rohan', 'CSE', 1, 180),
    (4, 'Sneha', 'CSE-AIML', 2, 510),
    (5, 'Karthik', 'CSE-DS', 3, 290),
    (6, 'Divya', 'ECE', 2, 240);

  CREATE TABLE courses (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL,
    title TEXT NOT NULL,
    difficulty TEXT NOT NULL
  );
  INSERT INTO courses (id, slug, title, difficulty) VALUES
    (1, 'python-programming', 'Python Programming', 'beginner'),
    (2, 'sql-fundamentals', 'SQL & Relational Databases', 'beginner'),
    (3, 'generative-ai-fundamentals', 'Generative AI & RAG', 'intermediate');
`;

self.onmessage = async (event) => {
  const { id, code } = event.data;
  const started = performance.now();

  try {
    const SQL = await getSqlEngine();
    const db = new SQL.Database();
    db.run(CAMPUS_SEED_SQL);

    const results = db.exec(code);
    db.close();

    const tables = results.map((res) => ({
      columns: res.columns,
      values: res.values,
    }));

    const textPreview =
      tables.length === 0
        ? 'Query executed successfully (0 result sets returned).'
        : tables
            .map((t) => {
              const header = t.columns.join(' | ');
              const rows = t.values.map((r) => r.join(' | ')).join('\n');
              return `${header}\n${'-'.repeat(header.length)}\n${rows}`;
            })
            .join('\n\n');

    self.postMessage({
      id,
      success: true,
      stdout: textPreview,
      stderr: '',
      sqlRows: tables,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (err) {
    self.postMessage({
      id,
      success: false,
      stdout: '',
      stderr: err && err.message ? err.message : String(err),
      sqlRows: [],
      durationMs: Math.round(performance.now() - started),
    });
  }
};
