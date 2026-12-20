import { Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { schoolTimezone } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { parseYmd, todayIn, ymd } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { assignmentLabel, isoWeekday } from '../shared/hris-labels.js';
import type { ListEmployeesQueryDto, UpdateEmployeeProfileDto } from './dto/hris.dto.js';

export interface EmployeeView {
  id: string;
  name: string;
  nip: string | null;
  nuptk: string | null;
  gender: 'MALE' | 'FEMALE';
  phone: string | null;
  email: string | null;
  employmentType: string | null;
  subjectSpecialty: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  hasAccount: boolean;
  profile: {
    category: 'TEACHER' | 'STAFF';
    position: string | null;
    birthPlace: string | null;
    birthDate: string | null;
    joinDate: string | null;
    lastEducation: string | null;
    address: string | null;
  } | null;
  assignments: { id: string; type: string; label: string }[];
}

const employeeInclude = {
  profile: true,
  hrisAssignments: {
    where: { status: 'ACTIVE' as const },
    include: { classroom: { select: { name: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.TeacherInclude;

type EmployeeRow = Prisma.TeacherGetPayload<{ include: typeof employeeInclude }>;

function toView(t: EmployeeRow): EmployeeView {
  const p = t.profile;
  return {
    id: t.id,
    name: t.name,
    nip: t.nip,
    nuptk: t.nuptk,
    gender: t.gender,
    phone: t.phone,
    email: t.email,
    employmentType: t.employmentType,
    subjectSpecialty: t.subjectSpecialty,
    status: t.status,
    hasAccount: !!t.userId,
    profile: p
      ? {
          category: p.category,
          position: p.position,
          birthPlace: p.birthPlace,
          birthDate: p.birthDate ? ymd(p.birthDate) : null,
          joinDate: p.joinDate ? ymd(p.joinDate) : null,
          lastEducation: p.lastEducation,
          address: p.address,
        }
      : null,
    assignments: t.hrisAssignments.map((a) => ({
      id: a.id,
      type: a.type,
      label: assignmentLabel(a),
    })),
  };
}

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private where(access: Access, q: ListEmployeesQueryDto): Prisma.TeacherWhereInput {
    const search = q.search?.trim();
    return {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
      ...(q.category === 'UNSET'
        ? { profile: { is: null } }
        : q.category
          ? { profile: { is: { category: q.category } } }
          : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { nip: { contains: search, mode: 'insensitive' } },
              { nuptk: { contains: search, mode: 'insensitive' } },
              { profile: { is: { position: { contains: search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };
  }

  async list(access: Access, q: ListEmployeesQueryDto): Promise<Paginated<EmployeeView>> {
    const where = this.where(access, q);
    const [rows, total] = await Promise.all([
      this.prisma.teacher.findMany({
        where,
        include: employeeInclude,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.teacher.count({ where }),
    ]);
    return paginated(rows.map(toView), total, q);
  }

  async detail(access: Access, teacherId: string): Promise<EmployeeView> {
    const row = await this.prisma.teacher.findFirst({
      where: { id: teacherId, schoolId: access.schoolId },
      include: employeeInclude,
    });
    if (!row) throw new NotFoundException('Pegawai tidak ditemukan');
    return toView(row);
  }

  async updateProfile(
    access: Access,
    teacherId: string,
    dto: UpdateEmployeeProfileDto,
  ): Promise<EmployeeView> {
    await this.prisma.$transaction(async (tx) => {
      const teacher = await tx.teacher.findFirst({
        where: { id: teacherId, schoolId: access.schoolId },
        include: { profile: true },
      });
      if (!teacher) throw new NotFoundException('Pegawai tidak ditemukan');
      const data = {
        category: dto.category,
        ...(dto.position !== undefined && { position: dto.position }),
        ...(dto.birthPlace !== undefined && { birthPlace: dto.birthPlace }),
        ...(dto.birthDate !== undefined && {
          birthDate: dto.birthDate ? parseYmd(dto.birthDate) : null,
        }),
        ...(dto.joinDate !== undefined && {
          joinDate: dto.joinDate ? parseYmd(dto.joinDate) : null,
        }),
        ...(dto.lastEducation !== undefined && { lastEducation: dto.lastEducation }),
        ...(dto.address !== undefined && { address: dto.address }),
      };
      const after = await tx.employeeProfile.upsert({
        where: { teacherId },
        create: { schoolId: access.schoolId, teacherId, ...data },
        update: data,
      });
      await this.audit.logAccess(tx, access, {
        action: 'hris.employee.profile.update',
        entity: 'employee_profile',
        entityId: teacherId,
        before: teacher.profile,
        after,
      });
    });
    return this.detail(access, teacherId);
  }

  async dashboard(access: Access) {
    const schoolId = access.schoolId;
    const tz = await schoolTimezone(this.prisma, schoolId);
    const today = todayIn(tz);
    const todayDate = parseYmd(today);
    const weekday = isoWeekday(today);
    const current = {
      schoolId,
      status: 'ACTIVE' as const,
      startDate: { lte: todayDate },
      OR: [{ endDate: null }, { endDate: { gte: todayDate } }],
    };
    const [active, inactive, teachers, staff, withoutAccount, duty, classrooms] = await Promise.all(
      [
        this.prisma.teacher.count({ where: { schoolId, status: 'ACTIVE' } }),
        this.prisma.teacher.count({ where: { schoolId, status: 'INACTIVE' } }),
        this.prisma.teacher.count({
          where: { schoolId, status: 'ACTIVE', profile: { is: { category: 'TEACHER' } } },
        }),
        this.prisma.teacher.count({
          where: { schoolId, status: 'ACTIVE', profile: { is: { category: 'STAFF' } } },
        }),
        this.prisma.teacher.count({ where: { schoolId, status: 'ACTIVE', userId: null } }),
        this.prisma.hrisAssignment.findMany({
          where: { ...current, type: 'DUTY', weekday },
          include: { teacher: { select: { id: true, name: true, phone: true } } },
          orderBy: { teacher: { name: 'asc' } },
        }),
        this.prisma.classroom.findMany({
          where: { schoolId, academicYear: { isActive: true } },
          select: {
            id: true,
            name: true,
            hrisAssignments: {
              where: { ...current, type: 'HOMEROOM' },
              select: { teacher: { select: { id: true, name: true } } },
              take: 1,
            },
          },
          orderBy: { name: 'asc' },
        }),
      ],
    );
    return {
      today,
      weekday,
      employees: { active, inactive, teachers, staff, unset: active - teachers - staff },
      withoutAccount,
      dutyToday: duty.map((d) => ({
        assignmentId: d.id,
        teacherId: d.teacher.id,
        name: d.teacher.name,
        phone: d.teacher.phone,
      })),
      homerooms: classrooms.map((c) => ({
        classroomId: c.id,
        classroomName: c.name,
        teacher: c.hrisAssignments[0]?.teacher ?? null,
      })),
    };
  }

  async export(access: Access, q: ListEmployeesQueryDto): Promise<Buffer> {
    const rows = await this.prisma.teacher.findMany({
      where: this.where(access, q),
      include: employeeInclude,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 20_000,
    });
    const views = rows.map(toView);
    return buildWorkbookBuffer([
      {
        name: 'Pegawai',
        columns: [
          { header: 'Nama', key: 'name', width: 30 },
          { header: 'NIP', key: 'nip', width: 22 },
          { header: 'NUPTK', key: 'nuptk', width: 20 },
          { header: 'Kategori', key: 'category' },
          { header: 'Jabatan', key: 'position', width: 24 },
          { header: 'Status kepegawaian', key: 'employmentType', width: 20 },
          { header: 'L/P', key: 'gender', width: 6 },
          { header: 'Tempat lahir', key: 'birthPlace' },
          { header: 'Tanggal lahir', key: 'birthDate' },
          { header: 'TMT', key: 'joinDate' },
          { header: 'Pendidikan terakhir', key: 'lastEducation', width: 20 },
          { header: 'Telepon', key: 'phone' },
          { header: 'Email', key: 'email', width: 26 },
          { header: 'Tugas tambahan', key: 'assignments', width: 40 },
          { header: 'Status', key: 'status' },
        ],
        rows: views.map((v) => ({
          name: v.name,
          nip: v.nip,
          nuptk: v.nuptk,
          category: v.profile
            ? v.profile.category === 'TEACHER'
              ? 'Guru'
              : 'Tenaga kependidikan'
            : '',
          position: v.profile?.position,
          employmentType: v.employmentType,
          gender: v.gender === 'MALE' ? 'L' : 'P',
          birthPlace: v.profile?.birthPlace,
          birthDate: v.profile?.birthDate,
          joinDate: v.profile?.joinDate,
          lastEducation: v.profile?.lastEducation,
          phone: v.phone,
          email: v.email,
          assignments: v.assignments.map((a) => a.label).join(', '),
          status: v.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif',
        })),
      },
    ]);
  }
}
