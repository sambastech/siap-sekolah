import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { LetterheadService } from '../../system/letterhead/letterhead.service.js';
import { LettersDirectoryService } from '../shared/letters-directory.service.js';
import { fillPlaceholders, LETTER_PRESETS, PLACEHOLDERS } from './letter-presets.js';
import type { LetterTemplateDto, RenderTemplateDto } from '../shared/dto/letters.dto.js';

const select = {
  id: true,
  name: true,
  subject: true,
  body: true,
  audience: true,
  classificationId: true,
  isActive: true,
} as const;

const longDate = (d: Date) =>
  d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

@Injectable()
export class LetterTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly directory: LettersDirectoryService,
    private readonly letterhead: LetterheadService,
  ) {}

  async list(access: Access) {
    const data = await this.prisma.letterTemplate.findMany({
      where: { schoolId: access.schoolId },
      select,
      orderBy: { name: 'asc' },
    });
    return { data, placeholders: PLACEHOLDERS };
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Nama template sudah dipakai');
    }
    throw e;
  }

  private async data(access: Access, dto: LetterTemplateDto) {
    if (dto.classificationId)
      await this.directory.assertClassification(access.schoolId, dto.classificationId);
    return {
      name: dto.name.trim(),
      subject: dto.subject.trim(),
      body: dto.body.trim(),
      audience: dto.audience,
      classificationId: dto.classificationId ?? null,
      isActive: dto.isActive ?? true,
    };
  }

  async create(access: Access, dto: LetterTemplateDto) {
    const data = await this.data(access, dto);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.letterTemplate.create({
          data: { ...data, schoolId: access.schoolId },
          select,
        });
        await this.audit.logAccess(tx, access, {
          action: 'letters.template.create',
          entity: 'letter_template',
          entityId: row.id,
          after: { name: row.name, audience: row.audience },
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async update(access: Access, id: string, dto: LetterTemplateDto) {
    const before = await this.prisma.letterTemplate.findFirst({
      where: { id, schoolId: access.schoolId },
      select,
    });
    if (!before) throw new NotFoundException('Template tidak ditemukan');
    const data = await this.data(access, dto);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.letterTemplate.update({ where: { id }, data, select });
        await this.audit.logAccess(tx, access, {
          action: 'letters.template.update',
          entity: 'letter_template',
          entityId: id,
          before,
          after: row,
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async installPresets(access: Access) {
    const existing = await this.prisma.letterTemplate.findMany({
      where: { schoolId: access.schoolId },
      select: { name: true },
    });
    const taken = new Set(existing.map((t) => t.name));
    const missing = LETTER_PRESETS.filter((p) => !taken.has(p.name));
    if (missing.length) {
      await this.prisma.$transaction(async (tx) => {
        await tx.letterTemplate.createMany({
          data: missing.map((p) => ({ ...p, schoolId: access.schoolId })),
        });
        await this.audit.logAccess(tx, access, {
          action: 'letters.template.create',
          entity: 'letter_template',
          after: { presets: missing.map((p) => p.name) },
        });
      });
    }
    return { created: missing.length };
  }

  async people(access: Access, audience: string, search: string | undefined) {
    const q = search?.trim();
    if (audience === 'TEACHER') {
      const rows = await this.prisma.teacher.findMany({
        where: {
          schoolId: access.schoolId,
          status: 'ACTIVE',
          ...(q
            ? {
                OR: [{ name: { contains: q, mode: 'insensitive' } }, { nip: { contains: q } }],
              }
            : {}),
        },
        select: { id: true, name: true, nip: true },
        orderBy: { name: 'asc' },
        take: 20,
      });
      return rows.map((r) => ({ id: r.id, name: r.name, code: r.nip }));
    }
    const rows = await this.prisma.student.findMany({
      where: {
        schoolId: access.schoolId,
        status: 'ACTIVE',
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { nis: { contains: q } },
                { nisn: { contains: q } },
              ],
            }
          : {}),
      },
      select: { id: true, name: true, nis: true },
      orderBy: { name: 'asc' },
      take: 20,
    });
    return rows.map((r) => ({ id: r.id, name: r.name, code: r.nis }));
  }

  private async studentValues(schoolId: string, id: string) {
    const s = await this.prisma.student.findFirst({
      where: { id, schoolId },
      select: {
        name: true,
        nis: true,
        nisn: true,
        gender: true,
        birthDate: true,
        enrollments: {
          where: { status: 'ACTIVE' },
          select: { classroom: { select: { name: true } } },
          orderBy: { startDate: 'desc' },
          take: 1,
        },
      },
    });
    if (!s) throw new BadRequestException('Siswa tidak ditemukan');
    return {
      'siswa.nama': s.name,
      'siswa.nis': s.nis,
      'siswa.nisn': s.nisn ?? '-',
      'siswa.kelas': s.enrollments[0]?.classroom.name ?? '-',
      'siswa.jenis_kelamin': s.gender === 'MALE' ? 'Laki-laki' : 'Perempuan',
      'siswa.tanggal_lahir': s.birthDate ? longDate(s.birthDate) : '-',
    };
  }

  private async teacherValues(schoolId: string, id: string) {
    const t = await this.prisma.teacher.findFirst({
      where: { id, schoolId },
      select: { name: true, nip: true, nuptk: true },
    });
    if (!t) throw new BadRequestException('Pegawai tidak ditemukan');
    return {
      'pegawai.nama': t.name,
      'pegawai.nip': t.nip ?? '-',
      'pegawai.nuptk': t.nuptk ?? '-',
    };
  }

  async render(access: Access, dto: RenderTemplateDto) {
    const tpl = await this.prisma.letterTemplate.findFirst({
      where: { id: dto.templateId, schoolId: access.schoolId, isActive: true },
      select,
    });
    if (!tpl) throw new NotFoundException('Template tidak ditemukan');
    if (tpl.audience === 'STUDENT' && !dto.studentId)
      throw new BadRequestException('Pilih siswa untuk template ini');
    if (tpl.audience === 'TEACHER' && !dto.teacherId)
      throw new BadRequestException('Pilih pegawai untuk template ini');
    const lh = await this.letterhead.resolved(access.schoolId);
    const date = dto.letterDate ?? new Date().toISOString().slice(0, 10);
    const values: Record<string, string> = {
      'sekolah.nama': lh.schoolName,
      'sekolah.npsn': lh.npsn ?? '-',
      'sekolah.alamat': lh.address ?? '-',
      'kepala.nama': lh.principalName ?? '-',
      'kepala.nip': lh.principalNip ?? '-',
      'kepala.jabatan': lh.principalTitle,
      tanggal: longDate(new Date(`${date}T00:00:00.000Z`)),
      ...(tpl.audience === 'STUDENT' && dto.studentId
        ? await this.studentValues(access.schoolId, dto.studentId)
        : {}),
      ...(tpl.audience === 'TEACHER' && dto.teacherId
        ? await this.teacherValues(access.schoolId, dto.teacherId)
        : {}),
    };
    return {
      templateId: tpl.id,
      classificationId: tpl.classificationId,
      letterDate: date,
      subject: fillPlaceholders(tpl.subject, values),
      body: fillPlaceholders(tpl.body, values),
    };
  }
}
