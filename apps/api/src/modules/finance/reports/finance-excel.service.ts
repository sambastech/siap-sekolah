import { Injectable } from '@nestjs/common';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { ymd } from '../../../common/utils/dates.js';
import type { ListInvoicesQueryDto } from '../invoices/dto/invoice.dto.js';
import { dec, round2, ZERO } from '../shared/money.js';
import type { ListPaymentsQueryDto } from '../payments/dto/payment.dto.js';
import type { ArrearsQueryDto, IncomeQueryDto } from './dto/reports.dto.js';
import { ReportsService } from './reports.service.js';

const INVOICE_STATUS_ID: Record<string, string> = {
  UNPAID: 'Belum Lunas',
  PARTIAL: 'Sebagian',
  PAID: 'Lunas',
  OVERDUE: 'Jatuh Tempo',
  VOID: 'Dibatalkan',
};

const PAYMENT_METHOD_ID: Record<string, string> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer Bank',
  QRIS: 'QRIS',
  VIRTUAL_ACCOUNT: 'Virtual Account',
  OTHER: 'Lainnya',
};

const PAYMENT_STATUS_ID: Record<string, string> = {
  VALID: 'Sah',
  VOID: 'Dibatalkan',
  PENDING_VOID: 'Menunggu Void',
};

const NUM_FMT_IDR = '#,##0';

