import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer, type ExcelColumnSpec } from '../../../common/excel/excel.util.js';
import { LEDGER_KIND_LABEL } from './ledger-sql.js';
import {
  StatementsService,
  type StatementLine,
  type StatementTotals,
} from './statements.service.js';

const NUM_FMT_IDR = '#,##0';
const num = (v: string) => Number(v);

const MONEY_COLUMNS: ExcelColumnSpec[] = [
  { header: 'Debit / Tagihan (Rp)', key: 'debit', width: 20, numFmt: NUM_FMT_IDR },
  { header: 'Kredit / Bayar (Rp)', key: 'credit', width: 20, numFmt: NUM_FMT_IDR },
  { header: 'Saldo (Rp)', key: 'balance', width: 18, numFmt: NUM_FMT_IDR },
];

function lineRow(l: StatementLine) {
  return {
    date: l.date,
    kind: LEDGER_KIND_LABEL[l.kind],
    reference: l.reference,
    description: l.description,
    debit: num(l.debit),
    credit: num(l.credit),
    balance: num(l.balance),
  };
}

function edgeRows(t: StatementTotals, firstDate: string) {
  return {
    opening: { date: firstDate, kind: 'Saldo awal', balance: num(t.openingBalance) },
    closing: {
      kind: 'Saldo akhir',
      debit: num(t.totalDebit),
      credit: num(t.totalCredit),
      balance: num(t.closingBalance),
    },
  };
}

@Injectable()
export class StatementsExcelService {
  constructor(private readonly statements: StatementsService) {}

  async studentStatement(
    schoolId: string,
    studentId: string,
    q: { from?: string; to?: string },
  ): Promise<{ buffer: Buffer; nis: string }> {
    const s = await this.statements.studentStatement(schoolId, studentId, q);
    const edge = edgeRows(s, s.period.from ?? '');
    const buffer = await buildWorkbookBuffer([
      {
        name: 'Rekening Koran',
        columns: [
          { header: 'Tanggal', key: 'date', width: 13 },
          { header: 'Jenis', key: 'kind', width: 22 },
          { header: 'Referensi', key: 'reference', width: 22 },
          { header: 'Keterangan', key: 'description', width: 40 },
          ...MONEY_COLUMNS,
        ],
        rows: [edge.opening, ...s.lines.map(lineRow), edge.closing],
      },
      {
        name: 'Info',
        columns: [
          { header: 'Keterangan', key: 'k', width: 22 },
          { header: 'Nilai', key: 'v', width: 40 },
        ],
        rows: [
          { k: 'Sekolah', v: s.school.name },
          { k: 'NIS', v: s.student.nis },
          { k: 'Nama siswa', v: s.student.name },
          { k: 'Kelas', v: s.student.classroomName ?? '-' },
          { k: 'Periode', v: `${s.period.from ?? 'Awal'} s.d. ${s.period.to}` },
          { k: 'Saldo akhir (Rp)', v: num(s.closingBalance) },
        ],
      },
    ]);
    return { buffer, nis: s.student.nis };
  }

  async globalLedger(
    schoolId: string,
    q: { from?: string; to?: string; classroomId?: string },
  ): Promise<Buffer> {
    const g = await this.statements.globalLedger(schoolId, q);
    const edge = edgeRows(g, g.period.from);
    return buildWorkbookBuffer([
      {
        name: 'Buku Besar Piutang',
        columns: [
          { header: 'Tanggal', key: 'date', width: 13 },
          { header: 'NIS', key: 'nis', width: 14 },
          { header: 'Nama Siswa', key: 'name', width: 26 },
          { header: 'Jenis', key: 'kind', width: 22 },
          { header: 'Referensi', key: 'reference', width: 22 },
          { header: 'Keterangan', key: 'description', width: 36 },
          ...MONEY_COLUMNS,
        ],
        rows: [
          edge.opening,
          ...g.lines.map((l) => ({ ...lineRow(l), nis: l.studentNis, name: l.studentName })),
          edge.closing,
        ],
      },
      {
        name: 'Rekap per Kelas',
        columns: [
          { header: 'Kelas', key: 'name', width: 22 },
          { header: 'Jumlah Siswa', key: 'students', width: 14 },
          { header: 'Saldo Awal (Rp)', key: 'opening', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Tagihan (Rp)', key: 'debit', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Dibayar (Rp)', key: 'credit', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Saldo Akhir (Rp)', key: 'closing', width: 18, numFmt: NUM_FMT_IDR },
        ],
        rows: g.byClass.map((c) => ({
          name: c.classroomName,
          students: c.studentCount,
          opening: num(c.openingBalance),
          debit: num(c.totalDebit),
          credit: num(c.totalCredit),
          closing: num(c.closingBalance),
        })),
      },
    ]);
  }
}
