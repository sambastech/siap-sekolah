import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AttendanceStatus } from '../../../generated/prisma/enums.js';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AttendanceConfigService } from '../settings/attendance-config.service.js';
import {
  eachDay,
  isoWeekday,
  monthRange,
  parseDateParam,
  toYmd,
} from '../shared/attendance-dates.js';
import { AttendanceService, type DayInfo } from '../records/attendance.service.js';
import { MonthlyReportQueryDto, StudentReportQueryDto } from './dto/attendance-report.dto.js';

export const STATUSES: readonly AttendanceStatus[] = [
  'PRESENT',
  'SICK',
  'PERMIT',
  'ABSENT',
  'LATE',
];
export const STATUS_LETTER: Record<AttendanceStatus, string> = {
  PRESENT: 'H',
  SICK: 'S',
  PERMIT: 'I',
  ABSENT: 'A',
  LATE: 'T',
};

export type StatusCounts = Record<AttendanceStatus, number>;

const emptyCounts = (): StatusCounts => ({ PRESENT: 0, SICK: 0, PERMIT: 0, ABSENT: 0, LATE: 0 });

export function presentPercent(c: StatusCounts): number | null {
  const total = STATUSES.reduce((sum, s) => sum + c[s], 0);
  if (total === 0) return null;
  return Math.round(((c.PRESENT + c.LATE) / total) * 1000) / 10;
}

export interface MonthlyReport {
  classroom: { id: string; name: string };
  month: string;
  days: { date: string; weekday: number; isSchoolDay: boolean; holiday: string | null }[];
  students: {
    studentId: string;
    nis: string;
    name: string;
    cells: Record<string, AttendanceStatus>;
    counts: StatusCounts;
    percentPresent: number | null;
  }[];
  filledDays: number;
}

export interface StudentReport {
  student: { id: string; nis: string; name: string };
  from: string;
  to: string;
  counts: StatusCounts;
  percentPresent: number | null;
  items: {
    date: string;
    classroom: string;
    status: AttendanceStatus;
    note: string | null;
    isHoliday: boolean;
  }[];
}

export interface AttendanceDashboard extends DayInfo {
  date: string;
  month: string;
  classrooms: {
    id: string;
    name: string;
    studentCount: number;
    filled: boolean;
    counts: StatusCounts;
    percentPresent: number | null;
  }[];
  unfilled: { id: string; name: string }[];
  attention: {
    studentId: string;
    name: string;
    nis: string;
    classroom: string;
    absentDays: number;
  }[];
  minAbsent: number;
}

const MAX_STUDENT_RANGE_DAYS = 366;

