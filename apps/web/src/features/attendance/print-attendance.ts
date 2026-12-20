import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import { STATUS_LABEL, STATUS_LETTER, STATUS_ORDER, type MonthlyReport } from './api';

export function printMonthlyAttendance(
  r: MonthlyReport,
  monthLabel: string,
  school: { name: string; logoUrl?: string | null },
): void {
  const lh = currentLetterhead(school);
  const dayHead = r.days
    .map(
      (d) =>
        `<th class="center" style="padding:3px 2px;${d.isSchoolDay ? '' : 'background:#e2e8f0;'}">${Number(d.date.slice(8, 10))}</th>`,
    )
    .join('');
  const rows = r.students
    .map((s, i) => {
      const cells = r.days
        .map((d) => {
          const st = s.cells[d.date];
          const off = !d.isSchoolDay ? 'background:#f1f5f9;' : '';
          return `<td class="center" style="padding:3px 2px;${off}">${st ? STATUS_LETTER[st] : ''}</td>`;
        })
        .join('');
      const counts = STATUS_ORDER.map((st) => `<td class="center">${s.counts[st]}</td>`).join('');
      return `<tr><td class="num">${i + 1}</td><td>${escapeHtml(s.nis)}</td>
        <td style="white-space:nowrap;">${escapeHtml(s.name)}</td>${cells}${counts}
        <td class="num">${s.percentPresent === null ? '-' : `${s.percentPresent}%`}</td></tr>`;
    })
    .join('');
  const legend = STATUS_ORDER.map((st) => `${STATUS_LETTER[st]} = ${STATUS_LABEL[st]}`).join(' · ');
  const holidays = r.days
    .filter((d) => d.holiday)
    .map((d) => `${Number(d.date.slice(8, 10))}: ${escapeHtml(d.holiday ?? '')}`)
    .join('; ');
  const body = `
    ${docHeaderHtml(lh, 'DAFTAR HADIR SISWA', `Kelas ${r.classroom.name} · ${monthLabel} · ${r.filledDays} hari terisi`)}
    <table>
      <thead><tr><th class="num">No</th><th>NIS</th><th>Nama</th>${dayHead}
        ${STATUS_ORDER.map((st) => `<th class="center">${STATUS_LETTER[st]}</th>`).join('')}<th class="num">%</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="${r.days.length + 9}" style="text-align:center;">Belum ada siswa.</td></tr>`}</tbody>
    </table>
    <p style="font-size:10px;color:#475569;margin:0 0 12px;">${legend}. Kolom abu-abu = bukan hari sekolah.${holidays ? ` Libur: ${holidays}.` : ''}</p>
    ${signaturesHtml(lh, [principalSignature(lh), { caption: ['Wali Kelas,'], dated: true }])}`;
  openPrintDocument(`Daftar Hadir ${r.classroom.name} ${monthLabel}`, body, 'report');
}
