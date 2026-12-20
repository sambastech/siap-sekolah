import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { generateTemporaryPassword, hashPassword } from '../../auth/session/password.js';
import { parseYmd, todayIn, ymd } from '../../../common/utils/dates.js';
import type {
  CreateStudentDto,
  ListStudentsQueryDto,
  UpdateStudentDto,
} from './dto/student.dto.js';

export interface CurrentEnrollmentView {
  classroom: { id: string; name: string };
  academicYear: { id: string; name: string };
}

export interface StudentListItem {
  id: string;
  nis: string;
  nisn: string | null;
  name: string;
  gender: string;
  birthDate: string | null;
  status: string;
  hasPortalAccount: boolean;
  currentEnrollment: CurrentEnrollmentView | null;
}

export interface StudentDetail extends StudentListItem {
  guardians: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    relation: string;
  }[];
  enrollments: {
    id: string;
    classroom: { id: string; name: string };
    academicYear: { id: string; name: string };
    startDate: string;
    endDate: string | null;
    status: string;
  }[];
}

const listSelect = (enrollmentYearId: string | null) =>
  ({
    id: true,
    nis: true,
    nisn: true,
    name: true,
    gender: true,
    birthDate: true,
    status: true,
    portalAccount: { select: { id: true } },
    enrollments: {
      where: { status: 'ACTIVE', academicYearId: enrollmentYearId ?? undefined },
      select: {
        classroom: { select: { id: true, name: true } },
        academicYear: { select: { id: true, name: true } },
      },
    },
  }) satisfies Prisma.StudentSelect;

type ListRow = Prisma.StudentGetPayload<{ select: ReturnType<typeof listSelect> }>;

function listItem(s: ListRow, hasYear: boolean): StudentListItem {
  const e = hasYear ? s.enrollments[0] : undefined;
  return {
    id: s.id,
    nis: s.nis,
    nisn: s.nisn,
    name: s.name,
    gender: s.gender,
    birthDate: s.birthDate ? ymd(s.birthDate) : null,
    status: s.status,
    hasPortalAccount: !!s.portalAccount,
    currentEnrollment: e ? { classroom: e.classroom, academicYear: e.academicYear } : null,
  };
}

type StudentRow = Prisma.StudentGetPayload<object>;
const auditView = (s: StudentRow): Record<string, unknown> => ({
  nis: s.nis,
  nisn: s.nisn,
  name: s.name,
  gender: s.gender,
  birthDate: s.birthDate ? ymd(s.birthDate) : null,
  status: s.status,
});

export function translateStudentConflict(err: unknown): unknown {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') return err;
  const where = JSON.stringify(err.meta ?? {});
  if (/nisn/.test(where)) {
    return new ConflictException({
      code: 'DUPLICATE_NISN',
      message: 'NISN sudah dipakai siswa lain',
    });
  }
  if (/nis/.test(where)) {
    return new ConflictException({
      code: 'DUPLICATE_NIS',
      message: 'NIS sudah dipakai siswa lain',
    });
  }
  return err;
}

export async function assertStudentQuota(
  tx: Prisma.TransactionClient,
  schoolId: string,
  incomingCount: number,
): Promise<void> {
  if (incomingCount <= 0) return;
  const sub = await tx.saasSubscription.findUnique({
    where: { schoolId },
    include: { plan: { select: { maxStudents: true } } },
  });
  if (!sub) return;
  const limit = sub.maxStudentsOverride ?? sub.plan.maxStudents;
  if (limit === null) return;
  const count = await tx.student.count({ where: { schoolId, status: 'ACTIVE' } });
  if (count + incomingCount > limit) {
    throw new ForbiddenException({
      code: 'STUDENT_QUOTA_EXCEEDED',
      message: `Kuota siswa paket saat ini telah tercapai (${count}/${limit}). Hubungi pengelola untuk upgrade paket.`,
    });
  }
}

