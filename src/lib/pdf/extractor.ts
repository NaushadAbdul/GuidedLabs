export const MAX_PDF_FILE_BYTES = 80 * 1024 * 1024; // 80 MB
export const MIN_PAGE_TEXT_CHARS = 50;
export const MAX_OCR_PAGES = 40;

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
  headings: string[];
  charCount: number;
  needsOcr: boolean;
  ocrResolved?: boolean;
  unreadableReason?: string;
  ocrImageDataUrl?: string;
}

export interface PdfChunk {
  chunkIndex: number;
  startPage: number;
  endPage: number;
  text: string;
  headings: string[];
}

export interface PdfExtractionResult {
  fileName: string;
  fileSizeBytes: number;
  totalPages: number;
  pages: ExtractedPdfPage[];
  scannedPageNumbers: number[];
  unreadablePages: number[];
}

export function validatePdfFile(file: File): string | null {
  const isPdfType =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfType) {
    return 'Only PDF files (.pdf) are supported.';
  }
  if (file.size <= 0) {
    return 'The uploaded PDF file is empty.';
  }
  if (file.size > MAX_PDF_FILE_BYTES) {
    return `PDF file exceeds the ${Math.round(MAX_PDF_FILE_BYTES / (1024 * 1024))} MB limit.`;
  }
  return null;
}

interface PdfTextItemLike {
  str?: string;
  transform?: number[];
  height?: number;
  hasEOL?: boolean;
}

export function reconstructPageTextAndHeadings(items: PdfTextItemLike[]): {
  text: string;
  headings: string[];
} {
  if (!items.length) return { text: '', headings: [] };

  const lines: { y: number; text: string; maxHeight: number }[] = [];
  const heights: number[] = [];

  for (const item of items) {
    const str = item.str ?? '';
    if (!str.trim() && !item.hasEOL) continue;
    const y = Math.round((item.transform?.[5] ?? 0) / 3) * 3;
    const h = Math.abs(item.height || item.transform?.[0] || 11);
    if (str.trim()) heights.push(h);

    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= 3) {
      last.text += (last.text && str && !last.text.endsWith(' ') && !str.startsWith(' ') ? ' ' : '') + str;
      if (h > last.maxHeight) last.maxHeight = h;
    } else {
      lines.push({ y, text: str, maxHeight: h });
    }
  }

  const sortedHeights = [...heights].sort((a, b) => a - b);
  const medianHeight = sortedHeights[Math.floor(sortedHeights.length / 2)] || 11;

  const cleanLines: string[] = [];
  const headings: string[] = [];

  for (const line of lines) {
    const trimmed = line.text.replace(/\s+/g, ' ').trim();
    if (!trimmed) continue;
    cleanLines.push(trimmed);

    const isLargerFont = line.maxHeight >= medianHeight * 1.22 && trimmed.length <= 100;
    const isNumberedHeading =
      /^(?:chapter|unit|module|section|lesson)?\s*\d+(?:\.\d+)*[:.)\-\s]+[A-Z]/i.test(trimmed) &&
      trimmed.length <= 95;
    if ((isLargerFont || isNumberedHeading) && headings.length < 10) {
      headings.push(trimmed);
    }
  }

  return {
    text: cleanLines.join('\n'),
    headings,
  };
}

