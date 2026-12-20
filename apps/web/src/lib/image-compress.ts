export const MAX_PPDB_DOC_BYTES = 1024 * 1024;

const ALLOWED_PDF = 'application/pdf';
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca file gambar'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Gagal mengompresi gambar'));
        else resolve(blob);
      },
      mime,
      quality,
    );
  });
}

export async function preparePpdbDocumentFile(file: File): Promise<File> {
  const isPdf = file.type === ALLOWED_PDF || file.name.toLowerCase().endsWith('.pdf');
  if (isPdf) {
    if (file.size > MAX_PPDB_DOC_BYTES) {
      throw new Error('Ukuran file PDF maksimal 1 MB');
    }
    return file;
  }

  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    throw new Error('Format berkas harus PDF, JPG, PNG, atau WebP');
  }

  const img = await loadImage(file);
  const maxDim = 1600;
  let width = img.naturalWidth;
  let height = img.naturalHeight;
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung kompresi gambar');
  ctx.drawImage(img, 0, 0, width, height);

  const qualities = [0.82, 0.7, 0.55, 0.4];
  let bestBlob: Blob | null = null;
  for (const q of qualities) {
    const blob = await canvasToBlob(canvas, 'image/jpeg', q);
    bestBlob = blob;
    if (blob.size <= MAX_PPDB_DOC_BYTES) break;
  }

  if (!bestBlob || bestBlob.size > MAX_PPDB_DOC_BYTES) {
    throw new Error('Gambar masih melebihi 1 MB setelah dikompresi, gunakan resolusi lebih kecil');
  }

  const base = file.name.replace(/\.[^.]+$/, '') || 'berkas';
  return new File([bestBlob], `${base}.jpg`, { type: 'image/jpeg' });
}

export function formatBytesKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function compressThemePreviewImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    throw new Error('Gambar pratinjau harus berformat JPG, PNG, atau WebP.');
  }
  const img = await loadImage(file);
  const maxDim = 960;
  let width = img.naturalWidth;
  let height = img.naturalHeight;
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung kompresi gambar.');
  ctx.drawImage(img, 0, 0, width, height);

  const maxBytes = 180 * 1024;
  let bestBlob: Blob | null = null;
  for (const q of [0.8, 0.65, 0.5, 0.35]) {
    const blob = await canvasToBlob(canvas, 'image/jpeg', q);
    bestBlob = blob;
    if (blob.size <= maxBytes) break;
  }
  if (!bestBlob) throw new Error('Gagal mengompresi gambar pratinjau.');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca hasil kompresi gambar.'));
    reader.readAsDataURL(bestBlob);
  });
}
