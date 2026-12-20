import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import type { ElectionDetail, ElectionResults } from './types';

const longDate = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' });

export function printElectionMinutes(
  e: ElectionDetail,
  r: ElectionResults,
  school: { name: string; logoUrl?: string | null },
): void {
  const lh = currentLetterhead(school);
  const total = r.candidates.reduce((s, c) => s + c.votes, 0);
  const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 1000) / 10}%` : '0%');
  const top = Math.max(0, ...r.candidates.map((c) => c.votes));
  const winners = r.candidates.filter((c) => c.votes === top && top > 0);
  const rows = r.candidates
    .map(
      (c) => `<tr><td class="num">${c.number}</td><td>${escapeHtml(c.name)}</td>
        <td class="num">${c.votes}</td><td class="num">${pct(c.votes, total)}</td></tr>`,
    )
    .join('');
  const result =
    winners.length === 1
      ? `Perolehan suara terbanyak diraih oleh calon nomor urut <strong>${winners[0].number} (${escapeHtml(winners[0].name)})</strong> dengan ${top} suara.`
      : winners.length > 1
        ? `Terdapat perolehan suara terbanyak yang sama (${top} suara) antara calon nomor urut ${winners.map((w) => w.number).join(', ')}; penetapan diserahkan kepada panitia.`
        : 'Belum ada suara yang masuk.';
  const body = `
    ${docHeaderHtml(lh, 'BERITA ACARA PEMUNGUTAN & PENGHITUNGAN SUARA', e.title)}
    <p>Pemilihan <strong>${escapeHtml(e.title)}</strong> di ${escapeHtml(lh.schoolName)} telah dilaksanakan secara daring
      mulai ${escapeHtml(longDate(e.startsAt))} sampai dengan ${escapeHtml(longDate(e.endsAt))}, dengan rincian sebagai berikut:</p>
    <table style="max-width:460px;">
      <tbody>
        <tr><td>Pemilih terdaftar</td><td class="num">${r.eligible}</td></tr>
        <tr><td>Menggunakan hak pilih</td><td class="num">${r.voted} (${pct(r.voted, r.eligible)})</td></tr>
        <tr><td>Tidak menggunakan hak pilih</td><td class="num">${Math.max(0, r.eligible - r.voted)}</td></tr>
      </tbody>
    </table>
    <table>
      <thead><tr><th class="num">No. urut</th><th>Nama calon</th><th class="num">Suara</th><th class="num">Persentase</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="4" style="text-align:center;">Belum ada calon.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="2">JUMLAH SUARA SAH</td><td class="num">${total}</td><td class="num">100%</td></tr></tfoot>
    </table>
    <p>${result}</p>
    <p>Pemungutan suara bersifat rahasia; sistem tidak menyimpan pilihan per pemilih. Berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>
    ${signaturesHtml(lh, [{ caption: ['Saksi,'] }, { caption: ['Ketua Panitia,'], dated: true }])}
    ${signaturesHtml(lh, [principalSignature(lh)])}`;
  openPrintDocument(`Berita Acara ${e.title}`, body, 'receipt');
}
