import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
  type SchoolFallback,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import type { ExamDetail, ExamResults } from './types';

const fullDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'full' } as Intl.DateTimeFormatOptions);
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const schedule = (e: ExamDetail) =>
  `${fullDate(e.startsAt)}, ${time(e.startsAt)}–${time(e.endsAt)}`;

const CARD_CSS = `<style>
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .card { border: 1.5px solid #111; border-radius: 6px; padding: 10px 12px; break-inside: avoid; font-size: 12px; }
  .card-head { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #111; padding-bottom: 6px; margin-bottom: 6px; }
  .card-head img { width: 34px; height: 34px; object-fit: contain; }
  .card-school { font-weight: 700; font-size: 12.5px; }
  .card-title { font-size: 11px; letter-spacing: .5px; }
  .card table { width: 100%; border-collapse: collapse; margin: 0; }
  .card td { border: 0; padding: 1.5px 0; vertical-align: top; }
  .card td:first-child { width: 70px; color: #444; }
  .card-foot { margin-top: 6px; font-size: 10.5px; color: #444; }
</style>`;

export function printParticipantCards(
  exam: ExamDetail,
  results: ExamResults,
  school: SchoolFallback,
): void {
  const lh = currentLetterhead(school);
  const logo = lh.leftLogoUrl ? `<img src="${escapeHtml(lh.leftLogoUrl)}" alt="" />` : '';
  const cards = results.rows
    .map(
      (r, i) => `<div class="card">
        <div class="card-head">${logo}<div>
          <div class="card-school">${escapeHtml(lh.schoolName)}</div>
          <div class="card-title">KARTU PESERTA UJIAN</div></div></div>
        <table><tbody>
          <tr><td>No. peserta</td><td>: ${String(i + 1).padStart(3, '0')}</td></tr>
          <tr><td>Nama</td><td>: <strong>${escapeHtml(r.student.name)}</strong></td></tr>
          <tr><td>NIS</td><td>: ${escapeHtml(r.student.nis)}</td></tr>
          <tr><td>Kelas</td><td>: ${escapeHtml(r.classroom ?? '-')}</td></tr>
          <tr><td>Ujian</td><td>: ${escapeHtml(exam.title)} (${escapeHtml(exam.subject)})</td></tr>
          <tr><td>Jadwal</td><td>: ${escapeHtml(schedule(exam))}</td></tr>
        </tbody></table>
        <div class="card-foot">Masuk lewat portal siswa memakai NIS & kata sandi masing-masing. Durasi ${exam.durationMinutes} menit.</div>
      </div>`,
    )
    .join('');
  const body = `${CARD_CSS}<div class="cards">${cards || '<p>Belum ada peserta.</p>'}</div>`;
  openPrintDocument(`Kartu Peserta ${exam.title}`, body, 'statement');
}

export function printExamMinutes(
  exam: ExamDetail,
  results: ExamResults,
  school: SchoolFallback,
): void {
  const lh = currentLetterhead(school);
  const { summary } = results;
  const absent = results.rows.filter((r) => r.status === 'NOT_STARTED');
  const present = summary.participants - absent.length;
  const absentRows = absent
    .map(
      (r, i) =>
        `<tr><td class="num">${i + 1}</td><td>${escapeHtml(r.student.name)}</td><td>${escapeHtml(r.student.nis)}</td><td>${escapeHtml(r.classroom ?? '-')}</td></tr>`,
    )
    .join('');
  const body = `
    ${docHeaderHtml(lh, 'BERITA ACARA PELAKSANAAN UJIAN', exam.title)}
    <p>Pada hari ini, ${escapeHtml(fullDate(exam.startsAt))}, telah dilaksanakan ujian berbasis komputer dengan rincian:</p>
    <table style="max-width:520px;"><tbody>
      <tr><td>Mata pelajaran</td><td>${escapeHtml(exam.subject)}</td></tr>
      <tr><td>Waktu</td><td>${escapeHtml(time(exam.startsAt))} – ${escapeHtml(time(exam.endsAt))} (durasi ${exam.durationMinutes} menit)</td></tr>
      <tr><td>Kelas</td><td>${escapeHtml(exam.classrooms.map((c) => c.name).join(', '))}</td></tr>
      <tr><td>Jumlah soal</td><td>${exam.questions.length}</td></tr>
      <tr><td>Peserta terdaftar</td><td class="num">${summary.participants}</td></tr>
      <tr><td>Hadir / mengerjakan</td><td class="num">${present}</td></tr>
      <tr><td>Tidak hadir</td><td class="num">${absent.length}</td></tr>
    </tbody></table>
    <p><strong>Peserta tidak hadir:</strong></p>
    <table><thead><tr><th class="num">No</th><th>Nama</th><th>NIS</th><th>Kelas</th></tr></thead>
      <tbody>${absentRows || '<tr><td colspan="4" style="text-align:center;">Nihil</td></tr>'}</tbody></table>
    <p><strong>Catatan selama pelaksanaan:</strong></p>
    <div style="border:1px solid #999; min-height:70px; margin-bottom:12px;"></div>
    <p>Berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>
    ${signaturesHtml(lh, [{ caption: ['Proktor,'] }, { caption: ['Pengawas,'], dated: true }])}
    ${signaturesHtml(lh, [principalSignature(lh)])}`;
  openPrintDocument(`Berita Acara ${exam.title}`, body, 'statement');
}
