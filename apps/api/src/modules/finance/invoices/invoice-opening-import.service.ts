import { Injectable } from '@nestjs/common';
import {
  buildImportTemplate,
  cell,
  lowerKey,
  parseMoneyCell,
  parseYmdCell,
  runExcelImport,
  type ExcelImportResult,
} from '../../../common/excel/excel-import.js';
import { schoolTimezone } from '../../../common/module-config/module-config.js';
import { parseYmd, todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../sequences/number-sequence.service.js';
import { FinanceConfigService } from '../settings/finance-config.js';
import { dec, moneyStr, round2, ZERO } from '../shared/money.js';

const DEFAULT_PERIOD = 'SALDO-AWAL';

interface OpeningInvoiceRow {
  studentId: string;
  nis: string;
  feeTypeId: string;
  feeName: string;
  period: string;
  amount: string;
  issueDate: string;
  dueDate: string;
  description: string;
}

@Injectable()
export class InvoiceOpeningImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
    private readonly configService: FinanceConfigService,
  ) {}

  template(): Promise<Buffer> {
    return buildImportTemplate(
      'Tunggakan awal',
      [
        { header: 'nis', key: 'nis', width: 14 },
        { header: 'kode_biaya', key: 'kode_biaya', width: 14 },
        { header: 'periode', key: 'periode', width: 14 },
        { header: 'nominal', key: 'nominal', width: 16 },
        { header: 'tanggal_tagihan', key: 'tanggal_tagihan', width: 16 },
        { header: 'jatuh_tempo', key: 'jatuh_tempo', width: 14 },
        { header: 'keterangan', key: 'keterangan', width: 32 },
      ],
      [
        {
          nis: '2024001',
          kode_biaya: 'SPP',
          periode: '2026-05',
          nominal: 250000,
          tanggal_tagihan: '2026-05-01',
          jatuh_tempo: '2026-05-10',
          keterangan: 'Tunggakan SPP Mei (sistem lama)',
        },
      ],
    );
  }

  async import(access: Access, buffer: Buffer, dryRun: boolean): Promise<ExcelImportResult> {
    const schoolId = access.schoolId;
    const today = todayIn(await schoolTimezone(this.prisma, schoolId));
    const [students, feeTypes, activeItems] = await Promise.all([
      this.prisma.student.findMany({ where: { schoolId }, select: { id: true, nis: true } }),
      this.prisma.feeType.findMany({
        where: { schoolId },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.invoiceItem.findMany({
        where: { schoolId, isActive: true },
        select: { studentId: true, feeTypeId: true, period: true },
      }),
    ]);
    const byNis = new Map(students.map((s) => [lowerKey(s.nis), s]));
    const byCode = new Map(feeTypes.map((f) => [lowerKey(f.code), f]));
    const key = (studentId: string, feeTypeId: string, period: string) =>
      `${studentId}|${feeTypeId}|${period}`;
    const taken = new Set(activeItems.map((i) => key(i.studentId, i.feeTypeId, i.period)));
    const seen = new Set<string>();
    return runExcelImport<OpeningInvoiceRow>({
      buffer,
      dryRun,
      parse: (v) => {
        const errs: string[] = [];
        const nis = cell(v, 'nis');
        const student = byNis.get(lowerKey(nis));
        if (!nis) errs.push('NIS wajib diisi');
        else if (!student) errs.push(`NIS "${nis}" tidak ditemukan`);
        const code = cell(v, 'kode_biaya', 'kode');
        const fee = byCode.get(lowerKey(code));
        if (!code) errs.push('Kode biaya wajib diisi');
        else if (!fee) errs.push(`Kode biaya "${code}" tidak ditemukan`);
        const period = cell(v, 'periode') || DEFAULT_PERIOD;
        if (period.length > 30) errs.push('Periode maksimal 30 karakter');
        const amount = parseMoneyCell(cell(v, 'nominal', 'jumlah'));
        if (!amount) errs.push('Nominal harus angka lebih dari 0 (maks. 2 desimal)');
        const issueRaw = cell(v, 'tanggal_tagihan', 'tanggal');
        const issueDate = issueRaw ? parseYmdCell(issueRaw) : today;
        if (!issueDate) errs.push('Tanggal tagihan harus berformat YYYY-MM-DD');
        else if (issueDate > today) errs.push('Tanggal tagihan tidak boleh di masa depan');
        const dueRaw = cell(v, 'jatuh_tempo');
        const dueDate = dueRaw ? parseYmdCell(dueRaw) : issueDate;
        if (!dueDate) errs.push('Jatuh tempo harus berformat YYYY-MM-DD');
        else if (issueDate && dueDate < issueDate) errs.push('Jatuh tempo sebelum tanggal tagihan');
        const note = cell(v, 'keterangan');
        if (note.length > 200) errs.push('Keterangan maksimal 200 karakter');
        if (student && fee) {
          const k = key(student.id, fee.id, period);
          if (taken.has(k)) errs.push(`Tagihan ${fee.code} periode ${period} sudah ada`);
          else if (seen.has(k))
            errs.push('Baris duplikat (NIS, kode biaya, periode) di dalam file');
          if (!errs.length) seen.add(k);
        }
        if (errs.length || !student || !fee || !amount || !issueDate || !dueDate) {
          return { errors: errs };
        }
        return {
          value: {
            studentId: student.id,
            nis,
            feeTypeId: fee.id,
            feeName: fee.name,
            period,
            amount,
            issueDate,
            dueDate,
            description: note || `Tunggakan awal: ${fee.name} (${period})`,
          },
        };
      },
      persist: (rows) => this.persist(access, rows),
    });
  }

  private async persist(access: Access, rows: OpeningInvoiceRow[]): Promise<void> {
    const config = await this.configService.getForSchool(access.schoolId);
    await this.prisma.$transaction(
      async (tx) => {
        const created: { nis: string; number: string; total: string }[] = [];
        let grand = ZERO;
        for (const r of rows) {
          const [y, m] = r.issueDate.split('-').map(Number);
          const seq = await this.sequences.next(
            tx,
            access.schoolId,
            'invoice',
            r.issueDate.slice(0, 7),
          );
          const number = formatSequenceNumber(config.invoiceNumberFormat, {
            year: y,
            month: m,
            seq,
          });
          const total = round2(dec(r.amount));
          await tx.invoice.create({
            data: {
              schoolId: access.schoolId,
              studentId: r.studentId,
              number,
              issueDate: parseYmd(r.issueDate),
              dueDate: parseYmd(r.dueDate),
              total,
              paidAmount: ZERO,
              status: 'UNPAID',
              items: {
                create: {
                  schoolId: access.schoolId,
                  studentId: r.studentId,
                  feeTypeId: r.feeTypeId,
                  description: r.description,
                  period: r.period,
                  amount: total,
                  discount: ZERO,
                  isActive: true,
                },
              },
            },
          });
          created.push({ nis: r.nis, number, total: moneyStr(total) });
          grand = grand.add(total);
        }
        await this.audit.logAccess(tx, access, {
          action: 'finance.invoice.opening_import',
          entity: 'invoice',
          entityId: access.schoolId,
          after: { importedCount: rows.length, total: moneyStr(grand), invoices: created },
        });
      },
      { timeout: 120_000 },
    );
  }
}
