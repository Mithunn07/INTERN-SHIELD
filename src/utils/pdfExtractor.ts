import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export function validatePdfFile(file: File): string | null {
  const isPdfMime = file.type === 'application/pdf';
  const hasPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !hasPdfExt) {
    return 'Invalid file type. Please upload a valid PDF (.pdf) document.';
  }
  if (file.size === 0) {
    return 'The selected PDF file is empty.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return 'PDF file size exceeds the 10 MB limit.';
  }
  return null;
}

export async function extractTextFromPdf(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const validationError = validatePdfFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    onProgress?.(10);
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdf = await loadingTask.promise;

    if (!pdf || pdf.numPages === 0) {
      throw new Error('This PDF contains no readable pages.');
    }

    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const strings = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pageTexts.push(strings.join(' '));
      onProgress?.(10 + Math.round((pageNum / pdf.numPages) * 85));
    }

    const combined = pageTexts.join('\n\n').replace(/[^\S\n]+/g, ' ').trim();
    onProgress?.(100);

    if (combined.length < 20) {
      throw new Error(
        'No selectable text was found in this PDF. If it is a scanned document or image-only PDF, take a screenshot and use the Upload Screenshot (OCR) tab instead.'
      );
    }

    return combined;
  } catch (err) {
    if (err instanceof Error && err.message.includes('No selectable text')) {
      throw err;
    }
    throw new Error(
      err instanceof Error
        ? `Could not extract text from PDF: ${err.message}`
        : 'Unable to read this PDF file. Please ensure it is not password-protected or corrupted.'
    );
  }
}

