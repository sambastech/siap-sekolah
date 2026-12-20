import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import type { PageParams } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { todayIn } from '../../../common/utils/dates.js';
import { moneyStr } from '../shared/money.js';
import type { ArrearsQueryDto, IncomeQueryDto } from './dto/reports.dto.js';

export interface ArrearsRow {
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentNis: string;
  studentName: string;
  classroomName: string | null;
  dueDate: string;
  daysOverdue: number;
  bucket: '1-30' | '31-60' | '>60';
  total: string;
  paidAmount: string;
  remaining: string;
}

export interface ArrearsReport {
  asOf: string;
  summary: {
    totalAmount: string;
    totalInvoices: number;
    bucket1to30: { count: number; amount: string };
    bucket31to60: { count: number; amount: string };
    bucketOver60: { count: number; amount: string };
  };
  items: ArrearsRow[];
  meta?: { page: number; pageSize: number; total: number };
}

export interface IncomeReport {
  from: string;
  to: string;
  totalAmount: string;
  paymentCount: number;
  byMethod: { method: string; count: number; total: string }[];
  byCashier: { userId: string; name: string; count: number; total: string }[];
  byFeeType: { feeTypeId: string; code: string; name: string; total: string }[];
}

export interface DashboardSummary {
  kpi: {
    incomeThisMonth: string;
    totalReceivables: string;
    overdueTotal: string;
    overdueCount: number;
    pendingApprovals: number;
  };
  monthlySeries: { month: string; billed: string; collected: string }[];
  recentPayments: {
    id: string;
    receiptNumber: string;
    studentName: string;
    amount: string;
    method: string;
    paidAt: string;
  }[];
  topOverdue: {
    invoiceId: string;
    invoiceNumber: string;
    studentName: string;
    dueDate: string;
    daysOverdue: number;
    remaining: string;
  }[];
}

function csvCell(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? '' : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replaceAll('"', '""')}"`;
}

