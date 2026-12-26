import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Lock, ShieldAlert, Terminal } from 'lucide-react';
import { SpecularButton } from '@/components/shared/ui/SpecularButton';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import { AdminShell } from '@/app/admin/AdminShell';
import { checkAdminOrReason, hasAnyConfiguredAdmin } from '@/lib/admin/auth';
import { getAuthenticatedUser } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const check = await checkAdminOrReason();

  if (check.status === 'unauthenticated') {
    redirect('/login?next=/admin');
  }

  if (check.status === 'not_configured') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-primary px-4">
        <div className="template-card max-w-lg p-7">
          <AcademyLogo size={34} />
          <h1 className="mt-5 font-display text-xl font-bold text-text-heading">
            Firebase Admin Configuration Required
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Configure Firebase Admin SDK credentials in <code>.env.local</code> before opening the
            CodeQuest Admin Console.
          </p>
          <SpecularButton
            href="/"
            variant="blue"
            size="custom"
            className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </SpecularButton>
        </div>
      </div>
    );
  }

  if (check.status === 'forbidden' || !check.admin) {
    const anyAdminExists = await hasAnyConfiguredAdmin();
    if (anyAdminExists) {
      notFound();
    }
    const signedInUser = await getAuthenticatedUser();

    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-primary px-4 py-10">
        <div className="template-card w-full max-w-xl p-7 sm:p-8">
          <div className="flex items-center justify-between">
            <AcademyLogo size={34} />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEECEC] px-3 py-1 text-xs font-semibold text-[#B42318]">
              <Lock className="h-3.5 w-3.5" /> 403 Restricted
            </span>
          </div>

          <div className="mt-6 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E8F1FA] text-[#3583C6]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-text-heading">
                Admin or Faculty Access Required
              </h1>
              <p className="mt-1.5 text-sm text-text-secondary">
                Your signed-in account (<code>{signedInUser?.email || 'unknown'}</code>) currently
                has a standard student role and is not authorized to access administrative tools.
              </p>
            </div>
          </div>

          {!anyAdminExists && (
            <div className="mt-5 rounded-2xl border border-[#DCE6C8] bg-[#F5F9EB] p-4 text-xs text-[#2C3A1D]">
              <p className="flex items-center gap-1.5 font-semibold">
                <Terminal className="h-4 w-4 text-[#4C7A2B]" /> First-Time Owner Bootstrap Notice
              </p>
              <p className="mt-1.5 leading-relaxed">
                No admin or faculty account exists in Firestore yet. To grant your account admin
                access securely on the server, either:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>
                  Run <code>node scripts/grant-admin.mjs {signedInUser?.email || 'you@amritasai.org.in'}</code> in your terminal, or
                </li>
                <li>
                  Add <code>ADMIN_EMAILS={signedInUser?.email || 'you@amritasai.org.in'}</code> to{' '}
                  <code>.env.local</code> and restart <code>npm run dev</code>.
                </li>
              </ul>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <SpecularButton
              href="/paths"
              variant="blue"
              size="custom"
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              <ArrowLeft className="h-4 w-4" /> Return to Student Portal
            </SpecularButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminShell
      adminUser={{
        uid: check.admin.uid,
        displayName: check.admin.displayName,
        email: check.admin.email,
        role: check.admin.role,
        avatarSeed: check.admin.profile?.avatar_seed,
      }}
    >
      {children}
    </AdminShell>
  );
}
