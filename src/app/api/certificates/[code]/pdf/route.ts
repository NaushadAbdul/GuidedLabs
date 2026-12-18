import { NextResponse } from 'next/server';
import { generateCertificatePdf } from '@/lib/certificates/pdf';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: 'Firebase Admin not configured.' }, { status: 503 });
  }

  const snap = await db.collection('certificates').doc(code.trim()).get();
  if (!snap.exists) {
    return NextResponse.json({ error: 'Certificate not found.' }, { status: 404 });
  }

  const cert = snap.data()!;
  const pdfBytes = await generateCertificatePdf({
    certificateCode: cert.certificate_code,
    studentName: cert.student_name,
    courseTitle: cert.course_title,
    issuedAt: cert.issued_at,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${cert.certificate_code}.pdf"`,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