@Injectable()
export class FinanceExcelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
  ) {}

  async exportInvoicesExcel(access: Access, q: ListInvoicesQueryDto): Promise<Buffer> {
    const where: Prisma.InvoiceWhereInput = {
      schoolId: access.schoolId,
      AND: [{ student: studentScopeWhere(access, 'finance.invoice.read') }],
      ...(q.status ? { status: q.status } : {}),
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.classroomId
        ? {
            student: {
              enrollments: { some: { classroomId: q.classroomId, status: 'ACTIVE' } },
            },
          }
        : {}),
      ...(q.period ? { items: { some: { period: q.period } } } : {}),
      ...(q.search
        ? {
            OR: [
              { number: { contains: q.search, mode: 'insensitive' } },
              { student: { name: { contains: q.search, mode: 'insensitive' } } },
              { student: { nis: { contains: q.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.invoice.findMany({
      where,
      include: { student: { select: { nis: true, name: true } } },
      orderBy: [{ issueDate: 'desc' }, { createdAt: 'desc' }],
      take: 50_000,
    });

    return buildWorkbookBuffer([
      {
        name: 'Daftar Tagihan',
        columns: [
          { header: 'No. Tagihan', key: 'number', width: 22 },
          { header: 'NIS', key: 'nis', width: 16 },
          { header: 'Nama Siswa', key: 'studentName', width: 26 },
          { header: 'Tanggal Terbit', key: 'issueDate', width: 15 },
          { header: 'Jatuh Tempo', key: 'dueDate', width: 15 },
          { header: 'Total (Rp)', key: 'total', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Terbayar (Rp)', key: 'paid', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Sisa (Rp)', key: 'remaining', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Status', key: 'status', width: 15 },
          { header: 'Alasan Void', key: 'voidReason', width: 26 },
        ],
        rows: rows.map((inv) => {
          const total = dec(inv.total);
          const paid = dec(inv.paidAmount);
          const remaining = inv.status === 'VOID' ? ZERO : round2(total.sub(paid));
          return {
            number: inv.number,
            nis: inv.student.nis,
            studentName: inv.student.name,
            issueDate: ymd(inv.issueDate),
            dueDate: ymd(inv.dueDate),
            total: Number(total.toFixed(2)),
            paid: Number(paid.toFixed(2)),
            remaining: Number(remaining.toFixed(2)),
            status: INVOICE_STATUS_ID[inv.status] ?? inv.status,
            voidReason: inv.voidReason ?? '',
          };
        }),
      },
    ]);
  }

  async exportPaymentsExcel(access: Access, q: ListPaymentsQueryDto): Promise<Buffer> {
    const where: Prisma.PaymentWhereInput = {
      schoolId: access.schoolId,
      AND: [{ student: studentScopeWhere(access, 'finance.payment.read') }],
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.method ? { method: q.method } : {}),
      ...(q.search
        ? {
            OR: [
              { receiptNumber: { contains: q.search, mode: 'insensitive' } },
              { student: { name: { contains: q.search, mode: 'insensitive' } } },
              { student: { nis: { contains: q.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.payment.findMany({
      where,
      include: {
        student: { select: { nis: true, name: true } },
        receivedBy: { select: { name: true } },
        allocations: { include: { invoice: { select: { number: true } } } },
      },
      orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
      take: 50_000,
    });

    return buildWorkbookBuffer([
      {
        name: 'Daftar Pembayaran',
        columns: [
          { header: 'No. Kwitansi', key: 'receipt', width: 22 },
          { header: 'Tanggal Bayar', key: 'paidAt', width: 16 },
          { header: 'NIS', key: 'nis', width: 16 },
          { header: 'Nama Siswa', key: 'studentName', width: 26 },
          { header: 'Metode', key: 'method', width: 16 },
          { header: 'Nominal (Rp)', key: 'amount', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Status', key: 'status', width: 16 },
          { header: 'Petugas', key: 'cashier', width: 22 },
          { header: 'Tagihan Dialokasikan', key: 'invoices', width: 28 },
          { header: 'Catatan', key: 'note', width: 26 },
        ],
        rows: rows.map((p) => ({
          receipt: p.receiptNumber,
          paidAt: p.paidAt.toISOString().slice(0, 10),
          nis: p.student.nis,
          studentName: p.student.name,
          method: PAYMENT_METHOD_ID[p.method] ?? p.method,
          amount: Number(dec(p.amount).toFixed(2)),
          status: PAYMENT_STATUS_ID[p.status] ?? p.status,
          cashier: p.receivedBy.name,
          invoices: p.allocations.map((a) => a.invoice.number).join(', '),
          note: p.note ?? '',
        })),
      },
    ]);
  }

  async exportArrearsExcel(access: Access, q: ArrearsQueryDto): Promise<Buffer> {
    const report = await this.reports.getArrears(access, q);

    return buildWorkbookBuffer([
      {
        name: 'Ringkasan Tunggakan',
        columns: [
          { header: 'Keterangan', key: 'label', width: 32 },
          { header: 'Jumlah Tagihan', key: 'count', width: 18 },
          { header: 'Total Nominal (Rp)', key: 'amount', width: 22, numFmt: NUM_FMT_IDR },
        ],
        rows: [
          {
            label: `Total Tunggakan (per ${report.asOf})`,
            count: report.summary.totalInvoices,
            amount: Number(report.summary.totalAmount),
          },
          {
            label: 'Umur 1–30 hari',
            count: report.summary.bucket1to30.count,
            amount: Number(report.summary.bucket1to30.amount),
          },
          {
            label: 'Umur 31–60 hari',
            count: report.summary.bucket31to60.count,
            amount: Number(report.summary.bucket31to60.amount),
          },
          {
            label: 'Umur > 60 hari',
            count: report.summary.bucketOver60.count,
            amount: Number(report.summary.bucketOver60.amount),
          },
        ],
      },
      {
        name: 'Detail Tunggakan',
        columns: [
          { header: 'No. Tagihan', key: 'invoiceNumber', width: 22 },
          { header: 'NIS', key: 'nis', width: 16 },
          { header: 'Nama Siswa', key: 'studentName', width: 26 },
          { header: 'Kelas', key: 'classroom', width: 16 },
          { header: 'Jatuh Tempo', key: 'dueDate', width: 15 },
          { header: 'Hari Terlambat', key: 'daysOverdue', width: 16 },
          { header: 'Kelompok Umur', key: 'bucket', width: 15 },
          { header: 'Total (Rp)', key: 'total', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Terbayar (Rp)', key: 'paid', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Sisa Tunggakan (Rp)', key: 'remaining', width: 20, numFmt: NUM_FMT_IDR },
        ],
        rows: report.items.map((it) => ({
          invoiceNumber: it.invoiceNumber,
          nis: it.studentNis,
          studentName: it.studentName,
          classroom: it.classroomName ?? '',
          dueDate: it.dueDate,
          daysOverdue: it.daysOverdue,
          bucket: it.bucket,
          total: Number(it.total),
          paid: Number(it.paidAmount),
          remaining: Number(it.remaining),
        })),
      },
    ]);
  }

  async exportIncomeExcel(access: Access, q: IncomeQueryDto): Promise<Buffer> {
    const report = await this.reports.getIncome(access, q);

    return buildWorkbookBuffer([
      {
        name: 'Ringkasan Penerimaan',
        columns: [
          { header: 'Keterangan', key: 'label', width: 32 },
          { header: 'Nilai', key: 'value', width: 24, numFmt: NUM_FMT_IDR },
        ],
        rows: [
          { label: 'Periode Mulai', value: report.from },
          { label: 'Periode Sampai', value: report.to },
          { label: 'Jumlah Pembayaran Sah', value: report.paymentCount },
          { label: 'Total Penerimaan (Rp)', value: Number(report.totalAmount) },
        ],
      },
      {
        name: 'Per Metode',
        columns: [
          { header: 'Metode Pembayaran', key: 'method', width: 24 },
          { header: 'Jumlah Transaksi', key: 'count', width: 18 },
          { header: 'Total (Rp)', key: 'total', width: 22, numFmt: NUM_FMT_IDR },
        ],
        rows: report.byMethod.map((m) => ({
          method: PAYMENT_METHOD_ID[m.method] ?? m.method,
          count: m.count,
          total: Number(m.total),
        })),
      },
      {
        name: 'Per Jenis Biaya',
        columns: [
          { header: 'Kode', key: 'code', width: 16 },
          { header: 'Jenis Biaya', key: 'name', width: 28 },
          { header: 'Total (Rp)', key: 'total', width: 22, numFmt: NUM_FMT_IDR },
        ],
        rows: report.byFeeType.map((f) => ({
          code: f.code,
          name: f.name,
          total: Number(f.total),
        })),
      },
      {
        name: 'Per Petugas',
        columns: [
          { header: 'Nama Petugas', key: 'name', width: 28 },
          { header: 'Jumlah Transaksi', key: 'count', width: 18 },
          { header: 'Total (Rp)', key: 'total', width: 22, numFmt: NUM_FMT_IDR },
        ],
        rows: report.byCashier.map((c) => ({
          name: c.name,
          count: c.count,
          total: Number(c.total),
        })),
      },
    ]);
  }
}