@Injectable()
export class StudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListStudentsQueryDto): Promise<Paginated<StudentListItem>> {
    const scope = access.scopeFor('core.student.read');
    const classroomIds = [...scope.classroomIds];
    if (!scope.all && classroomIds.length === 0) return paginated([], 0, q);
    if (!scope.all && q.classroomId && !scope.classroomIds.has(q.classroomId)) {
      return paginated([], 0, q);
    }

    let yearId = q.academicYearId ?? null;
    if (!yearId) {
      const active = await this.prisma.academicYear.findFirst({
        where: { schoolId: access.schoolId, isActive: true },
        select: { id: true },
      });
      yearId = active?.id ?? null;
    }
    const scopedClassroomFilter = !scope.all
      ? q.classroomId
        ? q.classroomId
        : { in: classroomIds }
      : q.classroomId;

    const where: Prisma.StudentWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' } },
              { nis: { contains: q.search, mode: 'insensitive' } },
              { nisn: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(scopedClassroomFilter
        ? {
            enrollments: {
              some: {
                schoolId: access.schoolId,
                classroomId: scopedClassroomFilter,
                status: 'ACTIVE',
                ...(q.academicYearId ? { academicYearId: q.academicYearId } : {}),
              },
            },
          }
        : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.student.findMany({
        where,
        select: listSelect(yearId),
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.student.count({ where }),
    ]);
    return paginated(
      rows.map((r) => listItem(r, yearId !== null)),
      total,
      q,
    );
  }

  async get(access: Access, id: string): Promise<StudentDetail> {
    const scope = access.scopeFor('core.student.read');
    const s = await this.prisma.student.findFirst({
      where: { id, schoolId: access.schoolId },
      include: {
        portalAccount: { select: { id: true } },
        guardians: { include: { guardian: true }, orderBy: { createdAt: 'asc' } },
        enrollments: {
          include: {
            classroom: { select: { id: true, name: true } },
            academicYear: { select: { id: true, name: true, isActive: true } },
          },
          orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });
    if (!s) throw new NotFoundException('Siswa tidak ditemukan');
    if (
      !scope.all &&
      !s.enrollments.some((e) => e.status === 'ACTIVE' && scope.classroomIds.has(e.classroom.id))
    ) {
      throw new ForbiddenException('Anda tidak memiliki akses ke data siswa kelas lain');
    }
    const current = s.enrollments.find((e) => e.status === 'ACTIVE' && e.academicYear.isActive);
    return {
      id: s.id,
      nis: s.nis,
      nisn: s.nisn,
      name: s.name,
      gender: s.gender,
      birthDate: s.birthDate ? ymd(s.birthDate) : null,
      status: s.status,
      hasPortalAccount: !!s.portalAccount,
      currentEnrollment: current
        ? {
            classroom: current.classroom,
            academicYear: { id: current.academicYear.id, name: current.academicYear.name },
          }
        : null,
      guardians: s.guardians.map((g) => ({
        id: g.guardian.id,
        name: g.guardian.name,
        phone: g.guardian.phone,
        email: g.guardian.email,
        relation: g.relation,
      })),
      enrollments: s.enrollments.map((e) => ({
        id: e.id,
        classroom: e.classroom,
        academicYear: { id: e.academicYear.id, name: e.academicYear.name },
        startDate: ymd(e.startDate),
        endDate: e.endDate ? ymd(e.endDate) : null,
        status: e.status,
      })),
    };
  }

  async create(access: Access, dto: CreateStudentDto): Promise<StudentDetail> {
    let id: string;
    try {
      id = await this.prisma.$transaction(async (tx) => {
        const classroom = dto.classroomId
          ? await tx.classroom.findFirst({
              where: { id: dto.classroomId, schoolId: access.schoolId },
              select: { id: true, academicYearId: true },
            })
          : null;
        if (dto.classroomId && !classroom) throw new NotFoundException('Kelas tidak ditemukan');

        await assertStudentQuota(tx, access.schoolId, 1);

        const student = await tx.student.create({
          data: {
            schoolId: access.schoolId,
            nis: dto.nis,
            nisn: dto.nisn ?? null,
            name: dto.name,
            gender: dto.gender,
            birthDate: dto.birthDate ? parseYmd(dto.birthDate) : null,
          },
        });

        let startDate: string | null = null;
        if (classroom) {
          startDate = dto.enrollmentStartDate ?? (await this.schoolToday(tx, access));
          await tx.enrollment.create({
            data: {
              schoolId: access.schoolId,
              studentId: student.id,
              academicYearId: classroom.academicYearId,
              classroomId: classroom.id,
              startDate: parseYmd(startDate),
            },
          });
        }

        for (const g of dto.guardians ?? []) {
          await tx.guardian.create({
            data: {
              schoolId: access.schoolId,
              name: g.name,
              phone: g.phone ?? null,
              email: g.email ?? null,
              students: {
                create: { studentId: student.id, schoolId: access.schoolId, relation: g.relation },
              },
            },
          });
        }

        await this.audit.logAccess(tx, access, {
          action: 'core.student.create',
          entity: 'student',
          entityId: student.id,
          after: {
            ...auditView(student),
            classroomId: classroom?.id ?? null,
            enrollmentStartDate: startDate,
            guardianCount: dto.guardians?.length ?? 0,
          },
        });
        return student.id;
      });
    } catch (err) {
      throw translateStudentConflict(err);
    }
    return this.get(access, id);
  }

  async update(access: Access, id: string, dto: UpdateStudentDto): Promise<StudentDetail> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const current = await tx.student.findFirst({ where: { id, schoolId: access.schoolId } });
        if (!current) throw new NotFoundException('Siswa tidak ditemukan');
        if (current.status !== 'ACTIVE' && dto.status === 'ACTIVE') {
          await assertStudentQuota(tx, access.schoolId, 1);
        }
        const updated = await tx.student.update({
          where: { id },
          data: {
            nis: dto.nis,
            nisn: dto.nisn,
            name: dto.name,
            gender: dto.gender,
            status: dto.status,
            birthDate:
              dto.birthDate === undefined
                ? undefined
                : dto.birthDate === null
                  ? null
                  : parseYmd(dto.birthDate),
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'core.student.update',
          entity: 'student',
          entityId: id,
          before: auditView(current),
          after: auditView(updated),
        });
      });
    } catch (err) {
      throw translateStudentConflict(err);
    }
    return this.get(access, id);
  }