@Injectable()
export class AttendanceReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attendance: AttendanceService,
    private readonly config: AttendanceConfigService,
  ) {}

  async monthly(access: Access, q: MonthlyReportQueryDto): Promise<MonthlyReport> {
    const range = monthRange(q.month);
    if (!range) throw new BadRequestException('Bulan harus berformat YYYY-MM yang valid');
    const classroom = await this.attendance.requireClassroom(
      access,
      q.classroomId,
      'attendance.report.read',
    );
    const config = await this.config.getForSchool(access.schoolId);

    const [holidays, filled, records, counted] = await Promise.all([
      this.prisma.schoolHoliday.findMany({
        where: { schoolId: access.schoolId, date: { gte: range.from, lte: range.to } },
        select: { date: true, name: true },
      }),
      this.prisma.attendanceDay.findMany({
        where: {
          schoolId: access.schoolId,
          classroomId: classroom.id,
          date: { gte: range.from, lte: range.to },
        },
        select: { date: true },
      }),
      this.prisma.attendanceRecord.findMany({
        where: {
          schoolId: access.schoolId,
          attendanceDay: {
            classroomId: classroom.id,
            date: { gte: range.from, lte: range.to },
          },
        },
        select: { studentId: true, status: true, attendanceDay: { select: { date: true } } },
      }),
      this.prisma.$queryRaw<{ student_id: string; status: string; n: number }[]>`
        SELECT r.student_id::text AS student_id, r.status::text AS status, COUNT(*)::int AS n
        FROM attendance_records r
        JOIN attendance_days d ON d.id = r.attendance_day_id
        WHERE d.school_id = ${access.schoolId}::uuid
          AND d.classroom_id = ${classroom.id}::uuid
          AND d.date BETWEEN ${range.from} AND ${range.to}
          AND NOT EXISTS (
            SELECT 1 FROM school_holidays h WHERE h.school_id = d.school_id AND h.date = d.date
          )
        GROUP BY r.student_id, r.status`,
    ]);

    const holidayByDate = new Map(holidays.map((h) => [toYmd(h.date), h.name]));
    const days = eachDay(range.from, range.to).map((d) => ({
      date: toYmd(d),
      weekday: isoWeekday(d),
      isSchoolDay: config.schoolDays.includes(isoWeekday(d)),
      holiday: holidayByDate.get(toYmd(d)) ?? null,
    }));

    const cells = new Map<string, Record<string, AttendanceStatus>>();
    for (const r of records) {
      const row = cells.get(r.studentId) ?? {};
      row[toYmd(r.attendanceDay.date)] = r.status;
      cells.set(r.studentId, row);
    }
    const totals = new Map<string, StatusCounts>();
    for (const row of counted) {
      const c = totals.get(row.student_id) ?? emptyCounts();
      c[row.status as AttendanceStatus] = row.n;
      totals.set(row.student_id, c);
    }

    const enrolled = await this.prisma.enrollment.findMany({
      where: {
        schoolId: access.schoolId,
        classroomId: classroom.id,
        status: 'ACTIVE',
        student: { status: 'ACTIVE' },
      },
      select: { studentId: true },
    });
    const ids = new Set<string>([...enrolled.map((e) => e.studentId), ...cells.keys()]);
    const students = await this.prisma.student.findMany({
      where: { schoolId: access.schoolId, id: { in: [...ids] } },
      select: { id: true, nis: true, name: true },
      orderBy: { name: 'asc' },
    });

    const holidayDates = new Set(holidayByDate.keys());
    return {
      classroom,
      month: q.month,
      days,
      filledDays: filled.filter((f) => !holidayDates.has(toYmd(f.date))).length,
      students: students.map((s) => {
        const counts = totals.get(s.id) ?? emptyCounts();
        return {
          studentId: s.id,
          nis: s.nis,
          name: s.name,
          cells: cells.get(s.id) ?? {},
          counts,
          percentPresent: presentPercent(counts),
        };
      }),
    };
  }

  async exportMonthly(access: Access, q: MonthlyReportQueryDto): Promise<Buffer> {
    const report = await this.monthly(access, q);
    const columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'NIS', key: 'nis', width: 14 },
      { header: 'Nama', key: 'name', width: 30 },
      ...report.days.map((d) => ({
        header: String(Number(d.date.slice(8))),
        key: `d${d.date}`,
        width: 5,
      })),
      ...STATUSES.map((s) => ({ header: STATUS_LETTER[s], key: `t${s}`, width: 6 })),
      { header: '% Hadir', key: 'pct', width: 10 },
    ];
    const rows = report.students.map((s, i) => {
      const row: Record<string, string | number | null> = {
        no: i + 1,
        nis: s.nis,
        name: s.name,
        pct: s.percentPresent,
      };
      for (const d of report.days) {
        const status = s.cells[d.date];
        row[`d${d.date}`] = status ? STATUS_LETTER[status] : d.holiday || !d.isSchoolDay ? 'L' : '';
      }
      for (const st of STATUSES) row[`t${st}`] = s.counts[st];
      return row;
    });
    return buildWorkbookBuffer([
      { name: `Rekap ${report.classroom.name}`.slice(0, 31), columns, rows },
    ]);
  }

  async student(
    access: Access,
    studentId: string,
    q: StudentReportQueryDto,
  ): Promise<StudentReport> {
    const from = parseDateParam(q.from);
    const to = parseDateParam(q.to);
    if (to < from) throw new BadRequestException('Tanggal akhir tidak boleh sebelum tanggal awal');
    if ((to.getTime() - from.getTime()) / 86_400_000 >= MAX_STUDENT_RANGE_DAYS) {
      throw new BadRequestException('Rentang tanggal maksimal 366 hari');
    }

    const student = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId: access.schoolId },
      select: { id: true, nis: true, name: true },
    });
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');

    const classroomWhere = this.attendance.classroomScopeWhere(access, 'attendance.report.read');
    const [rows, holidays, inScopeEnrollment] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where: {
          schoolId: access.schoolId,
          studentId,
          attendanceDay: { date: { gte: from, lte: to }, classroom: classroomWhere },
        },
        select: {
          status: true,
          note: true,
          attendanceDay: { select: { date: true, classroom: { select: { name: true } } } },
        },
        orderBy: { attendanceDay: { date: 'desc' } },
      }),
      this.prisma.schoolHoliday.findMany({
        where: { schoolId: access.schoolId, date: { gte: from, lte: to } },
        select: { date: true },
      }),
      access.scopeFor('attendance.report.read').all
        ? Promise.resolve(1)
        : this.prisma.enrollment.count({
            where: {
              schoolId: access.schoolId,
              studentId,
              status: 'ACTIVE',
              classroom: classroomWhere,
            },
          }),
    ]);
    if (rows.length === 0 && inScopeEnrollment === 0) {
      throw new NotFoundException('Siswa tidak ditemukan');
    }

    const holidayDates = new Set(holidays.map((h) => toYmd(h.date)));
    const counts = emptyCounts();
    const items = rows.map((r) => {
      const date = toYmd(r.attendanceDay.date);
      const isHoliday = holidayDates.has(date);
      if (!isHoliday) counts[r.status] += 1;
      return {
        date,
        classroom: r.attendanceDay.classroom.name,
        status: r.status,
        note: r.note,
        isHoliday,
      };
    });
    return {
      student,
      from: q.from,
      to: q.to,
      counts,
      percentPresent: presentPercent(counts),
      items,
    };
  }

  async dashboard(access: Access, minAbsentParam?: number): Promise<AttendanceDashboard> {
    const minAbsent = minAbsentParam ?? 3;
    const todayYmd = await this.attendance.schoolToday(access.schoolId);
    const today = parseDateParam(todayYmd);
    const config = await this.config.getForSchool(access.schoolId);
    const info = await this.attendance.dayInfo(access.schoolId, today, config);
    const month = todayYmd.slice(0, 7);
    const range = monthRange(month)!;

    const year = await this.prisma.academicYear.findFirst({
      where: { schoolId: access.schoolId, isActive: true },
      select: { id: true },
    });
    const base: AttendanceDashboard = {
      date: todayYmd,
      month,
      ...info,
      classrooms: [],
      unfilled: [],
      attention: [],
      minAbsent,
    };
    if (!year) return base;

    const classrooms = await this.prisma.classroom.findMany({
      where: {
        ...this.attendance.classroomScopeWhere(access, 'attendance.record.read'),
        academicYearId: year.id,
      },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            enrollments: { where: { status: 'ACTIVE', student: { status: 'ACTIVE' } } },
          },
        },
      },
      orderBy: [{ gradeLevel: { order: 'asc' } }, { name: 'asc' }],
    });
    if (classrooms.length === 0) return base;
    const classIds = classrooms.map((c) => c.id);

    const [todayRows, attention] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where: {
          schoolId: access.schoolId,
          attendanceDay: { date: today, classroomId: { in: classIds } },
        },
        select: { status: true, attendanceDay: { select: { classroomId: true } } },
      }),
      this.prisma.$queryRaw<
        { student_id: string; name: string; nis: string; classroom: string; n: number }[]
      >`
        SELECT s.id::text AS student_id, s.name, s.nis, c.name AS classroom, COUNT(*)::int AS n
        FROM attendance_records r
        JOIN attendance_days d ON d.id = r.attendance_day_id
        JOIN students s ON s.id = r.student_id AND s.school_id = d.school_id
        JOIN classrooms c ON c.id = d.classroom_id
        WHERE d.school_id = ${access.schoolId}::uuid
          AND d.classroom_id = ANY(${classIds}::uuid[])
          AND d.date BETWEEN ${range.from} AND ${today}
          AND r.status = 'ABSENT'
          AND NOT EXISTS (
            SELECT 1 FROM school_holidays h WHERE h.school_id = d.school_id AND h.date = d.date
          )
        GROUP BY s.id, s.name, s.nis, c.name
        HAVING COUNT(*) >= ${minAbsent}
        ORDER BY COUNT(*) DESC, s.name ASC
        LIMIT 50`,
    ]);

    const todayCounts = new Map<string, StatusCounts>();
    for (const r of todayRows) {
      const c = todayCounts.get(r.attendanceDay.classroomId) ?? emptyCounts();
      c[r.status] += 1;
      todayCounts.set(r.attendanceDay.classroomId, c);
    }
    const classView = classrooms.map((c) => {
      const counts = todayCounts.get(c.id) ?? emptyCounts();
      return {
        id: c.id,
        name: c.name,
        studentCount: c._count.enrollments,
        filled: todayCounts.has(c.id),
        counts,
        percentPresent: presentPercent(counts),
      };
    });
    const expectsAttendance = info.isSchoolDay && !info.holiday;

    return {
      ...base,
      classrooms: classView,
      unfilled: expectsAttendance
        ? classView
            .filter((c) => !c.filled && c.studentCount > 0)
            .map((c) => ({ id: c.id, name: c.name }))
        : [],
      attention: attention.map((a) => ({
        studentId: a.student_id,
        name: a.name,
        nis: a.nis,
        classroom: a.classroom,
        absentDays: a.n,
      })),
    };
  }
}
