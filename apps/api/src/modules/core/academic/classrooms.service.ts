import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type {
  CopyClassroomsDto,
  CreateClassroomDto,
  ListClassroomsQueryDto,
  UpdateClassroomDto,
} from './dto/classroom.dto.js';

export interface CopyClassroomsResult {
  createdCount: number;
  skippedCount: number;
}

export interface ClassroomView {
  id: string;
  name: string;
  gradeLevel: { id: string; name: string };
  major: { id: string; code: string; name: string } | null;
  academicYear: { id: string; name: string };
  homeroomTeacher: { id: string; name: string; nip: string | null } | null;
  studentCount: number;
}

const classroomInclude = {
  gradeLevel: { select: { id: true, name: true } },
  major: { select: { id: true, code: true, name: true } },
  academicYear: { select: { id: true, name: true } },
  homeroomTeacher: { select: { id: true, name: true, nip: true } },
  _count: { select: { enrollments: { where: { status: 'ACTIVE' } } } },
} satisfies Prisma.ClassroomInclude;

type ClassroomRow = Prisma.ClassroomGetPayload<{ include: typeof classroomInclude }>;

const view = (c: ClassroomRow): ClassroomView => ({
  id: c.id,
  name: c.name,
  gradeLevel: c.gradeLevel,
  major: c.major,
  academicYear: c.academicYear,
  homeroomTeacher: c.homeroomTeacher,
  studentCount: c._count.enrollments,
});

const auditView = (c: ClassroomRow): Record<string, unknown> => ({
  id: c.id,
  name: c.name,
  academicYearId: c.academicYearId,
  gradeLevelId: c.gradeLevelId,
  majorId: c.majorId,
  homeroomTeacherId: c.homeroomTeacherId,
});

@Injectable()
export class ClassroomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListClassroomsQueryDto): Promise<Paginated<ClassroomView>> {
    const scope = access.scopeFor('core.classroom.read');
    const classroomIds = [...scope.classroomIds];
    if (!scope.all && classroomIds.length === 0) return paginated([], 0, q);

    let academicYearId = q.academicYearId;
    if (!academicYearId) {
      const active = await this.prisma.academicYear.findFirst({
        where: { schoolId: access.schoolId, isActive: true },
        select: { id: true },
      });
      if (!active) return paginated([], 0, q);
      academicYearId = active.id;
    }
    const where: Prisma.ClassroomWhereInput = {
      schoolId: access.schoolId,
      academicYearId,
      ...(!scope.all ? { id: { in: classroomIds } } : {}),
      ...(q.gradeLevelId ? { gradeLevelId: q.gradeLevelId } : {}),
      ...(q.majorId ? { majorId: q.majorId } : {}),
      ...(q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.classroom.findMany({
        where,
        include: classroomInclude,
        orderBy: [{ gradeLevel: { order: 'asc' } }, { name: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.classroom.count({ where }),
    ]);
    return paginated(rows.map(view), total, q);
  }

  async get(access: Access, id: string): Promise<ClassroomView> {
    const scope = access.scopeFor('core.classroom.read');
    if (!scope.all && !scope.classroomIds.has(id)) {
      throw new ForbiddenException('Anda tidak memiliki akses ke kelas ini');
    }
    const row = await this.prisma.classroom.findFirst({
      where: { id, schoolId: access.schoolId },
      include: classroomInclude,
    });
    if (!row) throw new NotFoundException('Kelas tidak ditemukan');
    return view(row);
  }

  create(access: Access, dto: CreateClassroomDto): Promise<ClassroomView> {
    return this.prisma.$transaction(async (tx) => {
      await this.assertReferences(tx, access, dto);
      const created = await tx.classroom.create({
        data: {
          schoolId: access.schoolId,
          academicYearId: dto.academicYearId,
          gradeLevelId: dto.gradeLevelId,
          majorId: dto.majorId ?? null,
          homeroomTeacherId: dto.homeroomTeacherId ?? null,
          name: dto.name,
        },
        include: classroomInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.classroom.create',
        entity: 'classroom',
        entityId: created.id,
        after: auditView(created),
      });
      return view(created);
    });
  }

  update(access: Access, id: string, dto: UpdateClassroomDto): Promise<ClassroomView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.classroom.findFirst({
        where: { id, schoolId: access.schoolId },
        include: classroomInclude,
      });
      if (!current) throw new NotFoundException('Kelas tidak ditemukan');
      await this.assertReferences(tx, access, dto);
      const updated = await tx.classroom.update({
        where: { id },
        data: {
          name: dto.name,
          gradeLevelId: dto.gradeLevelId,
          majorId: dto.majorId,
          ...(dto.homeroomTeacherId !== undefined && {
            homeroomTeacherId: dto.homeroomTeacherId,
          }),
        },
        include: classroomInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.classroom.update',
        entity: 'classroom',
        entityId: id,
        before: auditView(current),
        after: auditView(updated),
      });
      return view(updated);
    });
  }

