import { formatDateId } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';
import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

export type LibrarySummary = {
  school: { name: string };
  period: { from: string; to: string };
  summary: {
    borrowed: number;
    returned: number;
    lost: number;
    overdueNow: number;
    fineCount: number;
    totalFine: string;
  };
  topBooks: { code: string; title: string; loans: number }[];
  fines: {
    number: string;
    date: string | null;
    borrower: string;
    borrowerId: string;
    bookTitle: string;
    lateDays: number;
    lost: boolean;
    fine: string;
  }[];
};

export function printLibrarySummary(s: LibrarySummary, logoUrl?: string | null): void {
  const lh = currentLetterhead({ name: s.school.name, logoUrl });
  const meta = (k: string, v: string | number) =>
    `<div class="stmt-row"><span class="stmt-label">${escapeHtml(k)}</span><span>:</span><span class="stmt-val">${escapeHtml(String(v))}</span></div>`;
  const fines = s.fines
    .map(
      (
        f,
        i,
      ) => `<tr><td class="num">${i + 1}</td><td>${escapeHtml(formatDateId(f.date?.slice(0, 10)))}</td>
        <td>${escapeHtml(f.borrower)}<br/><small style="color:#64748b;">${escapeHtml(f.borrowerId)}</small></td>
        <td>${escapeHtml(f.bookTitle)}</td><td>${f.lost ? 'Hilang' : `${f.lateDays} hari`}</td>
        <td class="num">${escapeHtml(formatRupiah(f.fine))}</td></tr>`,
    )
    .join('');
  const top = s.topBooks
    .map(
      (b, i) =>
        `<tr><td class="num">${i + 1}</td><td>${escapeHtml(b.code)}</td><td>${escapeHtml(b.title)}</td><td class="num">${b.loans}</td></tr>`,
    )
    .join('');
  const body = `
    ${docHeaderHtml(lh, 'REKAP PERPUSTAKAAN', `Periode ${formatDateId(s.period.from)} s.d. ${formatDateId(s.period.to)}`)}
    <div class="stmt-meta">
      ${meta('Peminjaman baru', s.summary.borrowed)}
      ${meta('Dikembalikan', s.summary.returned)}
      ${meta('Hilang', s.summary.lost)}
      ${meta('Terlambat (kini)', s.summary.overdueNow)}
    </div>
    <h3 style="margin:8px 0;font-size:12px;">REKAP DENDA</h3>
    <table>
      <thead><tr><th class="num">No</th><th>Kembali</th><th>Peminjam</th><th>Buku</th><th>Ket.</th><th class="num">Denda</th></tr></thead>
      <tbody>${fines || '<tr><td colspan="6" style="text-align:center;">Tidak ada denda.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="5">TOTAL DENDA (${s.summary.fineCount})</td><td class="num">${escapeHtml(formatRupiah(s.summary.totalFine))}</td></tr></tfoot>
    </table>
    <h3 style="margin:8px 0;font-size:12px;">BUKU TERPOPULER</h3>
    <table>
      <thead><tr><th class="num">No</th><th>Kode</th><th>Judul</th><th class="num">Dipinjam</th></tr></thead>
      <tbody>${top || '<tr><td colspan="4" style="text-align:center;">Belum ada peminjaman.</td></tr>'}</tbody>
    </table>
    ${signaturesHtml(lh, [principalSignature(lh), { caption: ['Pustakawan,'], dated: true }])}`;
  openPrintDocument('Rekap Perpustakaan', body, 'statement');
}
