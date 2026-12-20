import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import type { PageParams } from '../../../common/pagination/pagination.js';
import { todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import type { Access } from '../../access/permissions/access.js';
import { dec, moneyStr, round2, ZERO } from '../shared/money.js';
import {
  describeLedgerRow,
  LEDGER_ORDER,
  ledgerEvents,
  type LedgerKind,
  type LedgerRawRow,
} from './ledger-sql.js';

export interface StatementPeriod {
  from: string | null;
  to: string;
}

export interface StatementLine {
  kind: LedgerKind;
  sourceId: string;
  date: string;
  reference: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
}

export interface StatementTotals {
  openingBalance: string;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
}

export interface StudentStatement extends StatementTotals {
  school: { name: string };
  student: { id: string; nis: string; name: string; classroomName: string | null };
  period: StatementPeriod;
  lines: StatementLine[];
}

export interface LedgerLine extends StatementLine {
  studentId: string;
  studentNis: string;
  studentName: string;
}

export interface LedgerClassRecap {
  classroomId: string | null;
  classroomName: string;
  studentCount: number;
  openingBalance: string;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
}

export interface GlobalLedger extends StatementTotals {
  school: { name: string };
  period: { from: string; to: string };
  lines: LedgerLine[];
  byClass: LedgerClassRecap[];
  meta?: { page: number; pageSize: number; total: number };
}

interface LedgerFilter {
  from?: string;
  to?: string;
  classroomId?: string;
}

@Injectable()
export class StatementsService {
  constructor(private readonly prisma: PrismaService) {}

  private async school(schoolId: string) {
    return this.prisma.school.findUniqueOrThrow({
      where: { id: schoolId },
      select: { name: true, timezone: true },
    });
  }

  private checkRange(from: string | undefined, to: string) {
    if (from && from > to) {
      throw new BadRequestException('Tanggal awal tidak boleh setelah tanggal akhir');
    }
  }

  async assertStudentInScope(access: Access, studentId: string): Promise<void> {
    const found = await this.prisma.student.count({
      where: {
        id: studentId,
        schoolId: access.schoolId,
        ...studentScopeWhere(access, 'finance.invoice.read'),
      },
    });
    if (!found) throw new NotFoundException('Siswa tidak ditemukan');
  }

  async studentStatement(
    schoolId: string,
    studentId: string,
    q: { from?: string; to?: string },
  ): Promise<StudentStatement> {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId },
      select: {
        id: true,
        nis: true,
        name: true,
        enrollments: {
          where: { status: 'ACTIVE' },
          orderBy: { startDate: 'desc' },
          take: 1,
          select: { classroom: { select: { name: true } } },
        },
      },
    });
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');

    const school = await this.school(schoolId);
    const to = q.to ?? todayIn(school.timezone);
    this.checkRange(q.from, to);
    const events = ledgerEvents(schoolId, school.timezone);
    const fromFilter = q.from ? Prisma.sql`AND ev.day >= ${q.from}::date` : Prisma.empty;

    const [rows, opening] = await Promise.all([
      this.prisma.$queryRaw<LedgerRawRow[]>`
        SELECT ev.kind, ev.source_id::text, ev.student_id::text, ev.ref,
          to_char(ev.day, 'YYYY-MM-DD') AS day, ev.debit::text, ev.credit::text, ev.detail, ev.extra
        FROM (${events}) ev
        WHERE ev.student_id = ${studentId}::uuid AND ev.day <= ${to}::date ${fromFilter}
        ORDER BY ${LEDGER_ORDER}
      `,
      q.from
        ? this.prisma.$queryRaw<{ total: string }[]>`
            SELECT COALESCE(SUM(ev.debit - ev.credit), 0)::text AS total
            FROM (${events}) ev
            WHERE ev.student_id = ${studentId}::uuid AND ev.day < ${q.from}::date
          `
        : Promise.resolve([{ total: '0' }]),
    ]);

    const openingBalance = round2(dec(opening[0]?.total ?? '0'));
    let balance = openingBalance;
    let totalDebit = ZERO;
    let totalCredit = ZERO;
    const lines: StatementLine[] = rows.map((r) => {
      const debit = dec(r.debit);
      const credit = dec(r.credit);
      totalDebit = totalDebit.add(debit);
      totalCredit = totalCredit.add(credit);
      balance = balance.add(debit).sub(credit);
      return {
        kind: r.kind,
        sourceId: r.source_id,
        date: r.day,
        reference: r.ref,
        description: describeLedgerRow(r),
        debit: moneyStr(debit),
        credit: moneyStr(credit),
        balance: moneyStr(balance),
      };
    });

    return {
      school: { name: school.name },
      student: {
        id: student.id,
        nis: student.nis,
        name: student.name,
        classroomName: student.enrollments[0]?.classroom.name ?? null,
      },
      period: { from: q.from ?? null, to },
      openingBalance: moneyStr(openingBalance),
      totalDebit: moneyStr(totalDebit),
      totalCredit: moneyStr(totalCredit),
      closingBalance: moneyStr(balance),
      lines,
    };
  }

  async globalLedger(schoolId: string, q: LedgerFilter, page?: PageParams): Promise<GlobalLedger> {
    const school = await this.school(schoolId);
    const today = todayIn(school.timezone);
    const to = q.to ?? today;
    const from = q.from ?? `${to.slice(0, 7)}-01`;
    this.checkRange(from, to);
    const events = ledgerEvents(schoolId, school.timezone);
    const classFilter = q.classroomId
      ? Prisma.sql`AND EXISTS (
          SELECT 1 FROM enrollments e
          WHERE e.student_id = ev.student_id AND e.school_id = ${schoolId}::uuid
            AND e.status = 'ACTIVE' AND e.classroom_id = ${q.classroomId}::uuid
        )`
      : Prisma.empty;
    const limit = page
      ? Prisma.sql`LIMIT ${page.pageSize} OFFSET ${(page.page - 1) * page.pageSize}`
      : Prisma.empty;

    type Row = LedgerRawRow & { nis: string; name: string; run: string };
    type Totals = { opening: string; debit: string; credit: string; cnt: number };
    type ClassRow = {
      classroom_id: string | null;
      classroom_name: string | null;
      students: number;
      opening: string;
      debit: string;
      credit: string;
    };

    const [rows, totals, byClass] = await Promise.all([
      this.prisma.$queryRaw<Row[]>`
        SELECT * FROM (
          SELECT ev.kind, ev.source_id::text, ev.student_id::text, ev.ref,
            to_char(ev.day, 'YYYY-MM-DD') AS day, ev.debit::text, ev.credit::text,
            ev.detail, ev.extra, s.nis, s.name,
            SUM(ev.debit - ev.credit) OVER (ORDER BY ${LEDGER_ORDER}
              ROWS UNBOUNDED PRECEDING)::text AS run,
            ROW_NUMBER() OVER (ORDER BY ${LEDGER_ORDER}) AS rn
          FROM (${events}) ev
          JOIN students s ON s.id = ev.student_id
          WHERE ev.day BETWEEN ${from}::date AND ${to}::date ${classFilter}
        ) x
        ORDER BY x.rn
        ${limit}
      `,
      this.prisma.$queryRaw<Totals[]>`
        SELECT
          COALESCE(SUM(ev.debit - ev.credit) FILTER (WHERE ev.day < ${from}::date), 0)::text AS opening,
          COALESCE(SUM(ev.debit) FILTER (WHERE ev.day >= ${from}::date), 0)::text AS debit,
          COALESCE(SUM(ev.credit) FILTER (WHERE ev.day >= ${from}::date), 0)::text AS credit,
          COUNT(*) FILTER (WHERE ev.day >= ${from}::date)::int AS cnt
        FROM (${events}) ev
        WHERE ev.day <= ${to}::date ${classFilter}
      `,
      this.prisma.$queryRaw<ClassRow[]>`
        WITH per_student AS (
          SELECT ev.student_id,
            COALESCE(SUM(ev.debit - ev.credit) FILTER (WHERE ev.day < ${from}::date), 0) AS opening,
            COALESCE(SUM(ev.debit) FILTER (WHERE ev.day >= ${from}::date), 0) AS debit,
            COALESCE(SUM(ev.credit) FILTER (WHERE ev.day >= ${from}::date), 0) AS credit
          FROM (${events}) ev
          WHERE ev.day <= ${to}::date ${classFilter}
          GROUP BY ev.student_id
        )
        SELECT c.id::text AS classroom_id, c.name AS classroom_name,
          COUNT(*)::int AS students,
          SUM(ps.opening)::text AS opening, SUM(ps.debit)::text AS debit,
          SUM(ps.credit)::text AS credit
        FROM per_student ps
        LEFT JOIN LATERAL (
          SELECT cl.id, cl.name FROM enrollments e
          JOIN classrooms cl ON cl.id = e.classroom_id
          WHERE e.student_id = ps.student_id AND e.school_id = ${schoolId}::uuid
            AND e.status = 'ACTIVE'
          ORDER BY e.start_date DESC
          LIMIT 1
        ) c ON true
        GROUP BY c.id, c.name
        ORDER BY c.name ASC NULLS LAST
      `,
    ]);

    const t = totals[0];
    const opening = round2(dec(t?.opening ?? '0'));
    const debit = dec(t?.debit ?? '0');
    const credit = dec(t?.credit ?? '0');
    return {
      school: { name: school.name },
      period: { from, to },
      openingBalance: moneyStr(opening),
      totalDebit: moneyStr(debit),
      totalCredit: moneyStr(credit),
      closingBalance: moneyStr(opening.add(debit).sub(credit)),
      lines: rows.map((r) => ({
        kind: r.kind,
        sourceId: r.source_id,
        studentId: r.student_id,
        studentNis: r.nis,
        studentName: r.name,
        date: r.day,
        reference: r.ref,
        description: describeLedgerRow(r),
        debit: moneyStr(r.debit),
        credit: moneyStr(r.credit),
        balance: moneyStr(opening.add(dec(r.run))),
      })),
      byClass: byClass.map((c) => {
        const o = dec(c.opening);
        const d = dec(c.debit);
        const cr = dec(c.credit);
        return {
          classroomId: c.classroom_id,
          classroomName: c.classroom_name ?? 'Tanpa kelas aktif',
          studentCount: Number(c.students),
          openingBalance: moneyStr(o),
          totalDebit: moneyStr(d),
          totalCredit: moneyStr(cr),
          closingBalance: moneyStr(o.add(d).sub(cr)),
        };
      }),
      ...(page ? { meta: { ...page, total: Number(t?.cnt ?? 0) } } : {}),
    };
  }
}