  private async assertReferences(
    db: Prisma.TransactionClient,
    access: Access,
    refs: {
      academicYearId?: string;
      gradeLevelId?: string;
      majorId?: string | null;
      homeroomTeacherId?: string | null;
    },
  ): Promise<void> {
    const schoolId = access.schoolId;
    const [year, grade, major, teacher] = await Promise.all([
      refs.academicYearId
        ? db.academicYear.findFirst({
            where: { id: refs.academicYearId, schoolId },
            select: { id: true },
          })
        : true,
      refs.gradeLevelId
        ? db.gradeLevel.findFirst({
            where: { id: refs.gradeLevelId, schoolId },
            select: { id: true },
          })
        : true,
      refs.majorId
        ? db.major.findFirst({ where: { id: refs.majorId, schoolId }, select: { id: true } })
        : true,
      refs.homeroomTeacherId
        ? db.teacher.findFirst({
            where: { id: refs.homeroomTeacherId, schoolId },
            select: { id: true },
          })
        : true,
    ]);
    if (!year) throw new NotFoundException('Tahun ajaran tidak ditemukan');
    if (!grade) throw new NotFoundException('Tingkat tidak ditemukan');
    if (!major) throw new NotFoundException('Jurusan tidak ditemukan');
    if (!teacher) throw new NotFoundException('Wali kelas (guru) tidak ditemukan');
  }

  copyFromAcademicYear(access: Access, dto: CopyClassroomsDto): Promise<CopyClassroomsResult> {
    if (dto.sourceAcademicYearId === dto.targetAcademicYearId) {
      throw new BadRequestException('Tahun ajaran sumber dan tujuan tidak boleh sama');
    }
    return this.prisma.$transaction(async (tx) => {
      const schoolId = access.schoolId;
      const [sourceYear, targetYear] = await Promise.all([
        tx.academicYear.findFirst({
          where: { id: dto.sourceAcademicYearId, schoolId },
          select: { id: true, name: true },
        }),
        tx.academicYear.findFirst({
          where: { id: dto.targetAcademicYearId, schoolId },
          select: { id: true, name: true },
        }),
      ]);
      if (!sourceYear) throw new NotFoundException('Tahun ajaran sumber tidak ditemukan');
      if (!targetYear) throw new NotFoundException('Tahun ajaran tujuan tidak ditemukan');

      const [sourceClassrooms, existingTarget] = await Promise.all([
        tx.classroom.findMany({
          where: { schoolId, academicYearId: sourceYear.id },
          select: {
            name: true,
            gradeLevelId: true,
            majorId: true,
            homeroomTeacherId: true,
          },
          orderBy: { name: 'asc' },
        }),
        tx.classroom.findMany({
          where: { schoolId, academicYearId: targetYear.id },
          select: { name: true },
        }),
      ]);

      const existingNames = new Set(existingTarget.map((c) => c.name.trim().toLowerCase()));
      const includeTeacher = dto.includeHomeroomTeacher !== false;

      let createdCount = 0;
      let skippedCount = 0;

      for (const c of sourceClassrooms) {
        if (existingNames.has(c.name.trim().toLowerCase())) {
          skippedCount += 1;
          continue;
        }
        await tx.classroom.create({
          data: {
            schoolId,
            academicYearId: targetYear.id,
            gradeLevelId: c.gradeLevelId,
            majorId: c.majorId,
            homeroomTeacherId: includeTeacher ? c.homeroomTeacherId : null,
            name: c.name,
          },
        });
        existingNames.add(c.name.trim().toLowerCase());
        createdCount += 1;
      }

      await this.audit.logAccess(tx, access, {
        action: 'core.classroom.copy',
        entity: 'academic_year',
        entityId: targetYear.id,
        after: {
          sourceAcademicYearId: sourceYear.id,
          sourceAcademicYearName: sourceYear.name,
          targetAcademicYearId: targetYear.id,
          targetAcademicYearName: targetYear.name,
          includeHomeroomTeacher: includeTeacher,
          createdCount,
          skippedCount,
        },
      });

      return { createdCount, skippedCount };
    });
  }

  async setHomeroom(
    tx: Prisma.TransactionClient,
    schoolId: string,
    classroomId: string,
    teacherId: string | null,
    onlyIfTeacherId?: string,
  ): Promise<void> {
    await tx.classroom.updateMany({
      where: {
        id: classroomId,
        schoolId,
        ...(onlyIfTeacherId ? { homeroomTeacherId: onlyIfTeacherId } : {}),
      },
      data: { homeroomTeacherId: teacherId },
    });
  }
}
