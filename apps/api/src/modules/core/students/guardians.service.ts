import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type {
  CreateGuardianDto,
  LinkGuardianDto,
  ListGuardiansQueryDto,
  UpdateGuardianDto,
} from './dto/student.dto.js';

export interface GuardianView {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  students: { id: string; name: string; nis: string; relation: string }[];
}

const guardianInclude = {
  students: {
    select: {
      relation: true,
      student: { select: { id: true, name: true, nis: true } },
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.GuardianInclude;

type GuardianRow = Prisma.GuardianGetPayload<{ include: typeof guardianInclude }>;

const view = (g: GuardianRow): GuardianView => ({
  id: g.id,
  name: g.name,
  phone: g.phone,
  email: g.email,
  students: g.students.map((s) => ({ ...s.student, relation: s.relation })),
});

const auditView = (g: {
  name: string;
  phone: string | null;
  email: string | null;
}): Record<string, unknown> => ({
  name: g.name,
  phone: g.phone,
  email: g.email,
});

@Injectable()
export class GuardiansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListGuardiansQueryDto): Promise<Paginated<GuardianView>> {
    const scope = access.scopeFor('core.student.read');
    const classroomIds = [...scope.classroomIds];
    if (!scope.all && classroomIds.length === 0) return paginated([], 0, q);

    const where: Prisma.GuardianWhereInput = {
      schoolId: access.schoolId,
      ...(!scope.all
        ? {
            students: {
              some: {
                student: {
                  enrollments: {
                    some: {
                      schoolId: access.schoolId,
                      classroomId: { in: classroomIds },
                      status: 'ACTIVE',
                    },
                  },
                },
              },
            },
          }
        : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' } },
              { phone: { contains: q.search, mode: 'insensitive' } },
              { email: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.guardian.findMany({
        where,
        include: guardianInclude,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.guardian.count({ where }),
    ]);
    return paginated(rows.map(view), total, q);
  }

  create(access: Access, dto: CreateGuardianDto): Promise<GuardianView> {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.guardian.create({
        data: {
          schoolId: access.schoolId,
          name: dto.name,
          phone: dto.phone ?? null,
          email: dto.email ?? null,
        },
        include: guardianInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.guardian.create',
        entity: 'guardian',
        entityId: created.id,
        after: auditView(created),
      });
      return view(created);
    });
  }

  update(access: Access, id: string, dto: UpdateGuardianDto): Promise<GuardianView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.guardian.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!current) throw new NotFoundException('Wali tidak ditemukan');
      const updated = await tx.guardian.update({
        where: { id },
        data: { name: dto.name, phone: dto.phone, email: dto.email },
        include: guardianInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.guardian.update',
        entity: 'guardian',
        entityId: id,
        before: auditView(current),
        after: auditView(updated),
      });
      return view(updated);
    });
  }

  async link(access: Access, studentId: string, dto: LinkGuardianDto): Promise<GuardianView> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const student = await tx.student.findFirst({
          where: { id: studentId, schoolId: access.schoolId },
          select: { id: true },
        });
        if (!student) throw new NotFoundException('Siswa tidak ditemukan');
        const guardian = await tx.guardian.findFirst({
          where: { id: dto.guardianId, schoolId: access.schoolId },
          select: { id: true },
        });
        if (!guardian) throw new NotFoundException('Wali tidak ditemukan');
        await tx.studentGuardian.create({
          data: {
            studentId,
            guardianId: guardian.id,
            schoolId: access.schoolId,
            relation: dto.relation,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'core.student.guardian_link',
          entity: 'student',
          entityId: studentId,
          after: { guardianId: guardian.id, relation: dto.relation },
        });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_LINK',
          message: 'Wali sudah terhubung dengan siswa ini',
        });
      }
      throw err;
    }
    const row = await this.prisma.guardian.findFirst({
      where: { id: dto.guardianId, schoolId: access.schoolId },
      include: guardianInclude,
    });
    if (!row) throw new NotFoundException('Wali tidak ditemukan');
    return view(row);
  }

  async unlink(access: Access, studentId: string, guardianId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const removed = await tx.studentGuardian.deleteMany({
        where: { studentId, guardianId, schoolId: access.schoolId },
      });
      if (removed.count === 0) throw new NotFoundException('Hubungan wali tidak ditemukan');
      await this.audit.logAccess(tx, access, {
        action: 'core.student.guardian_unlink',
        entity: 'student',
        entityId: studentId,
        before: { guardianId },
      });
    });
  }
}
