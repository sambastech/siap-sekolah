import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { detectImageMime } from '../../system/branding/school-branding.service.js';

export const MAX_WEBSITE_MEDIA_BYTES = 4 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILENAME_RE = /^[a-z0-9_-]+\.(png|jpg|webp)$/i;
const MEDIA_ROOT = path.resolve(process.cwd(), 'storage', 'website-media');

const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

export interface UploadedWebsiteMediaFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class WebsiteMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async uploadMedia(
    access: Access,
    file: UploadedWebsiteMediaFile | undefined,
  ): Promise<{ url: string; mime: string; size: number }> {
    if (!file?.buffer || file.buffer.length === 0) {
      throw new BadRequestException('File gambar wajib diunggah');
    }
    if (file.size > MAX_WEBSITE_MEDIA_BYTES || file.buffer.length > MAX_WEBSITE_MEDIA_BYTES) {
      throw new BadRequestException('Ukuran file gambar maksimal 4 MB');
    }
    const mime = detectImageMime(file.buffer);
    if (!mime) {
      throw new BadRequestException('Format gambar harus PNG, JPG, atau WebP yang valid');
    }

    const ext = EXT_BY_MIME[mime];
    const filename = `${randomUUID()}.${ext}`;
    const dir = path.join(MEDIA_ROOT, access.schoolId);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), file.buffer);

    const url = `/api/public/blog/media/${access.schoolId}/${filename}`;
    await this.audit.logAccess(this.prisma, access, {
      action: 'blog.media.upload',
      entity: 'website_media',
      entityId: filename,
      after: { url, mime, size: file.buffer.length },
    });

    return { url, mime, size: file.buffer.length };
  }

  async resolvePublicMedia(
    schoolId: string,
    filename: string,
  ): Promise<{ filePath: string; mime: string }> {
    if (!UUID_RE.test(schoolId) || !FILENAME_RE.test(filename)) {
      throw new NotFoundException('Media tidak ditemukan');
    }
    const safeRoot = path.resolve(MEDIA_ROOT, schoolId);
    const resolved = path.resolve(safeRoot, filename);
    if (!resolved.startsWith(`${safeRoot}${path.sep}`)) {
      throw new NotFoundException('Media tidak ditemukan');
    }
    try {
      const stat = await fs.stat(resolved);
      if (!stat.isFile()) throw new NotFoundException('Media tidak ditemukan');
    } catch {
      throw new NotFoundException('Media tidak ditemukan');
    }
    const ext = path.extname(filename).slice(1).toLowerCase();
    return { filePath: resolved, mime: MIME_BY_EXT[ext] ?? 'application/octet-stream' };
  }
}
