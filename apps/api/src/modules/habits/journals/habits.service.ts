import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { classStudents } from '../../academic/shared/academic-shared.js';
import type { HabitCommentDto, SaveHabitEntryDto } from './dto/habits.dto.js';
import { HABITS, HABIT_KEYS, normalizeHabits } from '../shared/habits.js';

const EDIT_WINDOW_DAYS = 7;
const toDate = (v: string) => new Date(`${v}T00:00:00.000Z`);
const ymd = (d: Date) => d.toISOString().slice(0, 10);

function monthRange(month: string) {
  const [y, m] = month.split('-').map(Number);
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}

type Entry = {
  id: string;
  date: Date;
  habits: unknown;
  wakeTime: string | null;
  sleepTime: string | null;
  note: string | null;
  teacherNote: string | null;
};

function entryView(e: Entry) {
  return {
    id: e.id,
    date: ymd(e.date),
    habits: normalizeHabits(e.habits),
    wakeTime: e.wakeTime,
    sleepTime: e.sleepTime,
    note: e.note,
    teacherNote: e.teacherNote,
  };
}

@Injectable()
export class HabitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async today(schoolId: string) {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: schoolId },
      select: { timezone: true },
    });
    return todayIn(school.timezone);
  }

  private entries(schoolId: string, studentId: string, month: string) {
    return this.prisma.habitJournal.findMany({
      where: { schoolId, studentId, date: monthRange(month) },
      orderBy: { date: 'asc' },
    });
  }

  async portalMonth(schoolId: string, studentId: string, month: string) {
    const [rows, today] = await Promise.all([
      this.entries(schoolId, studentId, month),
      this.today(schoolId),
    ]);
    return {
      habits: HABITS,
      today,
      editWindowDays: EDIT_WINDOW_DAYS,
      entries: rows.map(entryView),
    };
  }

  async portalSave(schoolId: string, studentId: string, dto: SaveHabitEntryDto) {
    const today = await this.today(schoolId);
    const earliest = ymd(new Date(toDate(today).getTime() - (EDIT_WINDOW_DAYS - 1) * 86_400_000));
    if (dto.date > today) throw new BadRequestException('Jurnal tidak bisa diisi untuk hari esok');
    if (dto.date < earliest)
      throw new BadRequestException(
        `Jurnal hanya bisa diisi untuk ${EDIT_WINDOW_DAYS} hari terakhir`,
      );
    const unknown = Object.keys(dto.habits).find((k) => !(HABIT_KEYS as string[]).includes(k));
    if (unknown) throw new BadRequestException('Isian kebiasaan tidak dikenal');
    const data = {
      habits: normalizeHabits(dto.habits),
      wakeTime: dto.wakeTime || null,
      sleepTime: dto.sleepTime || null,
      note: dto.note?.trim() || null,
    };
    const row = await this.prisma.habitJournal.upsert({
      where: { studentId_date: { studentId, date: toDate(dto.date) } },
      create: { ...data, schoolId, studentId, date: toDate(dto.date) },
      update: data,
    });
    return entryView(row);
  }

  private assertClass(
    access: Access,
    code: 'habits.journal.read' | 'habits.journal.comment',
    classroomId: string,
  ) {
    if (!access.canAccessClassroom(code, classroomId))
      throw new ForbiddenException('Anda tidak memiliki akses ke kelas ini');
  }

  async options(access: Access) {
    const schoolId = access.schoolId;
    const scope = access.scopeFor('habits.journal.read');
    const [year, today] = await Promise.all([
      this.prisma.academicYear.findFirst({
        where: { schoolId, isActive: true },
        select: { id: true },
      }),
      this.today(schoolId),
    ]);
    const classrooms = year
      ? await this.prisma.classroom.findMany({
          where: {
            schoolId,
            academicYearId: year.id,
            ...(scope.all ? {} : { id: { in: [...scope.classroomIds] } }),
          },
          select: { id: true, name: true },
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
        })
      : [];
    return { classrooms, month: today.slice(0, 7) };
  }

  async recap(access: Access, classroomId: string, month: string) {
    this.assertClass(access, 'habits.journal.read', classroomId);
    const classroom = await this.prisma.classroom.findFirst({
      where: { id: classroomId, schoolId: access.schoolId },
      select: { id: true, name: true },
    });
    if (!classroom) throw new NotFoundException('Kelas tidak ditemukan');
    const students = await classStudents(this.prisma, access.schoolId, classroomId);
    const rows = await this.prisma.habitJournal.findMany({
      where: {
        schoolId: access.schoolId,
        studentId: { in: students.map((s) => s.id) },
        date: monthRange(month),
      },
      select: { studentId: true, habits: true },
    });
    const byStudent = new Map<string, { days: number; counts: Record<string, number> }>();
    for (const r of rows) {
      const agg = byStudent.get(r.studentId) ?? {
        days: 0,
        counts: Object.fromEntries(HABIT_KEYS.map((k) => [k, 0])),
      };
      agg.days += 1;
      const h = normalizeHabits(r.habits);
      for (const k of HABIT_KEYS) if (h[k]) agg.counts[k] += 1;
      byStudent.set(r.studentId, agg);
    }
    return {
      classroom,
      month,
      habits: HABITS,
      rows: students.map((s) => {
        const agg = byStudent.get(s.id);
        return {
          student: { id: s.id, name: s.name, nis: s.nis },
          days: agg?.days ?? 0,
          counts: agg?.counts ?? Object.fromEntries(HABIT_KEYS.map((k) => [k, 0])),
        };
      }),
    };
  }

  private async studentClass(access: Access, studentId: string) {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { schoolId: access.schoolId, studentId, status: 'ACTIVE' },
      select: { classroomId: true, student: { select: { id: true, name: true, nis: true } } },
      orderBy: { startDate: 'desc' },
    });
    if (!enrollment) throw new NotFoundException('Siswa tidak ditemukan');
    return enrollment;
  }

  async studentMonth(access: Access, studentId: string, month: string) {
    const e = await this.studentClass(access, studentId);
    this.assertClass(access, 'habits.journal.read', e.classroomId);
    const rows = await this.entries(access.schoolId, studentId, month);
    return {
      student: e.student,
      habits: HABITS,
      canComment: access.canAccessClassroom('habits.journal.comment', e.classroomId),
      entries: rows.map(entryView),
    };
  }

  async comment(access: Access, entryId: string, dto: HabitCommentDto) {
    const row = await this.prisma.habitJournal.findFirst({
      where: { id: entryId, schoolId: access.schoolId },
    });
    if (!row) throw new NotFoundException('Jurnal tidak ditemukan');
    const e = await this.studentClass(access, row.studentId);
    this.assertClass(access, 'habits.journal.comment', e.classroomId);
    const teacherNote = dto.teacherNote?.trim() || null;
    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.habitJournal.update({ where: { id: entryId }, data: { teacherNote } });
      await this.audit.logAccess(tx, access, {
        action: 'habits.journal.comment',
        entity: 'habit_journal',
        entityId: entryId,
        before: { teacherNote: row.teacherNote },
        after: { teacherNote },
      });
      return u;
    });
    return entryView(updated);
  }
}
