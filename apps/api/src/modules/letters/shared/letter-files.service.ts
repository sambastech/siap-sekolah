import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { detectPpdbDocMime } from '../../ppdb/shared/ppdb-documents.util.js';

export const MAX_LETTER_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES_PER_LETTER = 10;
const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'letters');
const EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export interface UploadedLetterFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

export type LetterOwner = { incomingLetterId: string } | { outgoingLetterId: string };

export function fileView(f: {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
}) {
  return {
    id: f.id,
    originalName: f.originalName,
    mimeType: f.mimeType,
    size: f.size,
    createdAt: f.createdAt.toISOString(),
  };
}

@Injectable()
export class LetterFilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async attach(access: Access, owner: LetterOwner, file: UploadedLetterFile | undefined) {
    if (!file?.buffer?.length) throw new BadRequestException('File wajib diunggah');
    if (file.buffer.length > MAX_LETTER_FILE_BYTES) {
      throw new BadRequestException('Ukuran file maksimal 5 MB');
    }
    const mime = detectPpdbDocMime(file.buffer);
    if (!mime) throw new BadRequestException('File harus PDF, PNG, JPG, atau WebP');
    const count = await this.prisma.letterFile.count({ where: owner });
    if (count >= MAX_FILES_PER_LETTER) {
      throw new BadRequestException(`Maksimal ${MAX_FILES_PER_LETTER} lampiran per surat`);
    }
    const storedName = `${access.schoolId}/${randomUUID()}.${EXT[mime]}`;
    const target = path.join(STORAGE_ROOT, storedName);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.buffer);
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.letterFile.create({
        data: {
          ...owner,
          schoolId: access.schoolId,
          originalName: (file.originalname || 'lampiran').slice(0, 200),
          mimeType: mime,
          size: file.buffer.length,
          storedName,
          createdById: access.userId,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.file.upload',
        entity: 'letter_file',
        entityId: created.id,
        after: { ...owner, name: created.originalName, size: created.size },
      });
      return created;
    });
    return fileView(row);
  }

  async read(schoolId: string, owner: LetterOwner, fileId: string) {
    const row = await this.prisma.letterFile.findFirst({
      where: { id: fileId, schoolId, ...owner },
    });
    if (!row) throw new NotFoundException('Lampiran tidak ditemukan');
    try {
      return { row, buffer: await readFile(path.join(STORAGE_ROOT, row.storedName)) };
    } catch {
      throw new NotFoundException('File lampiran tidak ditemukan');
    }
  }
}
