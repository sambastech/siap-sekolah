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
import { startOfDayInZone, todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { dec, moneyStr, round2, ZERO } from '../../finance/shared/money.js';
import { SavingsConfigService } from '../settings/savings-config.service.js';
import { SavingsTransactionsService } from './savings-transactions.service.js';

interface OpeningRow {
  studentId: string;
  nis: string;
  amount: string;
  date: string;
  note: string;
}

@Injectable()
export class SavingsOpeningImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: SavingsConfigService,
    private readonly transactions: SavingsTransactionsService,
  ) {}

  template(): Promise<Buffer> {
    return buildImportTemplate(
      'Saldo awal',
      [
        { header: 'nis', key: 'nis', width: 14 },
        { header: 'saldo', key: 'saldo', width: 16 },
        { header: 'tanggal', key: 'tanggal', width: 14 },
        { header: 'keterangan', key: 'keterangan', width: 32 },
      ],
      [{ nis: '2024001', saldo: 150000, tanggal: '2026-07-01', keterangan: 'Pindahan buku lama' }],
    );
  }

  async import(access: Access, buffer: Buffer, dryRun: boolean): Promise<ExcelImportResult> {
    const schoolId = access.schoolId;
    const tz = await schoolTimezone(this.prisma, schoolId);
    const today = todayIn(tz);
    const [students, used] = await Promise.all([
      this.prisma.student.findMany({
        where: { schoolId },
        select: { id: true, nis: true, status: true },
      }),
      this.prisma.savingsTransaction.findMany({
        where: { schoolId },
        distinct: ['studentId'],
        select: { studentId: true },
      }),
    ]);
    const byNis = new Map(students.map((s) => [lowerKey(s.nis), s]));
    const hasTx = new Set(used.map((u) => u.studentId));
    const seen = new Set<string>();
    return runExcelImport<OpeningRow>({
      buffer,
      dryRun,
      parse: (v) => {
        const errs: string[] = [];
        const nis = cell(v, 'nis');
        const student = byNis.get(lowerKey(nis));
        if (!nis) errs.push('NIS wajib diisi');
        else if (!student) errs.push(`NIS "${nis}" tidak ditemukan`);
        else if (student.status !== 'ACTIVE') errs.push('Siswa tidak aktif');
        else if (hasTx.has(student.id)) errs.push('Siswa sudah punya transaksi tabungan');
        else if (seen.has(student.id)) errs.push('NIS duplikat di dalam file');
        const amount = parseMoneyCell(cell(v, 'saldo', 'nominal'));
        if (!amount) errs.push('Saldo harus angka lebih dari 0 (maks. 2 desimal)');
        const dateRaw = cell(v, 'tanggal');
        const date = dateRaw ? parseYmdCell(dateRaw) : today;
        if (!date) errs.push('Tanggal harus berformat YYYY-MM-DD');
        else if (date > today) errs.push('Tanggal tidak boleh di masa depan');
        const note = cell(v, 'keterangan');
        if (note.length > 250) errs.push('Keterangan maksimal 250 karakter');
        if (errs.length || !student || !amount || !date) return { errors: errs };
        seen.add(student.id);
        return { value: { studentId: student.id, nis, amount, date, note } };
      },
      persist: async (rows) => {
        const config = await this.config.getForSchool(schoolId);
        await this.prisma.$transaction(
          async (tx) => {
            const posted: { nis: string; number: string; amount: string }[] = [];
            let total = ZERO;
            for (const r of rows) {
              const amount = round2(dec(r.amount));
              const saved = await this.transactions.postOpeningBalance(
                tx,
                access,
                {
                  studentId: r.studentId,
                  amount,
                  occurredAt: startOfDayInZone(r.date, tz),
                  note: r.note ? `Saldo awal (impor): ${r.note}` : 'Saldo awal (impor)',
                },
                { numberFormat: config.numberFormat, timezone: tz },
              );
              posted.push({ nis: r.nis, number: saved.number, amount: moneyStr(amount) });
              total = total.add(amount);
            }
            await this.audit.logAccess(tx, access, {
              action: 'savings.opening_balance.import',
              entity: 'savings_transaction',
              entityId: schoolId,
              after: { importedCount: rows.length, total: moneyStr(total), rows: posted },
            });
          },
          { timeout: 120_000 },
        );
      },
    });
  }
}