export async function extractPdfPagesInBrowser(
  file: File,
  onProgress?: (info: {
    processedPages: number;
    totalPages: number;
    scannedPages: number;
  }) => void,
  signal?: AbortSignal
): Promise<PdfExtractionResult> {
  const validationErr = validatePdfFile(file);
  if (validationErr) {
    throw new Error(validationErr);
  }

  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';

  const buffer = await file.arrayBuffer();
  let pdfDoc;
  try {
    pdfDoc = await pdfjs.getDocument({ data: buffer }).promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password/i.test(msg)) {
      throw new Error('This PDF is password-protected. Unlock it before uploading.');
    }
    throw new Error('Could not read PDF file. It may be corrupted or not a valid PDF.');
  }

  const totalPages = pdfDoc.numPages;
  if (totalPages === 0) {
    throw new Error('The uploaded PDF contains 0 pages.');
  }

  const pages: ExtractedPdfPage[] = [];
  const scannedPageNumbers: number[] = [];
  const unreadablePages: number[] = [];
  let ocrRenderedCount = 0;

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
    if (signal?.aborted) {
      throw new Error('PDF extraction cancelled by administrator.');
    }

    try {
      const page = await pdfDoc.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const { text, headings } = reconstructPageTextAndHeadings(
        textContent.items as PdfTextItemLike[]
      );
      const alphaCount = text.replace(/\s+/g, '').length;
      const needsOcr = alphaCount < MIN_PAGE_TEXT_CHARS;

      let ocrImageDataUrl: string | undefined;
      let unreadableReason: string | undefined;

      if (needsOcr) {
        scannedPageNumbers.push(pageNumber);
        if (ocrRenderedCount < MAX_OCR_PAGES && typeof document !== 'undefined') {
          try {
            const viewport = page.getViewport({ scale: 1.35 });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext('2d');
            if (ctx) {
              await page.render({ canvasContext: ctx, viewport, canvas }).promise;
              ocrImageDataUrl = canvas.toDataURL('image/jpeg', 0.8);
              ocrRenderedCount += 1;
            }
          } catch {
            unreadableReason = 'Could not render scanned page image for OCR.';
            unreadablePages.push(pageNumber);
          }
        } else if (ocrRenderedCount >= MAX_OCR_PAGES) {
          unreadableReason = `Exceeded ${MAX_OCR_PAGES}-page scanned OCR cap for a single upload.`;
          unreadablePages.push(pageNumber);
        }
      }

      pages.push({
        pageNumber,
        text,
        headings,
        charCount: alphaCount,
        needsOcr,
        unreadableReason,
        ocrImageDataUrl,
      });
    } catch {
      unreadablePages.push(pageNumber);
      pages.push({
        pageNumber,
        text: '',
        headings: [],
        charCount: 0,
        needsOcr: true,
        unreadableReason: 'Page extraction failed due to corrupted page stream.',
      });
    }

    onProgress?.({
      processedPages: pageNumber,
      totalPages,
      scannedPages: scannedPageNumbers.length,
    });
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    totalPages,
    pages,
    scannedPageNumbers,
    unreadablePages,
  };
}

export function chunkPdfPages(
  pages: ExtractedPdfPage[],
  targetPagesPerChunk = 15,
  maxCharsPerChunk = 26000
): PdfChunk[] {
  const chunks: PdfChunk[] = [];
  let currentPages: ExtractedPdfPage[] = [];
  let currentChars = 0;

  const flush = () => {
    if (currentPages.length === 0) return;
    const startPage = currentPages[0].pageNumber;
    const endPage = currentPages[currentPages.length - 1].pageNumber;
    const headings = Array.from(
      new Set(currentPages.flatMap((p) => p.headings))
    ).slice(0, 20);
    const text = currentPages
      .map((p) => {
        const body = p.text.trim()
          ? p.text.trim()
          : `[Page ${p.pageNumber}: ${p.unreadableReason || 'Insufficient extractable text'}]`;
        return `--- PAGE ${p.pageNumber} ---\n${body}`;
      })
      .join('\n\n');

    chunks.push({
      chunkIndex: chunks.length,
      startPage,
      endPage,
      text,
      headings,
    });
    currentPages = [];
    currentChars = 0;
  };

  for (const page of pages) {
    const pageLen = page.text.length + 40;
    const wouldExceedPages = currentPages.length >= targetPagesPerChunk;
    const wouldExceedChars = currentPages.length > 0 && currentChars + pageLen > maxCharsPerChunk;

    if (wouldExceedPages || wouldExceedChars) {
      flush();
    }

    currentPages.push(page);
    currentChars += pageLen;
  }

  flush();
  return chunks;
}