  async provisionPortalAccount(
    access: Access,
    id: string,
  ): Promise<{ temporaryPassword: string; identifier: string }> {
    const student = await this.prisma.student.findFirst({
      where: { id, schoolId: access.schoolId },
      select: {
        id: true,
        nis: true,
        nisn: true,
        name: true,
        portalAccount: { select: { id: true } },
      },
    });
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');

    const identifier = student.nisn || student.nis;
    const temporaryPassword = generateTemporaryPassword(identifier);
    const passwordHash = await hashPassword(temporaryPassword);

    await this.prisma.$transaction(async (tx) => {
      const account = await tx.studentAccount.upsert({
        where: { studentId: student.id },
        create: {
          schoolId: access.schoolId,
          studentId: student.id,
          passwordHash,
          status: 'ACTIVE',
          mustChangePassword: true,
        },
        update: {
          passwordHash,
          status: 'ACTIVE',
          mustChangePassword: true,
        },
      });
      await tx.studentSession.deleteMany({ where: { studentAccountId: account.id } });
      await this.audit.logAccess(tx, access, {
        action: student.portalAccount ? 'core.student.portal_reset' : 'core.student.portal_enable',
        entity: 'student_account',
        entityId: account.id,
        after: { studentId: student.id, nis: student.nis, nisn: student.nisn },
      });
    });

    return { temporaryPassword, identifier };
  }

  private async schoolToday(db: Prisma.TransactionClient, access: Access): Promise<string> {
    const school = await db.school.findUnique({
      where: { id: access.schoolId },
      select: { timezone: true },
    });
    return todayIn(school?.timezone ?? 'Asia/Jakarta');
  }
}
