import fs from 'node:fs';
import path from 'node:path';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return false;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
  return true;
}

async function main() {
  console.log('=== Amrita Sai CodeQuest — Firebase Setup Verification ===\n');

  if (!loadEnvLocal()) {
    console.log('[FAIL] .env.local not found.');
    process.exit(1);
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!projectId || !apiKey || apiKey.includes('your-firebase-api-key')) {
    console.log('[FAIL] Missing NEXT_PUBLIC_FIREBASE_PROJECT_ID or NEXT_PUBLIC_FIREBASE_API_KEY.');
    process.exit(1);
  }
  console.log(`[OK]   Firebase Web SDK configured for project: ${projectId}`);

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (!credPath && (!clientEmail || !privateKey)) {
    console.log(
      '[FAIL] Firebase Admin credentials missing. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY in .env.local.'
    );
    process.exit(1);
  }

  const app =
    getApps()[0] ??
    initializeApp({
      credential:
        clientEmail && privateKey
          ? cert({
              projectId,
              clientEmail,
              privateKey: privateKey.replace(/\\n/g, '\n'),
            })
          : applicationDefault(),
      projectId,
    });

  await getAuth(app).listUsers(1);
  console.log('[OK]   Firebase Authentication Admin connection verified.');

  const db = getFirestore(app);
  await db.collection('certificates').limit(1).get();
  console.log('[OK]   Cloud Firestore connection verified.');
  console.log(
    `[INFO] AI Mentor (GEMINI_API_KEY): ${process.env.GEMINI_API_KEY ? 'Configured' : 'Not set (offline fallback active)'}`
  );
  console.log(
    `[INFO] Remote C/C++/Java Runner: ${process.env.CODE_EXECUTION_API_URL ? 'Configured' : 'Not set (Python/JS/SQL/Web local sandboxes active)'}`
  );
  console.log('\nFirebase setup verification passed!');
}

main().catch((err) => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
