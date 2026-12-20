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
import { classStudents, requireClassroomTerm } from '../shared/academic-shared.js';
import type {
  ExtracurricularDto,
  SaveExtracurricularMembersDto,
} from '../shared/dto/extracurricular.dto.js';

const select = {
  id: true,
  name: true,
  coachName: true,
  isMandatory: true,
  isActive: true,
} as const;

@Injectable()
export class ExtracurricularsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(access: Access) {
    return this.prisma.academicExtracurricular.findMany({
      where: { schoolId: access.schoolId },
      select,
      orderBy: [{ isMandatory: 'desc' }, { name: 'asc' }],
    });
  }

  private async find(access: Access, id: string) {
    const row = await this.prisma.academicExtracurricular.findFirst({
      where: { id, schoolId: access.schoolId },
      select,
    });
    if (!row) throw new NotFoundException('Ekstrakurikuler tidak ditemukan');
    return row;
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Nama ekstrakurikuler sudah dipakai');
    }
    throw e;
  }

  private data(dto: ExtracurricularDto) {
    return {
      name: dto.name.trim(),
      coachName: dto.coachName?.trim() || null,
      isMandatory: dto.isMandatory ?? false,
      isActive: dto.isActive ?? true,
    };
  }

  async create(access: Access, dto: ExtracurricularDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.academicExtracurricular.create({
          data: { ...this.data(dto), schoolId: access.schoolId },
          select,
        });
        await this.audit.logAccess(tx, access, {
          action: 'academic.extracurricular.create',
          entity: 'academic_extracurricular',
          entityId: row.id,
          after: row,
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async update(access: Access, id: string, dto: ExtracurricularDto) {
    const before = await this.find(access, id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.academicExtracurricular.update({
          where: { id },
          data: this.data(dto),
          select,
        });
        await this.audit.logAccess(tx, access, {
          action: 'academic.extracurricular.update',
          entity: 'academic_extracurricular',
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

  async ensureScouting(access: Access) {
    const existing = await this.prisma.academicExtracurricular.findFirst({
      where: { schoolId: access.schoolId, name: { equals: 'Pramuka', mode: 'insensitive' } },
      select,
    });
    if (existing) {
      if (existing.isMandatory && existing.isActive) return existing;
      return this.update(access, existing.id, { ...existing, isMandatory: true, isActive: true });
    }
    return this.create(access, { name: 'Pramuka', isMandatory: true });
  }

  async members(access: Access, id: string, classroomId: string, termId: string) {
    const extra = await this.find(access, id);
    await requireClassroomTerm(this.prisma, access.schoolId, classroomId, termId);
    const students = await classStudents(this.prisma, access.schoolId, classroomId);
    const rows = await this.prisma.academicExtracurricularMember.findMany({
      where: {
        extracurricularId: id,
        termId,
        studentId: { in: students.map((s) => s.id) },
      },
      select: { studentId: true, predicate: true, description: true },
    });
    const byStudent = new Map(rows.map((r) => [r.studentId, r]));
    return {
      extracurricular: extra,
      rows: students.map((s) => {
        const m = byStudent.get(s.id);
        return {
          student: { id: s.id, name: s.name, nis: s.nis },
          member: extra.isMandatory || !!m,
          predicate: m?.predicate ?? null,
          description: m?.description ?? null,
        };
      }),
    };
  }

  async saveMembers(access: Access, id: string, dto: SaveExtracurricularMembersDto) {
    const extra = await this.find(access, id);
    await requireClassroomTerm(this.prisma, access.schoolId, dto.classroomId, dto.termId);
    const students = new Set(
      (await classStudents(this.prisma, access.schoolId, dto.classroomId)).map((s) => s.id),
    );
    const outside = dto.rows.find((r) => !students.has(r.studentId));
    if (outside) throw new BadRequestException('Ada siswa yang bukan anggota kelas ini');
    const keep = dto.rows.filter((r) => extra.isMandatory || r.member);
    const drop = dto.rows.filter((r) => !extra.isMandatory && !r.member).map((r) => r.studentId);
    await this.prisma.$transaction(async (tx) => {
      if (drop.length) {
        await tx.academicExtracurricularMember.deleteMany({
          where: { extracurricularId: id, termId: dto.termId, studentId: { in: drop } },
        });
      }
      for (const r of keep) {
        const data = { predicate: r.predicate ?? null, description: r.description?.trim() || null };
        await tx.academicExtracurricularMember.upsert({
          where: {
            extracurricularId_termId_studentId: {
              extracurricularId: id,
              termId: dto.termId,
              studentId: r.studentId,
            },
          },
          create: {
            ...data,
            schoolId: access.schoolId,
            extracurricularId: id,
            termId: dto.termId,
            studentId: r.studentId,
          },
          update: data,
        });
      }
      await this.audit.logAccess(tx, access, {
        action: 'academic.extracurricular.members',
        entity: 'academic_extracurricular',
        entityId: id,
        after: {
          classroomId: dto.classroomId,
          termId: dto.termId,
          members: keep.length,
          removed: drop.length,
        },
      });
    });
    return { members: keep.length };
  }

  async forReport(schoolId: string, studentId: string, termId: string) {
    const [members, mandatory] = await Promise.all([
      this.prisma.academicExtracurricularMember.findMany({
        where: { schoolId, studentId, termId },
        select: {
          predicate: true,
          description: true,
          extracurricular: { select: { id: true, name: true, isMandatory: true } },
        },
      }),
      this.prisma.academicExtracurricular.findMany({
        where: { schoolId, isMandatory: true, isActive: true },
        select: { id: true, name: true, isMandatory: true },
      }),
    ]);
    const joined = new Set(members.map((m) => m.extracurricular.id));
    return [
      ...members.map((m) => ({
        name: m.extracurricular.name,
        mandatory: m.extracurricular.isMandatory,
        predicate: m.predicate,
        description: m.description,
      })),
      ...mandatory
        .filter((e) => !joined.has(e.id))
        .map((e) => ({ name: e.name, mandatory: true, predicate: null, description: null })),
    ].sort((a, b) => Number(b.mandatory) - Number(a.mandatory) || a.name.localeCompare(b.name));
  }
}
