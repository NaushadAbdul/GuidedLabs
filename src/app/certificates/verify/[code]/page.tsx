import Link from 'next/link';
import { Award, CheckCircle2, Download, ShieldAlert } from 'lucide-react';
import { AcademyLogo } from '@/components/shared/brand/AcademyLogo';
import { getAdminDb } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export default async function CertificateVerifyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const db = getAdminDb();

  let cert: {
    certificate_code: string;
    student_name: string;
    course_slug: string;
    course_title: string;
    issued_at: string;
  } | null = null;

  if (db) {
    const snap = await db.collection('certificates').doc(code.trim()).get();
    if (snap.exists) {
      const d = snap.data()!;
      cert = {
        certificate_code: d.certificate_code,
        student_name: d.student_name,
        course_slug: d.course_slug,
        course_title: d.course_title,
        issued_at: d.issued_at,
      };
    }
  }

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary">
      <div className="mx-auto max-w-xl rounded-xl border border-border-subtle bg-bg-secondary p-8 shadow-card">
        <Link href="/">
          <AcademyLogo size={34} />
        </Link>

        {cert ? (
          <div className="mt-6 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#2D6BA3]/25 bg-[#DBE3E9] px-3 py-1 text-xs font-semibold text-[#2D6BA3] dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Verified Platform Certificate
            </div>
            <h1 className="font-display text-2xl font-bold text-[#2D6BA3] dark:text-text-primary">{cert.course_title}</h1>
            <p className="text-sm text-text-secondary">
              Awarded to <strong className="text-text-primary">{cert.student_name}</strong> on{' '}
              {new Date(cert.issued_at).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
              .
            </p>
            <div className="rounded-lg border border-border-subtle bg-bg-primary p-4 font-mono text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#2D6BA3] dark:text-emerald-300">
                <Award className="h-4 w-4" />
                <span>Certificate ID: {cert.certificate_code}</span>
              </div>
              <p className="mt-2 font-sans text-[11px] text-text-muted">
                Issued upon completing all required interactive lessons and automated exercises on
                Amrita Sai. Does not represent formal university degree credit.
              </p>
            </div>
            <a
              href={`/api/certificates/${cert.certificate_code}/pdf`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2D6BA3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#215382]"
            >
              <Download className="h-4 w-4" /> Download PDF Certificate
            </a>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#B42318]/25 bg-[#FEECEC] px-3 py-1 text-xs font-semibold text-[#B42318] dark:bg-rose-500/15 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4" /> Certificate Not Found
            </div>
            <h1 className="font-display text-xl font-bold text-text-primary">
              No certificate matches ID &ldquo;{code}&rdquo;
            </h1>
            <p className="text-sm text-text-secondary">
              Check the certificate code carefully or ensure Firebase Admin is configured.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
