import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import { EXTRA_PREDICATE_LABEL, type ReportCard } from './types';

const fmt = (v: number | null) => (v === null ? '-' : String(Math.round(v)));

function reportCardHtml(r: ReportCard): string {
  const lh = currentLetterhead({
    name: r.school.name,
    logoUrl: r.school.logoUrl,
    npsn: r.school.npsn,
  });
  const rows = r.subjects
    .map(
      (s, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td>${escapeHtml(s.name)}</td>
        <td class="num">${s.kkm}</td>
        <td class="num">${fmt(s.knowledge)}</td>
        <td class="num">${fmt(s.skill)}</td>
        <td class="num">${fmt(s.average)}</td>
        <td class="num">${escapeHtml(s.predicate ?? '-')}</td>
        <td style="font-size:11px;">${escapeHtml(s.description ?? '')}</td>
      </tr>`,
    )
    .join('');
  const extras = r.extracurriculars.length
    ? `<table>
        <thead><tr><th class="num" style="width:28px;">No</th><th>Ekstrakurikuler</th><th>Predikat</th><th>Keterangan</th></tr></thead>
        <tbody>${r.extracurriculars
          .map(
            (e, i) =>
              `<tr><td class="num">${i + 1}</td><td>${escapeHtml(e.name)}${e.mandatory ? ' (wajib)' : ''}</td><td>${e.predicate ? EXTRA_PREDICATE_LABEL[e.predicate] : '-'}</td><td style="font-size:11px;">${escapeHtml(e.description ?? '')}</td></tr>`,
          )
          .join('')}</tbody>
      </table>`
    : '';
  const att = r.attendance
    ? `<table style="max-width:360px;">
        <thead><tr><th colspan="2">Ketidakhadiran</th></tr></thead>
        <tbody>
          <tr><td>Sakit</td><td class="num">${r.attendance.SICK} hari</td></tr>
          <tr><td>Izin</td><td class="num">${r.attendance.PERMIT} hari</td></tr>
          <tr><td>Tanpa keterangan</td><td class="num">${r.attendance.ABSENT} hari</td></tr>
        </tbody>
      </table>`
    : '';
  const body = `
    ${docHeaderHtml(
      lh,
      'LAPORAN HASIL BELAJAR',
      `Tahun Pelajaran ${r.term.academicYear} · ${r.term.name}`,
      r.status === 'PUBLISHED' ? '' : '<span class="badge badge-void">DRAF</span>',
    )}
    <div class="meta-grid">
      <div class="meta-row"><span class="meta-label">Nama</span><span class="meta-val">${escapeHtml(r.student.name)}</span></div>
      <div class="meta-row"><span class="meta-label">Kelas</span><span class="meta-val">${escapeHtml(r.classroom.name)}</span></div>
      <div class="meta-row"><span class="meta-label">NIS / NISN</span><span class="meta-val">${escapeHtml(r.student.nis)}${r.student.nisn ? ` / ${escapeHtml(r.student.nisn)}` : ''}</span></div>
      <div class="meta-row"><span class="meta-label">Rata-rata</span><span class="meta-val">${fmt(r.average)}</span></div>
    </div>
    <table>
      <thead>
        <tr><th class="num" style="width:28px;">No</th><th>Mata pelajaran</th><th class="num">KKM</th><th class="num">Peng.</th><th class="num">Ket.</th><th class="num">Akhir</th><th class="num">Pred.</th><th>Deskripsi</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    ${extras}
    <p style="margin:12px 0 0;font-size:12px;"><strong>Kokurikuler:</strong><br/>${escapeHtml(r.cocurricular ?? '-')}</p>
    ${att}
    <p style="margin:12px 0;font-size:12px;"><strong>Catatan wali kelas:</strong><br/>${escapeHtml(r.homeroomNote ?? '-')}</p>
    ${signaturesHtml(lh, [
      { caption: ['Orang tua/wali,'] },
      { caption: ['Wali kelas,'], name: r.homeroomTeacher?.name, dated: true },
    ])}
    ${signaturesHtml(lh, [principalSignature(lh)])}
  `;
  return body;
}

export function printReportCard(r: ReportCard): void {
  openPrintDocument(`Rapor ${r.student.name} ${r.term.name}`, reportCardHtml(r));
}

export function printReportCards(list: ReportCard[], title: string): void {
  openPrintDocument(title, list.map(reportCardHtml).join('<div class="page-break"></div>'));
}
