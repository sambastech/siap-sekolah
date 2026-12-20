import { formatDateId } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';
import { currentLetterhead, docHeaderHtml, signaturesHtml } from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import { SAVINGS_KIND_LABELS, type SavingsStatement } from './statement';

const money = (v: string) => escapeHtml(formatRupiah(v));
const dash = (v: string) => (Number(v) === 0 ? '-' : money(v));

export function printSavingsStatement(
  s: SavingsStatement,
  school: { name: string; logoUrl?: string | null },
): void {
  const lh = currentLetterhead(school);
  const printedAt = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  const row = (label: string, value: string) =>
    `<div class="stmt-row"><span class="stmt-label">${escapeHtml(label)}</span><span>:</span><span class="stmt-val">${escapeHtml(value)}</span></div>`;
  const lines = s.lines
    .map(
      (l) => `<tr>
        <td style="white-space:nowrap;">${escapeHtml(formatDateId(l.date))}</td>
        <td style="white-space:nowrap;">${escapeHtml(l.reference)}</td>
        <td>${escapeHtml(SAVINGS_KIND_LABELS[l.kind])}${l.description ? `<br/><small style="color:#64748b;">${escapeHtml(l.description)}</small>` : ''}</td>
        <td class="num">${dash(l.moneyIn)}</td>
        <td class="num">${dash(l.moneyOut)}</td>
        <td class="num"><strong>${money(l.balance)}</strong></td>
      </tr>`,
    )
    .join('');
  const body = `
    ${docHeaderHtml(lh, 'BUKU TABUNGAN SISWA', `Tgl cetak: ${printedAt}`)}
    <div class="stmt-meta">
      ${row('Nama Siswa', s.student.name)}
      ${row('Kelas Aktif', s.student.classroomName ?? '-')}
      ${row('NIS', s.student.nis)}
      ${row('Periode', `${s.period.from ? formatDateId(s.period.from) : 'Awal'} s.d. ${formatDateId(s.period.to)}`)}
    </div>
    <table>
      <thead><tr>
        <th>Tanggal</th><th>No. Transaksi</th><th>Keterangan</th>
        <th class="num">Setoran</th><th class="num">Penarikan</th><th class="num">Saldo</th>
      </tr></thead>
      <tbody>
        <tr><td colspan="5"><em>Saldo awal</em></td><td class="num"><strong>${money(s.openingBalance)}</strong></td></tr>
        ${lines || '<tr><td colspan="6" style="text-align:center;color:#64748b;">Tidak ada mutasi pada periode ini.</td></tr>'}
      </tbody>
      <tfoot><tr>
        <td colspan="3">TOTAL MUTASI / SALDO AKHIR</td>
        <td class="num">${money(s.totalIn)}</td>
        <td class="num">${money(s.totalOut)}</td>
        <td class="num">${money(s.closingBalance)}</td>
      </tr></tfoot>
    </table>
    <div class="stmt-footer">
      <span>Dicetak dari SIAP Sekolah. Pembatalan transaksi tampil sebagai baris pembalik.</span>
      <span>Jumlah baris: ${s.lines.length}</span>
    </div>
    ${signaturesHtml(lh, [{ caption: ['Petugas tabungan,'], dated: true }])}`;
  openPrintDocument(`Buku Tabungan - ${s.student.name}`, body, 'bank-statement');
}
