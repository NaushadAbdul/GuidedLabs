#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { createClient } from '@supabase/supabase-js';

const TABLES = [
  'profiles',
  'roll_numbers',
  'courses',
  'course_modules',
  'course_lessons',
  'lesson_progress',
  'exercise_submissions',
  'assignments',
  'assignment_submissions',
  'xp_transactions',
  'learning_streaks',
  'student_achievements',
  'student_skills',
  'student_projects',
  'learning_roadmaps',
  'assessment_attempts',
  'certificates',
  'leaderboard_public',
  'announcements',
  'platform_settings',
  'admin_audit_logs',
  'ai_usage_logs',
  'ai_course_jobs',
  'code_execution_logs',
  'saved_code',
  'projects',
  'exams',
  'module_exams',
  'course_exams',
];

async function main() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const snapshot = {
    exportedAt: new Date().toISOString(),
    tables: {},
  };

  let totalRows = 0;
  for (const table of TABLES) {
    const rows = [];
    let from = 0;
    const step = 1000;
    while (true) {
      const { data, error } = await client
        .from(table)
        .select('*')
        .range(from, from + step - 1);
      if (error) {
        console.warn(`Skipping table ${table}: ${error.message}`);
        break;
      }
      if (!data || data.length === 0) break;
      rows.push(...data);
      if (data.length < step) break;
      from += step;
    }
    snapshot.tables[table] = rows;
    totalRows += rows.length;
  }

  const outDir = path.resolve(process.cwd(), process.env.BACKUP_DIR || 'backups');
  await fs.mkdir(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outPath = path.join(outDir, `codequest-backup-${stamp}.json.gz`);
  const compressed = zlib.gzipSync(Buffer.from(JSON.stringify(snapshot), 'utf8'));
  await fs.writeFile(outPath, compressed);

  console.log(`Backup written: ${outPath} (${totalRows} rows, ${(compressed.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
