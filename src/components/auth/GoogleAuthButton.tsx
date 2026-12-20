'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { ALLOWED_EMAIL_DOMAIN } from '@/lib/constants/academy';
import { getFirebaseAuth } from '@/lib/firebase/client';

function GoogleLogoSvg() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleAuthButton({
  nextPath = '/paths',
  label = 'Continue with Google',
  variant = 'default',
  onError,
}: {
  nextPath?: string;
  label?: string;
  variant?: 'default' | 'light-pill';
  onError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const safeNext =
    nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/paths';

  const establishSessionAndRoute = useCallback(
    async (user: User) => {
      const idToken = await user.getIdToken(true);
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const sessionData = await sessionRes.json();
      if (!sessionRes.ok) {
        if (sessionData.invalidDomain) {
          const auth = getFirebaseAuth();
          if (auth) await signOut(auth).catch(() => {});
        }
        onError(sessionData.error || 'Could not establish server session.');
        setLoading(false);
        return;
      }

      if (sessionData.hasProfile || sessionData.isAdmin) {
        const target =
          safeNext === '/paths' && sessionData.isAdmin ? '/admin' : safeNext;
        router.push(target);
      } else {
        router.push(`/complete-profile?next=${encodeURIComponent(safeNext)}`);
      }
      router.refresh();
    },
    [onError, router, safeNext]
  );

  // Handle return from redirect fallback on browsers that block popups
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;

    let active = true;
    getRedirectResult(auth)
      .then(async (result) => {
        if (!active || !result?.user) return;
        setLoading(true);
        await establishSessionAndRoute(result.user);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof Error ? err.message : 'Google sign-in redirect failed.';
        onError(message);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [establishSessionAndRoute, onError]);

  const handleGoogleSignIn = async () => {
    onError(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      onError('Firebase is not configured in .env.local.');
      return;
    }

    setLoading(true);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const cred = await signInWithPopup(auth, provider);
      await establishSessionAndRoute(cred.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider).catch((redirectErr) => {
          onError(
            redirectErr instanceof Error
              ? redirectErr.message
              : 'Popup blocked and redirect failed.'
          );
          setLoading(false);
        });
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        onError('Google sign-in popup was closed before completing.');
      } else if (code === 'auth/operation-not-allowed') {
        onError(
          'Google Sign-In is not enabled yet in Firebase Console (Authentication → Sign-in method → Enable Google).'
        );
      } else if (code === 'auth/unauthorized-domain') {
        onError(
          `Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/account-exists-with-different-credential') {
        onError(
          'An account already exists with this email using password login. Sign in with your password first.'
        );
      } else if (code === 'auth/user-disabled') {
        onError(
          `This account has been disabled or blocked. Only active @${ALLOWED_EMAIL_DOMAIN} college accounts (or authorized admins) can sign in.`
        );
      } else {
        onError(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
      setLoading(false);
    }
  };

  const btnClass =
    variant === 'light-pill'
      ? 'flex w-full items-center justify-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-60'
      : 'flex w-full items-center justify-center gap-2.5 rounded-xl border border-border-subtle bg-bg-primary px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:border-indigo-400/60 hover:bg-bg-elevated disabled:opacity-60';

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className={btnClass}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleLogoSvg />}
      {loading ? 'Connecting with Google...' : label}
    </button>
  );
}
