import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import type { AttendanceStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import type { PermissionCode } from '../../access/permissions/permissions.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { AttendanceConfigService } from '../settings/attendance-config.service.js';
import { type AttendanceConfig } from '../settings/attendance-config.js';
import {
  diffDays,
  isoWeekday,
  parseDateParam,
  todayInZone,
  toYmd,
} from '../shared/attendance-dates.js';
import { SaveAttendanceDayDto } from './dto/attendance-record.dto.js';

export interface DayInfo {
  isSchoolDay: boolean;
  holiday: { id: string; name: string } | null;
}

export interface AttendanceClassroomItem {
  id: string;
  name: string;
  gradeLevel: string;
  studentCount: number;
  filled: boolean;
  updatedAt: string | null;
}

export interface AttendanceClassroomList extends DayInfo {
  date: string;
  classrooms: AttendanceClassroomItem[];
}

export interface AttendanceStudentRow {
  studentId: string;
  nis: string;
  name: string;
  status: AttendanceStatus;
  note: string | null;
}

export type EditLock = 'FUTURE' | 'CORRECTION_WINDOW' | 'NO_WRITE' | null;

export interface AttendanceDayView extends DayInfo {
  classroom: { id: string; name: string };
  date: string;
  saved: boolean;
  canEdit: boolean;
  editLock: EditLock;
  updatedAt: string | null;
  updatedBy: string | null;
  students: AttendanceStudentRow[];
}

export interface AttendanceChange {
  studentId: string;
  from: AttendanceStatus | null;
  to: AttendanceStatus;
  note: string | null;
}

export const normalizeNote = (note: string | null | undefined): string | null => {
  const t = note?.trim();
  return t ? t : null;
};

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: AttendanceConfigService,
  ) {}

  async schoolToday(schoolId: string): Promise<string> {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: schoolId },
      select: { timezone: true },
    });
    return todayInZone(school.timezone);
  }

  classroomScopeWhere(access: Access, code: PermissionCode): Prisma.ClassroomWhereInput {
    const scope = access.scopeFor(code);
    if (scope.all) return { schoolId: access.schoolId };
    return { schoolId: access.schoolId, id: { in: [...scope.classroomIds] } };
  }

  async requireClassroom(
    access: Access,
    classroomId: string,
    code: PermissionCode,
  ): Promise<{ id: string; name: string }> {
    const found = await this.prisma.classroom.findFirst({
      where: { AND: [{ id: classroomId }, this.classroomScopeWhere(access, code)] },
      select: { id: true, name: true },
    });
    if (!found) throw new NotFoundException('Kelas tidak ditemukan');
    return found;
  }

  async dayInfo(schoolId: string, date: Date, config: AttendanceConfig): Promise<DayInfo> {
    const holiday = await this.prisma.schoolHoliday.findUnique({
      where: { schoolId_date: { schoolId, date } },
      select: { id: true, name: true },
    });
    return { isSchoolDay: config.schoolDays.includes(isoWeekday(date)), holiday };
  }

  async listClassrooms(access: Access, dateParam?: string): Promise<AttendanceClassroomList> {
    const config = await this.config.getForSchool(access.schoolId);
    const dateYmd = dateParam ?? (await this.schoolToday(access.schoolId));
    const date = parseDateParam(dateYmd);
    const info = await this.dayInfo(access.schoolId, date, config);

    const year = await this.prisma.academicYear.findFirst({
      where: { schoolId: access.schoolId, isActive: true },
      select: { id: true },
    });
    if (!year) return { date: dateYmd, ...info, classrooms: [] };

    const classrooms = await this.prisma.classroom.findMany({
      where: {
        ...this.classroomScopeWhere(access, 'attendance.record.read'),
        academicYearId: year.id,
      },
      select: {
        id: true,
        name: true,
        gradeLevel: { select: { name: true } },
        _count: {
          select: {
            enrollments: { where: { status: 'ACTIVE', student: { status: 'ACTIVE' } } },
          },
        },
      },
      orderBy: [{ gradeLevel: { order: 'asc' } }, { name: 'asc' }],
    });
    const days = await this.prisma.attendanceDay.findMany({
      where: {
        schoolId: access.schoolId,
        date,
        classroomId: { in: classrooms.map((c) => c.id) },
      },
      select: { classroomId: true, updatedAt: true },
    });
    const dayByClass = new Map(days.map((d) => [d.classroomId, d.updatedAt]));

    return {
      date: dateYmd,
      ...info,
      classrooms: classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        gradeLevel: c.gradeLevel.name,
        studentCount: c._count.enrollments,
        filled: dayByClass.has(c.id),
        updatedAt: dayByClass.get(c.id)?.toISOString() ?? null,
      })),
    };
  }

  private async rosterOf(schoolId: string, classroomId: string) {
    const rows = await this.prisma.enrollment.findMany({
      where: { schoolId, classroomId, status: 'ACTIVE', student: { status: 'ACTIVE' } },
      select: { student: { select: { id: true, nis: true, name: true } } },
      orderBy: { student: { name: 'asc' } },
    });
    return rows.map((r) => r.student);
  }

  private editLock(
    access: Access,
    classroomId: string,
    date: Date,
    today: Date,
    config: AttendanceConfig,
  ): EditLock {
    if (!access.canAccessClassroom('attendance.record.write', classroomId)) return 'NO_WRITE';
    const ago = diffDays(today, date);
    if (ago < 0) return 'FUTURE';
    if (
      ago > config.correctionDays &&
      !access.canAccessClassroom('attendance.record.correct', classroomId)
    ) {
      return 'CORRECTION_WINDOW';
    }
    return null;
  }

  async getDay(access: Access, classroomId: string, dateParam: string): Promise<AttendanceDayView> {
    const date = parseDateParam(dateParam);
    const classroom = await this.requireClassroom(access, classroomId, 'attendance.record.read');
    const [config, todayYmd] = await Promise.all([
      this.config.getForSchool(access.schoolId),
      this.schoolToday(access.schoolId),
    ]);
    const today = parseDateParam(todayYmd);

    const [roster, day, info] = await Promise.all([
      this.rosterOf(access.schoolId, classroom.id),
      this.prisma.attendanceDay.findUnique({
        where: { schoolId_classroomId_date: { schoolId: access.schoolId, classroomId, date } },
        include: {
          records: { select: { studentId: true, status: true, note: true } },
          updatedBy: { select: { name: true } },
        },
      }),
      this.dayInfo(access.schoolId, date, config),
    ]);
    const saved = new Map((day?.records ?? []).map((r) => [r.studentId, r]));
    const lock = this.editLock(access, classroom.id, date, today, config);

    return {
      classroom,
      date: toYmd(date),
      saved: !!day,
      canEdit: lock === null,
      editLock: lock,
      updatedAt: day?.updatedAt.toISOString() ?? null,
      updatedBy: day?.updatedBy.name ?? null,
      ...info,
      students: roster.map((s) => ({
        studentId: s.id,
        nis: s.nis,
        name: s.name,
        status: saved.get(s.id)?.status ?? 'PRESENT',
        note: saved.get(s.id)?.note ?? null,
      })),
    };
  }

  async saveDay(
    access: Access,
    classroomId: string,
    dateParam: string,
    dto: SaveAttendanceDayDto,
  ): Promise<AttendanceDayView> {
    const date = parseDateParam(dateParam);
    const classroom = await this.requireClassroom(access, classroomId, 'attendance.record.write');
    const [config, todayYmd] = await Promise.all([
      this.config.getForSchool(access.schoolId),
      this.schoolToday(access.schoolId),
    ]);

    const lock = this.editLock(access, classroom.id, date, parseDateParam(todayYmd), config);
    if (lock === 'FUTURE') {
      throw new BadRequestException({
        code: 'ATTENDANCE_FUTURE_DATE',
        message: 'Absensi tidak dapat diisi untuk tanggal yang belum tiba',
      });
    }
    if (lock === 'CORRECTION_WINDOW') {
      throw new ForbiddenException({
        code: 'ATTENDANCE_CORRECTION_FORBIDDEN',
        message: 'Batas waktu perubahan absensi sudah lewat; diperlukan izin koreksi',
      });
    }

    const roster = await this.rosterOf(access.schoolId, classroom.id);
    const rosterIds = new Set(roster.map((s) => s.id));
    const seen = new Set<string>();
    for (const r of dto.records) {
      if (seen.has(r.studentId)) throw new BadRequestException('Siswa muncul lebih dari satu kali');
      seen.add(r.studentId);
      if (!rosterIds.has(r.studentId)) {
        throw new BadRequestException({
          code: 'STUDENT_NOT_IN_CLASSROOM',
          message: 'Ada siswa yang bukan anggota aktif kelas ini',
        });
      }
    }
    if (seen.size !== rosterIds.size) {
      throw new BadRequestException({
        code: 'ATTENDANCE_ROSTER_INCOMPLETE',
        message: 'Absensi harus memuat seluruh siswa aktif kelas ini',
      });
    }

    const persist = () =>
      this.prisma.$transaction(async (tx) => {
        const existingDay = await tx.attendanceDay.findUnique({
          where: { schoolId_classroomId_date: { schoolId: access.schoolId, classroomId, date } },
          include: { records: true },
        });
        const current = new Map((existingDay?.records ?? []).map((r) => [r.studentId, r]));

        const toCreate: Prisma.AttendanceRecordCreateManyInput[] = [];
        const toUpdate: { id: string; status: AttendanceStatus; note: string | null }[] = [];
        const changes: AttendanceChange[] = [];

        const day =
          existingDay ??
          (await tx.attendanceDay.create({
            data: {
              schoolId: access.schoolId,
              classroomId,
              date,
              recordedById: access.userId,
              updatedById: access.userId,
            },
            include: { records: true },
          }));

        for (const r of dto.records) {
          const note = normalizeNote(r.note);
          const prev = current.get(r.studentId);
          if (!prev) {
            toCreate.push({
              schoolId: access.schoolId,
              attendanceDayId: day.id,
              studentId: r.studentId,
              status: r.status,
              note,
              source: 'MANUAL',
            });
            changes.push({ studentId: r.studentId, from: null, to: r.status, note });
          } else if (prev.status !== r.status || prev.note !== note) {
            toUpdate.push({ id: prev.id, status: r.status, note });
            changes.push({ studentId: r.studentId, from: prev.status, to: r.status, note });
          }
        }

        if (toCreate.length > 0) await tx.attendanceRecord.createMany({ data: toCreate });
        for (const u of toUpdate) {
          await tx.attendanceRecord.update({
            where: { id: u.id },
            data: { status: u.status, note: u.note },
          });
        }

        if (existingDay && changes.length === 0) return;

        if (existingDay) {
          await tx.attendanceDay.update({
            where: { id: day.id },
            data: { updatedById: access.userId },
          });
        }
        await this.audit.logAccess(tx, access, {
          action: 'attendance.day.save',
          entity: 'attendance_day',
          entityId: day.id,
          after: { classroomId, date: toYmd(date), created: !existingDay, changes },
        });
      });

    try {
      await persist();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') await persist();
      else throw e;
    }

    return this.getDay(access, classroomId, dateParam);
  }
}
