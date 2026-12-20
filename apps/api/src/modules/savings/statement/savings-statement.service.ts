import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { dec, moneyStr, ZERO } from '../../finance/shared/money.js';
import { PAYMENT_METHOD_LABEL } from '../../finance/statements/ledger-sql.js';

export type SavingsLineKind = 'DEPOSIT' | 'WITHDRAWAL' | 'DEPOSIT_VOID' | 'WITHDRAWAL_VOID';

export const SAVINGS_KIND_LABEL: Record<SavingsLineKind, string> = {
  DEPOSIT: 'Setoran',
  WITHDRAWAL: 'Penarikan',
  DEPOSIT_VOID: 'Pembatalan setoran',
  WITHDRAWAL_VOID: 'Pembatalan penarikan',
};

export interface SavingsStatementLine {
  kind: SavingsLineKind;
  sourceId: string;
  date: string;
  reference: string;
  description: string;
  moneyIn: string;
  moneyOut: string;
  balance: string;
}

export interface SavingsStatement {
  school: { name: string };
  student: { id: string; nis: string; name: string; classroomName: string | null };
  account: { status: string; openedAt: string } | null;
  period: { from: string | null; to: string };
  openingBalance: string;
  totalIn: string;
  totalOut: string;
  closingBalance: string;
  lines: SavingsStatementLine[];
}

interface RawRow {
  is_void: boolean;
  source_id: string;
  ref: string;
  day: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  amount: string;
  method: string;
  extra: string | null;
}

function events(schoolId: string, studentId: string, tz: string): Prisma.Sql {
  return Prisma.sql`
    SELECT false AS is_void, 1 AS ord, t.id AS source_id, t.number AS ref,
      (t.occurred_at AT TIME ZONE ${tz})::date AS day, t.occurred_at AS ts,
      t.type::text AS type, t.amount, t.method::text AS method, t.note AS extra
    FROM savings_transactions t
    WHERE t.school_id = ${schoolId}::uuid AND t.student_id = ${studentId}::uuid
    UNION ALL
    SELECT true, 2, t.id, t.number, (t.voided_at AT TIME ZONE ${tz})::date, t.voided_at,
      t.type::text, t.amount, t.method::text, t.void_reason
    FROM savings_transactions t
    WHERE t.school_id = ${schoolId}::uuid AND t.student_id = ${studentId}::uuid
      AND t.status = 'VOID' AND t.voided_at IS NOT NULL
  `;
}

const signed = (r: Pick<RawRow, 'is_void' | 'type' | 'amount'>) => {
  const amount = dec(r.amount);
  const positive = (r.type === 'DEPOSIT') !== r.is_void;
  return positive ? amount : amount.neg();
};

@Injectable()
export class SavingsStatementService {
  constructor(private readonly prisma: PrismaService) {}

