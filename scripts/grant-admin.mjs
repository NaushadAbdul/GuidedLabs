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
  const identifier = process.argv[2]?.trim();
  const role = process.argv[3]?.trim() || 'admin';

  if (!identifier) {
    console.error('Usage: node scripts/grant-admin.mjs <email-or-uid> [admin|faculty|student]');
    process.exit(1);
  }

  if (!loadEnvLocal()) {
    console.error('.env.local not found.');
    process.exit(1);
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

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

  const auth = getAuth(app);
  const db = getFirestore(app);

  const user = identifier.includes('@')
    ? await auth.getUserByEmail(identifier)
    : await auth.getUser(identifier);

  if (user.disabled) {
    await auth.updateUser(user.uid, { disabled: false });
  }

  await auth.setCustomUserClaims(user.uid, {
    role,
    admin: role === 'admin',
  });

  await db
    .collection('profiles')
    .doc(user.uid)
    .set(
      {
        uid: user.uid,
        ...(user.email ? { email: user.email } : {}),
        ...(user.displayName ? { full_name: user.displayName } : {}),
        email_verified: Boolean(user.emailVerified),
        role,
        updated_at: new Date().toISOString(),
      },
      { merge: true }
    );

  console.log(`Updated ${user.email} (${user.uid}) to role="${role}".`);
}

main().catch((err) => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