function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [headers.map(csvCell).join(',')];
  for (const r of rows) lines.push(r.map(csvCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getSchoolTimezone(schoolId: string): Promise<string> {
    const s = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { timezone: true },
    });
    return s?.timezone ?? 'Asia/Jakarta';
  }

  async getArrears(access: Access, q: ArrearsQueryDto, page?: PageParams): Promise<ArrearsReport> {
    const tz = await this.getSchoolTimezone(access.schoolId);
    const asOf = todayIn(tz);

    type ArrearsRawRow = {
      invoice_id: string;
      invoice_number: string;
      student_id: string;
      student_nis: string;
      student_name: string;
      classroom_name: string | null;
      due_date: string;
      days_overdue: number;
      total: string;
      paid_amount: string;
      remaining: string;
    };
    type ArrearsSummaryRaw = {
      total_amount: string;
      total_invoices: number;
      c1: number;
      a1: string;
      c2: number;
      a2: string;
      c3: number;
      a3: string;
    };

    const classroomId = q.classroomId;
    const lateralJoin = Prisma.raw(classroomId ? 'JOIN' : 'LEFT JOIN');
    const lateralFilter = classroomId
      ? Prisma.sql`AND e.classroom_id = ${classroomId}::uuid`
      : Prisma.empty;
    const summaryFilter = classroomId
      ? Prisma.sql`AND EXISTS (
          SELECT 1 FROM enrollments e
          WHERE e.student_id = i.student_id
            AND e.school_id = ${access.schoolId}::uuid
            AND e.status = 'ACTIVE'
            AND e.classroom_id = ${classroomId}::uuid
        )`
      : Prisma.empty;
    const limit = page
      ? Prisma.sql`LIMIT ${page.pageSize} OFFSET ${(page.page - 1) * page.pageSize}`
      : Prisma.empty;

    const [rows, summaryRows] = await Promise.all([
      this.prisma.$queryRaw<ArrearsRawRow[]>`
        SELECT
          i.id::text AS invoice_id,
          i.number AS invoice_number,
          s.id::text AS student_id,
          s.nis AS student_nis,
          s.name AS student_name,
          c.name AS classroom_name,
          to_char(i.due_date, 'YYYY-MM-DD') AS due_date,
          (${asOf}::date - i.due_date)::int AS days_overdue,
          i.total::text AS total,
          i.paid_amount::text AS paid_amount,
          (i.total - i.paid_amount)::text AS remaining
        FROM invoices i
        JOIN students s ON s.id = i.student_id
        ${lateralJoin} LATERAL (
          SELECT cl.name
          FROM enrollments e
          JOIN classrooms cl ON cl.id = e.classroom_id
          WHERE e.student_id = s.id
            AND e.school_id = ${access.schoolId}::uuid
            AND e.status = 'ACTIVE'
            ${lateralFilter}
          ORDER BY e.start_date DESC
          LIMIT 1
        ) c ON true
        WHERE i.school_id = ${access.schoolId}::uuid
          AND i.status IN ('UNPAID', 'PARTIAL')
          AND i.due_date < ${asOf}::date
        ORDER BY i.due_date ASC, i.number ASC
        ${limit}
      `,
      this.prisma.$queryRaw<ArrearsSummaryRaw[]>`
        SELECT
          COALESCE(SUM(i.total - i.paid_amount), 0)::text AS total_amount,
          COUNT(*)::int AS total_invoices,
          COUNT(*) FILTER (WHERE (${asOf}::date - i.due_date) BETWEEN 1 AND 30)::int AS c1,
          COALESCE(SUM(i.total - i.paid_amount) FILTER (WHERE (${asOf}::date - i.due_date) BETWEEN 1 AND 30), 0)::text AS a1,
          COUNT(*) FILTER (WHERE (${asOf}::date - i.due_date) BETWEEN 31 AND 60)::int AS c2,
          COALESCE(SUM(i.total - i.paid_amount) FILTER (WHERE (${asOf}::date - i.due_date) BETWEEN 31 AND 60), 0)::text AS a2,
          COUNT(*) FILTER (WHERE (${asOf}::date - i.due_date) > 60)::int AS c3,
          COALESCE(SUM(i.total - i.paid_amount) FILTER (WHERE (${asOf}::date - i.due_date) > 60), 0)::text AS a3
        FROM invoices i
        WHERE i.school_id = ${access.schoolId}::uuid
          AND i.status IN ('UNPAID', 'PARTIAL')
          AND i.due_date < ${asOf}::date
          ${summaryFilter}
      `,
    ]);

    const s = summaryRows[0];
    const items: ArrearsRow[] = rows.map((r) => ({
      invoiceId: r.invoice_id,
      invoiceNumber: r.invoice_number,
      studentId: r.student_id,
      studentNis: r.student_nis,
      studentName: r.student_name,
      classroomName: r.classroom_name,
      dueDate: r.due_date,
      daysOverdue: Number(r.days_overdue),
      bucket:
        Number(r.days_overdue) <= 30 ? '1-30' : Number(r.days_overdue) <= 60 ? '31-60' : '>60',
      total: moneyStr(r.total),
      paidAmount: moneyStr(r.paid_amount),
      remaining: moneyStr(r.remaining),
    }));

    return {
      asOf,
      summary: {
        totalAmount: moneyStr(s?.total_amount ?? '0'),
        totalInvoices: Number(s?.total_invoices ?? 0),
        bucket1to30: { count: Number(s?.c1 ?? 0), amount: moneyStr(s?.a1 ?? '0') },
        bucket31to60: { count: Number(s?.c2 ?? 0), amount: moneyStr(s?.a2 ?? '0') },
        bucketOver60: { count: Number(s?.c3 ?? 0), amount: moneyStr(s?.a3 ?? '0') },
      },
      items,
      ...(page ? { meta: { ...page, total: Number(s?.total_invoices ?? 0) } } : {}),
    };
  }

  async exportArrearsCsv(access: Access, q: ArrearsQueryDto): Promise<string> {
    const report = await this.getArrears(access, q);
    return toCsv(
      [
        'No. Tagihan',
        'NIS',
        'Nama Siswa',
        'Kelas',
        'Jatuh Tempo',
        'Terlambat (Hari)',
        'Kelompok Umur',
        'Total',
        'Terbayar',
        'Sisa',
      ],
      report.items.map((r) => [
        r.invoiceNumber,
        r.studentNis,
        r.studentName,
        r.classroomName ?? '',
        r.dueDate,
        r.daysOverdue,
        r.bucket,
        r.total,
        r.paidAmount,
        r.remaining,
      ]),
    );
  }

  async getIncome(access: Access, q: IncomeQueryDto): Promise<IncomeReport> {
    const tz = await this.getSchoolTimezone(access.schoolId);
    const today = todayIn(tz);
    const from = q.from ?? `${today.slice(0, 7)}-01`;
    const to = q.to ?? today;

    const fromTs = new Date(`${from}T00:00:00Z`);
    const toTs = new Date(`${to}T23:59:59.999Z`);

    const [totals, byMethod, byCashier, byFeeType] = await Promise.all([
      this.prisma.$queryRaw<{ total: string; cnt: number }[]>`
        SELECT COALESCE(SUM(amount), 0)::text AS total, COUNT(*)::int AS cnt
        FROM payments
        WHERE school_id = ${access.schoolId}::uuid
          AND status = 'VALID'
          AND paid_at >= ${fromTs} AND paid_at <= ${toTs}
      `,
      this.prisma.$queryRaw<{ method: string; cnt: number; total: string }[]>`
        SELECT method::text AS method, COUNT(*)::int AS cnt, COALESCE(SUM(amount), 0)::text AS total
        FROM payments
        WHERE school_id = ${access.schoolId}::uuid
          AND status = 'VALID'
          AND paid_at >= ${fromTs} AND paid_at <= ${toTs}
        GROUP BY method
        ORDER BY total DESC
      `,
      this.prisma.$queryRaw<{ user_id: string; name: string; cnt: number; total: string }[]>`
        SELECT u.id::text AS user_id, u.name, COUNT(*)::int AS cnt, COALESCE(SUM(p.amount), 0)::text AS total
        FROM payments p
        JOIN users u ON u.id = p.received_by
        WHERE p.school_id = ${access.schoolId}::uuid
          AND p.status = 'VALID'
          AND p.paid_at >= ${fromTs} AND p.paid_at <= ${toTs}
        GROUP BY u.id, u.name
        ORDER BY total DESC
      `,
      this.prisma.$queryRaw<{ fee_type_id: string; code: string; name: string; total: string }[]>`
        SELECT
          ft.id::text AS fee_type_id,
          ft.code,
          ft.name,
          COALESCE(SUM(
            CASE
              WHEN i.total > 0 THEN pa.amount * ((ii.amount - ii.discount) / i.total)
              ELSE 0
            END
          ), 0)::text AS total
        FROM payments p
        JOIN payment_allocations pa ON pa.payment_id = p.id
        JOIN invoices i ON i.id = pa.invoice_id
        JOIN invoice_items ii ON ii.invoice_id = i.id
        JOIN fee_types ft ON ft.id = ii.fee_type_id
        WHERE p.school_id = ${access.schoolId}::uuid
          AND p.status = 'VALID'
          AND p.paid_at >= ${fromTs} AND p.paid_at <= ${toTs}
        GROUP BY ft.id, ft.code, ft.name
        ORDER BY total DESC
      `,
    ]);

    return {
      from,
      to,
      totalAmount: moneyStr(totals[0]?.total ?? '0'),
      paymentCount: Number(totals[0]?.cnt ?? 0),
      byMethod: byMethod.map((r) => ({
        method: r.method,
        count: Number(r.cnt),
        total: moneyStr(r.total),
      })),
      byCashier: byCashier.map((r) => ({
        userId: r.user_id,
        name: r.name,
        count: Number(r.cnt),
        total: moneyStr(r.total),
      })),
      byFeeType: byFeeType.map((r) => ({
        feeTypeId: r.fee_type_id,
        code: r.code,
        name: r.name,
        total: moneyStr(r.total),
      })),
    };
  }

  async exportIncomeCsv(access: Access, q: IncomeQueryDto): Promise<string> {
    const report = await this.getIncome(access, q);
    const rows: (string | number)[][] = [
      ...report.byFeeType.map((r) => ['Jenis Biaya', `${r.code} - ${r.name}`, '-', r.total]),
      ...report.byMethod.map((r) => ['Metode', r.method, r.count, r.total]),
      ...report.byCashier.map((r) => ['Petugas', r.name, r.count, r.total]),
    ];
    return toCsv(['Kategori', 'Keterangan', 'Jumlah Transaksi', 'Total (Rp)'], rows);
  }

  async getDashboard(access: Access): Promise<DashboardSummary> {
    const tz = await this.getSchoolTimezone(access.schoolId);
    const today = todayIn(tz);
    const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);

    const [
      incomeMonthRow,
      invoiceKpiRow,
      pendingApprovals,
      billedSeries,
      collectedSeries,
      recentPayments,
      topOverdue,
    ] = await Promise.all([
      this.prisma.$queryRaw<{ total: string }[]>`
        SELECT COALESCE(SUM(amount), 0)::text AS total
        FROM payments
        WHERE school_id = ${access.schoolId}::uuid
          AND status = 'VALID'
          AND paid_at >= ${monthStart}
      `,
      this.prisma.$queryRaw<{ receivables: string; overdue_total: string; overdue_cnt: number }[]>`
        SELECT
          COALESCE(SUM(total - paid_amount), 0)::text AS receivables,
          COALESCE(SUM(total - paid_amount) FILTER (WHERE due_date < ${today}::date), 0)::text AS overdue_total,
          COUNT(*) FILTER (WHERE due_date < ${today}::date)::int AS overdue_cnt
        FROM invoices
        WHERE school_id = ${access.schoolId}::uuid
          AND status IN ('UNPAID', 'PARTIAL')
      `,
      this.prisma.approvalRequest.count({
        where: { schoolId: access.schoolId, status: 'PENDING' },
      }),
      this.prisma.$queryRaw<{ month: string; total: string }[]>`
        SELECT to_char(issue_date, 'YYYY-MM') AS month, COALESCE(SUM(total), 0)::text AS total
        FROM invoices
        WHERE school_id = ${access.schoolId}::uuid
          AND status <> 'VOID'
          AND issue_date >= (${today}::date - INTERVAL '5 months')::date
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      this.prisma.$queryRaw<{ month: string; total: string }[]>`
        SELECT to_char(paid_at AT TIME ZONE ${tz}, 'YYYY-MM') AS month, COALESCE(SUM(amount), 0)::text AS total
        FROM payments
        WHERE school_id = ${access.schoolId}::uuid
          AND status = 'VALID'
          AND paid_at >= (NOW() - INTERVAL '5 months')
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      this.prisma.payment.findMany({
        where: { schoolId: access.schoolId, status: 'VALID' },
        select: {
          id: true,
          receiptNumber: true,
          amount: true,
          method: true,
          paidAt: true,
          student: { select: { name: true } },
        },
        orderBy: { paidAt: 'desc' },
        take: 5,
      }),
      this.prisma.$queryRaw<
        {
          invoice_id: string;
          invoice_number: string;
          student_name: string;
          due_date: string;
          days_overdue: number;
          remaining: string;
        }[]
      >`
        SELECT
          i.id::text AS invoice_id,
          i.number AS invoice_number,
          s.name AS student_name,
          to_char(i.due_date, 'YYYY-MM-DD') AS due_date,
          (${today}::date - i.due_date)::int AS days_overdue,
          (i.total - i.paid_amount)::text AS remaining
        FROM invoices i
        JOIN students s ON s.id = i.student_id
        WHERE i.school_id = ${access.schoolId}::uuid
          AND i.status IN ('UNPAID', 'PARTIAL')
          AND i.due_date < ${today}::date
        ORDER BY i.due_date ASC, (i.total - i.paid_amount) DESC
        LIMIT 5
      `,
    ]);

    const months = new Set<string>([
      ...billedSeries.map((b) => b.month),
      ...collectedSeries.map((c) => c.month),
    ]);
    const billedMap = new Map(billedSeries.map((b) => [b.month, moneyStr(b.total)]));
    const collectedMap = new Map(collectedSeries.map((c) => [c.month, moneyStr(c.total)]));

    const monthlySeries = [...months].sort().map((m) => ({
      month: m,
      billed: billedMap.get(m) ?? '0.00',
      collected: collectedMap.get(m) ?? '0.00',
    }));

    return {
      kpi: {
        incomeThisMonth: moneyStr(incomeMonthRow[0]?.total ?? '0'),
        totalReceivables: moneyStr(invoiceKpiRow[0]?.receivables ?? '0'),
        overdueTotal: moneyStr(invoiceKpiRow[0]?.overdue_total ?? '0'),
        overdueCount: Number(invoiceKpiRow[0]?.overdue_cnt ?? 0),
        pendingApprovals,
      },
      monthlySeries,
      recentPayments: recentPayments.map((p) => ({
        id: p.id,
        receiptNumber: p.receiptNumber,
        studentName: p.student.name,
        amount: moneyStr(p.amount),
        method: p.method,
        paidAt: p.paidAt.toISOString(),
      })),
      topOverdue: topOverdue.map((r) => ({
        invoiceId: r.invoice_id,
        invoiceNumber: r.invoice_number,
        studentName: r.student_name,
        dueDate: r.due_date,
        daysOverdue: Number(r.days_overdue),
        remaining: moneyStr(r.remaining),
      })),
    };
  }
}