  async statement(
    schoolId: string,
    studentId: string,
    q: { from?: string; to?: string },
  ): Promise<SavingsStatement> {
    const [student, school] = await Promise.all([
      this.prisma.student.findFirst({
        where: { id: studentId, schoolId },
        select: {
          id: true,
          nis: true,
          name: true,
          savingsAccount: { select: { status: true, openedAt: true } },
          enrollments: {
            where: { status: 'ACTIVE' },
            orderBy: { startDate: 'desc' },
            take: 1,
            select: { classroom: { select: { name: true } } },
          },
        },
      }),
      this.prisma.school.findUniqueOrThrow({
        where: { id: schoolId },
        select: { name: true, timezone: true },
      }),
    ]);
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');
    const to = q.to ?? todayIn(school.timezone);
    if (q.from && q.from > to) {
      throw new BadRequestException('Tanggal awal tidak boleh setelah tanggal akhir');
    }

    const ev = events(schoolId, studentId, school.timezone);
    const fromFilter = q.from ? Prisma.sql`AND ev.day >= ${q.from}::date` : Prisma.empty;
    const [rows, before] = await Promise.all([
      this.prisma.$queryRaw<RawRow[]>`
        SELECT ev.is_void, ev.source_id::text, ev.ref, to_char(ev.day, 'YYYY-MM-DD') AS day,
          ev.type, ev.amount::text, ev.method, ev.extra
        FROM (${ev}) ev
        WHERE ev.day <= ${to}::date ${fromFilter}
        ORDER BY ev.day ASC, ev.ts ASC, ev.ord ASC, ev.source_id ASC
      `,
      q.from
        ? this.prisma.$queryRaw<{ is_void: boolean; type: RawRow['type']; amount: string }[]>`
            SELECT ev.is_void, ev.type, SUM(ev.amount)::text AS amount
            FROM (${ev}) ev
            WHERE ev.day < ${q.from}::date
            GROUP BY ev.is_void, ev.type
          `
        : Promise.resolve([]),
    ]);

    const opening = before.reduce((acc, r) => acc.add(signed(r)), ZERO);
    let balance = opening;
    let totalIn = ZERO;
    let totalOut = ZERO;
    const lines = rows.map((r): SavingsStatementLine => {
      const delta = signed(r);
      balance = balance.add(delta);
      if (delta.isPositive()) totalIn = totalIn.add(delta);
      else totalOut = totalOut.add(delta.neg());
      const voidKind = r.type === 'DEPOSIT' ? 'DEPOSIT_VOID' : 'WITHDRAWAL_VOID';
      const kind: SavingsLineKind = r.is_void ? voidKind : r.type;
      const method = PAYMENT_METHOD_LABEL[r.method] ?? r.method;
      const extra = r.extra ? (r.is_void ? `Alasan: ${r.extra}` : r.extra) : '';
      return {
        kind,
        sourceId: r.source_id,
        date: r.day,
        reference: r.ref,
        description: [method, extra].filter(Boolean).join(' · '),
        moneyIn: moneyStr(delta.isPositive() ? delta : ZERO),
        moneyOut: moneyStr(delta.isPositive() ? ZERO : delta.neg()),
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
      account: student.savingsAccount
        ? {
            status: student.savingsAccount.status,
            openedAt: student.savingsAccount.openedAt.toISOString(),
          }
        : null,
      period: { from: q.from ?? null, to },
      openingBalance: moneyStr(opening),
      totalIn: moneyStr(totalIn),
      totalOut: moneyStr(totalOut),
      closingBalance: moneyStr(balance),
      lines,
    };
  }

  async excel(schoolId: string, studentId: string, q: { from?: string; to?: string }) {
    const s = await this.statement(schoolId, studentId, q);
    const num = (v: string) => Number(v);
    const fmt = '#,##0';
    const buffer = await buildWorkbookBuffer([
      {
        name: 'Buku Tabungan',
        columns: [
          { header: 'Tanggal', key: 'date', width: 13 },
          { header: 'Jenis', key: 'kind', width: 22 },
          { header: 'No. Transaksi', key: 'reference', width: 22 },
          { header: 'Keterangan', key: 'description', width: 32 },
          { header: 'Setoran (Rp)', key: 'in', width: 18, numFmt: fmt },
          { header: 'Penarikan (Rp)', key: 'out', width: 18, numFmt: fmt },
          { header: 'Saldo (Rp)', key: 'balance', width: 18, numFmt: fmt },
        ],
        rows: [
          { date: s.period.from ?? '', kind: 'Saldo awal', balance: num(s.openingBalance) },
          ...s.lines.map((l) => ({
            date: l.date,
            kind: SAVINGS_KIND_LABEL[l.kind],
            reference: l.reference,
            description: l.description,
            in: num(l.moneyIn),
            out: num(l.moneyOut),
            balance: num(l.balance),
          })),
          {
            kind: 'Saldo akhir',
            in: num(s.totalIn),
            out: num(s.totalOut),
            balance: num(s.closingBalance),
          },
        ],
      },
    ]);
    return { buffer, nis: s.student.nis };
  }
}
