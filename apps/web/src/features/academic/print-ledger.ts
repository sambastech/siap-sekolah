import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import type { GradeLedger } from './ledger';

const fmt = (v: number | null) => (v === null ? '-' : String(Math.round(v * 100) / 100));

export function printGradeLedger(l: GradeLedger, logoUrl?: string | null): void {
  const lh = currentLetterhead({ name: l.school.name, logoUrl });
  const head = l.subjects
    .map((s) => `<th class="center" title="${escapeHtml(s.name)}">${escapeHtml(s.code)}</th>`)
    .join('');
  const rows = l.rows
    .map(
      (r, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td>${escapeHtml(r.student.nis)}</td>
        <td>${escapeHtml(r.student.name)}</td>
        ${r.scores
          .map((v, j) => {
            const low = v !== null && v < l.subjects[j].kkm;
            return `<td class="center"${low ? ' style="color:#b91c1c;font-weight:700;"' : ''}>${fmt(v)}</td>`;
          })
          .join('')}
        <td class="num">${fmt(r.total)}</td>
        <td class="num"><strong>${fmt(r.average)}</strong></td>
        <td class="center">${r.rank ?? '-'}</td>
      </tr>`,
    )
    .join('');
  const legend = l.subjects
    .map((s) => `${escapeHtml(s.code)} = ${escapeHtml(s.name)} (KKM ${s.kkm})`)
    .join(' · ');
  const body = `
    ${docHeaderHtml(lh, 'LEGER NILAI', `Kelas ${l.classroom.name} · ${l.term.name} · TA ${l.term.academicYear}`)}
    <table>
      <thead><tr>
        <th class="num">No</th><th>NIS</th><th>Nama Siswa</th>${head}
        <th class="num">Jumlah</th><th class="num">Rata-rata</th><th class="center">Rank</th>
      </tr></thead>
      <tbody>${rows || `<tr><td colspan="${l.subjects.length + 6}" style="text-align:center;">Belum ada siswa.</td></tr>`}</tbody>
      <tfoot><tr>
        <td colspan="3">RATA-RATA KELAS</td>
        ${l.subjectAverages.map((v) => `<td class="center">${fmt(v)}</td>`).join('')}
        <td colspan="3"></td>
      </tr></tfoot>
    </table>
    <p style="font-size:10px;color:#475569;margin:0 0 16px;">${legend}. Angka merah = di bawah KKM.</p>
    ${signaturesHtml(lh, [
      principalSignature(lh),
      { caption: ['Wali Kelas,'], name: l.homeroomTeacher?.name, dated: true },
    ])}`;
  openPrintDocument(`Leger Nilai ${l.classroom.name} ${l.term.name}`, body, 'report');
}
