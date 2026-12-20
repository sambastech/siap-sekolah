import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BadRequestException, NotFoundException } from '@nestjs/common';

export const MAX_PPDB_DOC_BYTES = 1024 * 1024;
export const MAX_PPDB_DOCS_PER_APPLICANT = 8;

export const PPDB_DOC_TYPES = ['AKTA', 'KK', 'SKL', 'RAPOR', 'PIAGAM', 'LAINNYA'] as const;
export type PpdbDocType = (typeof PPDB_DOC_TYPES)[number];

export interface UploadedPpdbFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

export interface StoredPpdbDocument {
  id: string;
  docType: PpdbDocType;
  originalName: string;
  mimeType: string;
  size: number;
  storedName: string;
  uploadedAt: string;
}

export type PublicPpdbDocumentView = Omit<StoredPpdbDocument, 'storedName'>;

const EXT_BY_MIME: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'ppdb');

export function detectPpdbDocMime(buf: Buffer): string | null {
  if (buf.length < 5) return null;
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d) {
    return 'application/pdf';
  }
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function normalizePpdbDocType(raw: string | undefined): PpdbDocType {
  if ((PPDB_DOC_TYPES as readonly string[]).includes(raw ?? '')) return raw as PpdbDocType;
  throw new BadRequestException(`Jenis berkas harus salah satu: ${PPDB_DOC_TYPES.join(', ')}`);
}

export function parseStoredDocuments(raw: unknown): StoredPpdbDocument[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (d): d is StoredPpdbDocument =>
      typeof d === 'object' &&
      d !== null &&
      typeof (d as StoredPpdbDocument).id === 'string' &&
      typeof (d as StoredPpdbDocument).storedName === 'string',
  );
}

export function toDocumentView(d: StoredPpdbDocument): PublicPpdbDocumentView {
  return {
    id: d.id,
    docType: d.docType,
    originalName: d.originalName,
    mimeType: d.mimeType,
    size: d.size,
    uploadedAt: d.uploadedAt,
  };
}

export function toDocumentViews(raw: unknown): PublicPpdbDocumentView[] {
  return parseStoredDocuments(raw).map(toDocumentView);
}

function safeDocPath(schoolId: string, applicantId: string, storedName: string): string {
  const baseName = path.basename(storedName);
  const dir = path.resolve(STORAGE_ROOT, path.basename(schoolId), path.basename(applicantId));
  const full = path.resolve(dir, baseName);
  if (!full.startsWith(dir + path.sep)) {
    throw new BadRequestException('Nama berkas tidak valid');
  }
  return full;
}

export async function savePpdbDocument(
  schoolId: string,
  applicantId: string,
  docType: PpdbDocType,
  file: UploadedPpdbFile | undefined,
): Promise<StoredPpdbDocument> {
  if (!file || !file.buffer || file.size === 0) {
    throw new BadRequestException('File berkas wajib dipilih');
  }
  if (file.size > MAX_PPDB_DOC_BYTES) {
    throw new BadRequestException('Ukuran berkas maksimal 1 MB');
  }
  const mimeType = detectPpdbDocMime(file.buffer);
  if (!mimeType || !EXT_BY_MIME[mimeType]) {
    throw new BadRequestException('Format berkas harus PDF, JPG, PNG, atau WebP');
  }
  const id = randomUUID();
  const storedName = `${id}.${EXT_BY_MIME[mimeType]}`;
  const fullPath = safeDocPath(schoolId, applicantId, storedName);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, file.buffer);

  const safeOriginal = path.basename(file.originalname || storedName).slice(0, 120);
  return {
    id,
    docType,
    originalName: safeOriginal,
    mimeType,
    size: file.size,
    storedName,
    uploadedAt: new Date().toISOString(),
  };
}

export async function readPpdbDocumentBuffer(
  schoolId: string,
  applicantId: string,
  storedName: string,
): Promise<Buffer> {
  const fullPath = safeDocPath(schoolId, applicantId, storedName);
  try {
    return await readFile(fullPath);
  } catch {
    throw new NotFoundException('File berkas tidak ditemukan di penyimpanan');
  }
}
