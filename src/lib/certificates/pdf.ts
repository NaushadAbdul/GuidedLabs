import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export async function generateCertificatePdf(params: {
  certificateCode: string;
  studentName: string;
  courseTitle: string;
  issuedAt: string;
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 Landscape
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Deep Navy Background
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.035, 0.055, 0.11),
  });

  // Inner Card Border
  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: rgb(0.388, 0.4, 0.945),
    borderWidth: 2,
    color: rgb(0.055, 0.086, 0.165),
  });

  // Top Accent Bar
  page.drawRectangle({
    x: 28,
    y: height - 38,
    width: width - 56,
    height: 10,
    color: rgb(0.545, 0.361, 0.965),
  });

  // Header Branding
  page.drawText('AMRITA SAI CODEQUEST', {
    x: 72,
    y: height - 96,
    size: 16,
    font: fontBold,
    color: rgb(0.52, 0.62, 1.0),
  });

  page.drawText('CERTIFICATE OF COURSE COMPLETION', {
    x: 72,
    y: height - 150,
    size: 28,
    font: fontBold,
    color: rgb(0.96, 0.97, 0.99),
  });

  page.drawText('This certifies that', {
    x: 72,
    y: height - 205,
    size: 14,
    font: fontRegular,
    color: rgb(0.68, 0.74, 0.85),
  });

  page.drawText(params.studentName, {
    x: 72,
    y: height - 252,
    size: 34,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawLine({
    start: { x: 72, y: height - 266 },
    end: { x: width - 160, y: height - 266 },
    thickness: 1.5,
    color: rgb(0.388, 0.4, 0.945),
  });

  page.drawText('has satisfied all interactive lesson and coding assessment requirements for', {
    x: 72,
    y: height - 305,
    size: 14,
    font: fontRegular,
    color: rgb(0.68, 0.74, 0.85),
  });

  page.drawText(params.courseTitle, {
    x: 72,
    y: height - 348,
    size: 24,
    font: fontBold,
    color: rgb(0.65, 0.78, 1.0),
  });

  const formattedDate = new Date(params.issuedAt).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  page.drawText(`Issued On: ${formattedDate}`, {
    x: 72,
    y: 120,
    size: 12,
    font: fontRegular,
    color: rgb(0.82, 0.86, 0.93),
  });

  page.drawText(`Certificate ID: ${params.certificateCode}`, {
    x: 72,
    y: 98,
    size: 12,
    font: fontBold,
    color: rgb(0.52, 0.9, 0.76),
  });

  page.drawText(
    'Note: Platform completion credential for Amrita Sai CodeQuest. Does not represent formal university degree credit.',
    {
      x: 72,
      y: 54,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.55, 0.61, 0.72),
    }
  );

  return await pdfDoc.save();
}
