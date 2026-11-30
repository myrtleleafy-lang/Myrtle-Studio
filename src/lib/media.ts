import { BLUEPRINT_LIMITS } from '../types/models';

export async function processUploadedMedia(file: File): Promise<{
  dataUrl: string;
  isGif: boolean;
}> {
  const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');

  if (isGif) {
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length > BLUEPRINT_LIMITS.MEDIA_URL_MAX) {
      throw new Error(
        'This GIF file is larger than 350 KB for direct storage. Please use a smaller GIF or paste a direct GIF URL instead.'
      );
    }
    return { dataUrl, isGif: true };
  }

  // Resize static images (PNG/JPEG/WebP) smoothly to stay well within Firestore bounds
  const rawUrl = await readFileAsDataUrl(file);
  const compressed = await compressStaticImage(rawUrl, 1200, 0.82);
  if (compressed.length > BLUEPRINT_LIMITS.MEDIA_URL_MAX) {
    const tighter = await compressStaticImage(rawUrl, 800, 0.68);
    if (tighter.length > BLUEPRINT_LIMITS.MEDIA_URL_MAX) {
      throw new Error('Image is still too large after compression. Please choose a smaller file or paste an image URL.');
    }
    return { dataUrl: tighter, isGif: false };
  }
  return { dataUrl: compressed, isGif: false };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function compressStaticImage(
  src: string,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Invalid image file.'));
    img.src = src;
  });
}

export function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
