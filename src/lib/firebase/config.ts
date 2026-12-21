import { isSupabaseDbConfigured } from '@/lib/supabase/config';

export interface PlatformConfigStatus {
  firebaseConfigured: boolean;
  firebaseAdminConfigured: boolean;
  supabaseConfigured: boolean;
  databaseProvider: 'supabase' | 'firestore' | 'none';
  aiConfigured: boolean;
  aiProvider: string;
  remoteRunnerConfigured: boolean;
  missingRequired: string[];
  missingOptional: string[];
}

export function isFirebaseConfigured(): boolean {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  return Boolean(
    apiKey &&
      projectId &&
      authDomain &&
      !apiKey.includes('your-firebase-api-key') &&
      !projectId.includes('your-project-id')
  );
}

export function isFirebaseAdminConfigured(): boolean {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()) return true;
  const email = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const key = process.env.FIREBASE_PRIVATE_KEY?.trim();
  return Boolean(email && key);
}

export function isAiConfigured(): boolean {
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'disabled') return false;
  if (provider === 'gemini') {
    return Boolean(process.env.GEMINI_API_KEY?.trim());
  }
  if (provider === 'openai_compatible') {
    return Boolean(process.env.AI_API_KEY?.trim() && process.env.AI_BASE_URL?.trim());
  }
  return false;
}

export function isRemoteRunnerConfigured(): boolean {
  return Boolean(
    process.env.ONLINECOMPILER_API_KEY?.trim() ||
      process.env.CODE_EXECUTION_API_KEY?.trim()
  );
}

export function getPlatformConfigStatus(): PlatformConfigStatus {
  const firebaseConfigured = isFirebaseConfigured();
  const firebaseAdminConfigured = isFirebaseAdminConfigured();
  const supabaseConfigured = isSupabaseDbConfigured();
  const databaseProvider: PlatformConfigStatus['databaseProvider'] = supabaseConfigured
    ? 'supabase'
    : 'none';
  const aiConfigured = isAiConfigured();
  const remoteRunnerConfigured = isRemoteRunnerConfigured();

  const missingRequired: string[] = [];
  if (!firebaseConfigured) {
    missingRequired.push('NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  }
  if (!firebaseAdminConfigured) {
    missingRequired.push(
      'FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS)'
    );
  }

  const missingOptional: string[] = [];
  if (!aiConfigured) {
    missingOptional.push('GEMINI_API_KEY (optional — enables AI Learning Mentor)');
  }
  if (!remoteRunnerConfigured) {
    missingOptional.push(
      'ONLINECOMPILER_API_KEY (optional — enables Python, C, C++, Java execution via onlinecompiler.io)'
    );
  }

  return {
    firebaseConfigured,
    firebaseAdminConfigured,
    supabaseConfigured,
    databaseProvider,
    aiConfigured,
    aiProvider: process.env.AI_PROVIDER || 'gemini',
    remoteRunnerConfigured,
    missingRequired,
    missingOptional,
  };
}
