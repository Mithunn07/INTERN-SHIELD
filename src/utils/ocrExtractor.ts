import { createWorker } from 'tesseract.js';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = ALLOWED_IMAGE_TYPES.includes(file.type);

  if (!hasAllowedMime && !hasAllowedExt) {
    return 'Unsupported image format. Please upload a PNG, JPG, JPEG, or WEBP screenshot.';
  }
  if (file.size === 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image file size exceeds the 10 MB limit.';
  }
  return null;
}

export async function extractTextFromScreenshot(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const worker = await createWorker('eng', 1, {
    logger: (message) => {
      if (message.status === 'recognizing text' && typeof message.progress === 'number') {
        onProgress?.(Math.round(message.progress * 100));
      }
    },
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(file);
    const cleaned = text.replace(/\n{3,}/g, '\n\n').trim();

    if (cleaned.length < 20) {
      throw new Error(
        'Could not recognize readable text from this screenshot. Please upload a sharper image or paste the offer text directly.'
      );
    }

    onProgress?.(100);
    return cleaned;
  } catch (err) {
    if (err instanceof Error && err.message.includes('Could not recognize')) {
      throw err;
    }
    throw new Error(
      err instanceof Error
        ? `OCR extraction failed: ${err.message}`
        : 'Unable to read text from this image. Please try a clearer screenshot.'
    );
  } finally {
    await worker.terminate();
  }
}

