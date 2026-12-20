import { formatDateId } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';
import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import {
  STATEMENT_KIND_LABELS,
  type GlobalLedger,
  type StatementTotals,
  type StudentStatement,
} from '../statements';

type SchoolInfo = { name: string; logoUrl?: string | null };

const money = (v: string) => escapeHtml(formatRupiah(v));
const dash = (v: string) => (Number(v) === 0 ? '-' : money(v));

function periodText(from: string | null, to: string): string {
  return `${from ? formatDateId(from) : 'Awal'} s.d. ${formatDateId(to)}`;
}

function header(school: SchoolInfo, subtitle: string, title: string): string {
  const printedAt = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  return docHeaderHtml(currentLetterhead(school), title, `${subtitle} · Tgl cetak: ${printedAt}`);
}

function metaRow(label: string, value: string): string {
  return `<div class="stmt-row"><span class="stmt-label">${escapeHtml(label)}</span><span>:</span><span class="stmt-val">${escapeHtml(value)}</span></div>`;
}

function summary(t: StatementTotals): string {
  const closingColor = Number(t.closingBalance) > 0 ? '#b91c1c' : '#0f172a';
  return `
    <div class="stmt-summary" style="grid-template-columns:repeat(4,1fr);">
      <div class="stmt-summary-cell"><small>Saldo awal</small><strong>${money(t.openingBalance)}</strong></div>
      <div class="stmt-summary-cell"><small>Total tagihan (debit)</small><strong>${money(t.totalDebit)}</strong></div>
      <div class="stmt-summary-cell"><small>Total bayar (kredit)</small><strong style="color:#15803d;">${money(t.totalCredit)}</strong></div>
      <div class="stmt-summary-cell"><small>Saldo akhir</small><strong style="color:${closingColor};">${money(t.closingBalance)}</strong></div>
    </div>`;
}

function signatures(school: SchoolInfo): string {
  const lh = currentLetterhead(school);
  return signaturesHtml(lh, [principalSignature(lh), { caption: ['Bendahara,'], dated: true }]);
}

const FOOTER = (count: number) => `
  <div class="stmt-footer">
    <span>Dicetak dari SIAP Sekolah. Saldo positif = sisa tagihan yang belum dibayar.</span>
    <span>Jumlah baris: ${count}</span>
  </div>`;

export function printStudentStatement(s: StudentStatement, school: SchoolInfo): void {
  const rows = s.lines
    .map(
      (l) => `<tr>
        <td style="white-space:nowrap;">${escapeHtml(formatDateId(l.date))}</td>
        <td style="white-space:nowrap;">${escapeHtml(l.reference)}</td>
        <td>${escapeHtml(STATEMENT_KIND_LABELS[l.kind])}${l.description ? `<br/><small style="color:#64748b;">${escapeHtml(l.description)}</small>` : ''}</td>
        <td class="num">${dash(l.debit)}</td>
        <td class="num">${dash(l.credit)}</td>
        <td class="num"><strong>${money(l.balance)}</strong></td>
      </tr>`,
    )
    .join('');
  const body = `
    ${header(school, 'LAPORAN MUTASI KEUANGAN SISWA', 'REKENING KORAN')}
    <div class="stmt-meta">
      ${metaRow('Nama Siswa', s.student.name)}
      ${metaRow('Kelas Aktif', s.student.classroomName ?? '-')}
      ${metaRow('NIS', s.student.nis)}
      ${metaRow('Periode', periodText(s.period.from, s.period.to))}
    </div>
    <table>
      <thead><tr>
        <th>Tanggal</th><th>No. Ref</th><th>Keterangan</th>
        <th class="num">Debit (Tagihan)</th><th class="num">Kredit (Bayar)</th><th class="num">Saldo</th>
      </tr></thead>
      <tbody>
        <tr><td colspan="5"><em>Saldo awal</em></td><td class="num"><strong>${money(s.openingBalance)}</strong></td></tr>
        ${rows || '<tr><td colspan="6" style="text-align:center;color:#64748b;">Tidak ada mutasi pada periode ini.</td></tr>'}
      </tbody>
      <tfoot><tr>
        <td colspan="3">TOTAL MUTASI / SALDO AKHIR</td>
        <td class="num">${money(s.totalDebit)}</td>
        <td class="num">${money(s.totalCredit)}</td>
        <td class="num">${money(s.closingBalance)}</td>
      </tr></tfoot>
    </table>
    ${summary(s)}
    ${FOOTER(s.lines.length)}
    ${signaturesHtml(currentLetterhead(school), [{ caption: ['Bendahara,'], dated: true }])}`;
  openPrintDocument(`Rekening Koran - ${s.student.name}`, body, 'bank-statement');
}

export function printLedgerRecap(
  g: GlobalLedger,
  school: SchoolInfo,
  classroomLabel: string,
): void {
  const rows = g.byClass
    .map(
      (c) => `<tr>
        <td>${escapeHtml(c.classroomName)}</td>
        <td class="num">${c.studentCount}</td>
        <td class="num">${money(c.openingBalance)}</td>
        <td class="num">${dash(c.totalDebit)}</td>
        <td class="num">${dash(c.totalCredit)}</td>
        <td class="num"><strong>${money(c.closingBalance)}</strong></td>
      </tr>`,
    )
    .join('');
  const body = `
    ${header(school, 'REKAP PIUTANG SISWA PER KELAS', 'REKENING KORAN GLOBAL')}
    <div class="stmt-meta">
      ${metaRow('Periode', periodText(g.period.from, g.period.to))}
      ${metaRow('Kelas', classroomLabel)}
      ${metaRow('Jumlah mutasi', String(g.meta.total))}
      ${metaRow('Mata Uang', 'IDR (Rupiah)')}
    </div>
    ${summary(g)}
    <table>
      <thead><tr>
        <th>Kelas</th><th class="num">Siswa</th><th class="num">Saldo Awal</th>
        <th class="num">Tagihan</th><th class="num">Dibayar</th><th class="num">Saldo Akhir</th>
      </tr></thead>
      <tbody>${rows || '<tr><td colspan="6" style="text-align:center;color:#64748b;">Tidak ada data.</td></tr>'}</tbody>
      <tfoot><tr>
        <td colspan="2">TOTAL</td>
        <td class="num">${money(g.openingBalance)}</td>
        <td class="num">${money(g.totalDebit)}</td>
        <td class="num">${money(g.totalCredit)}</td>
        <td class="num">${money(g.closingBalance)}</td>
      </tr></tfoot>
    </table>
    ${FOOTER(g.byClass.length)}
    ${signatures(school)}`;
  openPrintDocument('Rekening Koran Global', body, 'bank-statement');
}
