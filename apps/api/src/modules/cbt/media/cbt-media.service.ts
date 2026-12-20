import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CbtMediaKind } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { detectImageMime } from '../../system/branding/school-branding.service.js';
import { mediaIds, readContent } from '../questions/cbt-question-types.js';
import type { LayoutItem } from '../shared/cbt-shared.js';

export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'cbt');

const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
};

export interface UploadedMediaFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

export function detectAudioMime(b: Buffer): string | null {
  if (b.length < 12) return null;
  const ascii = (from: number, to: number) => b.subarray(from, to).toString('latin1');
  if (ascii(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (ascii(4, 8) === 'ftyp') return 'audio/mp4';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'audio/wav';
  return null;
}

@Injectable()
export class CbtMediaService {
  constructor(private readonly prisma: PrismaService) {}

  async upload(access: Access, file: UploadedMediaFile | undefined) {
    if (!file?.buffer?.length) throw new BadRequestException('File wajib diunggah');
    const image = detectImageMime(file.buffer);
    const audio = image ? null : detectAudioMime(file.buffer);
    const mime = image ?? audio;
    if (!mime) {
      throw new BadRequestException(
        'Format harus gambar (PNG/JPG/WebP) atau audio (MP3/OGG/M4A/WAV)',
      );
    }
    const kind: CbtMediaKind = image ? 'IMAGE' : 'AUDIO';
    const max = kind === 'IMAGE' ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
    if (file.buffer.length > max) {
      throw new BadRequestException(
        kind === 'IMAGE' ? 'Ukuran gambar maksimal 1 MB' : 'Ukuran audio maksimal 10 MB',
      );
    }
    const storedName = `${access.schoolId}/${randomUUID()}.${EXT[mime]}`;
    const target = path.join(STORAGE_ROOT, storedName);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.buffer);
    const row = await this.prisma.cbtMedia.create({
      data: {
        schoolId: access.schoolId,
        kind,
        mimeType: mime,
        size: file.buffer.length,
        storedName,
        originalName: (file.originalname || 'media').slice(0, 200),
        createdById: access.userId,
      },
    });
    return { id: row.id, kind: row.kind, mimeType: row.mimeType, size: row.size };
  }

  async assertOwned(schoolId: string, images: string[], audio: string[]) {
    const ids = [...new Set([...images, ...audio])];
    if (!ids.length) return;
    const rows = await this.prisma.cbtMedia.findMany({
      where: { schoolId, id: { in: ids } },
      select: { id: true, kind: true },
    });
    const kind = new Map(rows.map((r) => [r.id, r.kind]));
    if (
      images.some((id) => kind.get(id) !== 'IMAGE') ||
      audio.some((id) => kind.get(id) !== 'AUDIO')
    ) {
      throw new BadRequestException('Media soal tidak ditemukan');
    }
  }

  private async file(schoolId: string, id: string) {
    const row = await this.prisma.cbtMedia.findFirst({ where: { id, schoolId } });
    if (!row) throw new NotFoundException('Media tidak ditemukan');
    try {
      return { row, buffer: await readFile(path.join(STORAGE_ROOT, row.storedName)) };
    } catch {
      throw new NotFoundException('File media tidak ditemukan');
    }
  }

  staffFile(access: Access, id: string) {
    return this.file(access.schoolId, id);
  }

  private async activeAttempt(schoolId: string, studentId: string, examId: string) {
    const attempt = await this.prisma.cbtAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
    if (!attempt || attempt.schoolId !== schoolId)
      throw new NotFoundException('Ujian belum dimulai');
    if (attempt.submittedAt || attempt.deadlineAt <= new Date()) {
      throw new ForbiddenException('Ujian sudah selesai');
    }
    const layout = attempt.layout as unknown as LayoutItem[];
    const questions = await this.prisma.cbtQuestion.findMany({
      where: { id: { in: layout.map((l) => l.questionId) } },
      select: { content: true },
    });
    return { attempt, questions: questions.map((q) => readContent(q.content).media) };
  }

  async portalFile(schoolId: string, studentId: string, examId: string, mediaId: string) {
    const { questions } = await this.activeAttempt(schoolId, studentId, examId);
    if (!questions.some((m) => mediaIds(m).all.includes(mediaId))) {
      throw new NotFoundException('Media tidak ditemukan');
    }
    return this.file(schoolId, mediaId);
  }

  async play(schoolId: string, studentId: string, examId: string, mediaId: string) {
    const { attempt, questions } = await this.activeAttempt(schoolId, studentId, examId);
    const media = questions.find((m) => m.audio === mediaId);
    if (!media) throw new NotFoundException('Audio tidak ditemukan');
    const plays = (attempt.audioPlays ?? {}) as Record<string, number>;
    const played = plays[mediaId] ?? 0;
    if (media.audioMaxPlays > 0 && played >= media.audioMaxPlays) {
      throw new ConflictException('Batas putar audio sudah habis');
    }
    const next = { ...plays, [mediaId]: played + 1 };
    await this.prisma.cbtAttempt.update({ where: { id: attempt.id }, data: { audioPlays: next } });
    return { played: played + 1, maxPlays: media.audioMaxPlays };
  }
}
