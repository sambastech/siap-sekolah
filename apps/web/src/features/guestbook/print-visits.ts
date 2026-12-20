import { formatDateId } from '@/features/core/types';
import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import type { PrintableVisits } from './api';

export function printVisits(
  data: PrintableVisits,
  period: { from?: string; to?: string },
  school: { name: string; logoUrl?: string | null },
): void {
  const lh = currentLetterhead(school);
  const fmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: data.timezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const time = (iso: string | null) => (iso ? fmt.format(new Date(iso)) : '-');
  const rows = data.rows
    .map(
      (
        v,
        i,
      ) => `<tr><td class="num">${i + 1}</td><td style="white-space:nowrap;">${escapeHtml(time(v.arrivedAt))}</td>
        <td>${escapeHtml(v.name)}${v.institution ? `<br/><small style="color:#64748b;">${escapeHtml(v.institution)}</small>` : ''}</td>
        <td>${escapeHtml(v.phone ?? '-')}</td><td class="num">${v.visitorCount}</td>
        <td>${escapeHtml(v.purpose)}</td><td>${escapeHtml(v.teacher?.name ?? v.meetWith ?? '-')}</td>
        <td style="white-space:nowrap;">${escapeHtml(time(v.leftAt))}</td><td style="width:70px;"></td></tr>`,
    )
    .join('');
  const periodText =
    period.from || period.to
      ? `Periode ${period.from ? formatDateId(period.from) : 'awal'} s.d. ${period.to ? formatDateId(period.to) : 'sekarang'}`
      : 'Semua periode';
  const body = `
    ${docHeaderHtml(lh, 'BUKU TAMU', `${periodText} · ${data.total} kunjungan`)}
    <table>
      <thead><tr><th class="num">No</th><th>Datang</th><th>Nama / Instansi</th><th>Telepon</th>
        <th class="num">Jml</th><th>Keperluan</th><th>Bertemu</th><th>Pulang</th><th>Paraf</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="9" style="text-align:center;">Tidak ada kunjungan.</td></tr>'}</tbody>
    </table>
    ${data.truncated ? `<p style="font-size:10px;color:#b91c1c;">Hanya ${data.rows.length} kunjungan pertama yang dicetak; persempit periode untuk mencetak sisanya.</p>` : ''}
    ${signaturesHtml(lh, [principalSignature(lh), { caption: ['Petugas piket / resepsionis,'], dated: true }])}`;
  openPrintDocument('Buku Tamu', body, 'report');
}
