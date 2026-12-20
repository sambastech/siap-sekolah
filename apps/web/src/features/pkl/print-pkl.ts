import { formatDateId } from '@/features/core/types';
import {
  currentLetterhead,
  docHeaderHtml,
  kopHtml,
  principalSignature,
  signaturesHtml,
  type SchoolFallback,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';
import { PLACEMENT_STATUS_LABEL, type PklPlacement } from './types';

export function printPklIntroLetter(p: PklPlacement, school?: SchoolFallback): void {
  const lh = currentLetterhead(school);
  const body = `
    ${kopHtml(lh)}
    <div style="display:flex;justify-content:space-between;gap:24px;margin-top:12pt">
      <table>
        <tr><td style="width:24mm">Hal</td><td style="width:4mm">:</td><td>Permohonan Penempatan Praktik Kerja Lapangan (PKL)</td></tr>
        <tr><td>Periode</td><td>:</td><td>${escapeHtml(p.period.name)} (${escapeHtml(formatDateId(p.startDate))} s.d. ${escapeHtml(formatDateId(p.endDate))})</td></tr>
      </table>
      <div style="white-space:nowrap">${escapeHtml(formatDateId(new Date().toISOString()))}</div>
    </div>
    <div style="margin:20pt 0 12pt">
      Yth. Pimpinan / HRD ${escapeHtml(p.partner.name)}<br/>
      ${p.partner.address ? `${escapeHtml(p.partner.address)}<br/>` : ''}
      ${p.partner.city ? escapeHtml(p.partner.city) : ''}
    </div>
    <p style="margin:0 0 12pt;text-align:justify">
      Dengan hormat, dalam rangka pelaksanaan program Praktik Kerja Lapangan (PKL) siswa kami, bersama ini kami mohon kesediaan Bapak/Ibu untuk menerima siswa berikut sebagai peserta PKL di instansi/perusahaan yang Bapak/Ibu pimpin:
    </p>
    <table style="width:100%;margin:8pt 0 12pt;border-collapse:collapse">
      <tr>
        <td style="border:1px solid #000;padding:4pt 6pt;font-weight:700">Nama Siswa</td>
        <td style="border:1px solid #000;padding:4pt 6pt;font-weight:700">NIS</td>
        <td style="border:1px solid #000;padding:4pt 6pt;font-weight:700">Kelas</td>
        <td style="border:1px solid #000;padding:4pt 6pt;font-weight:700">Pembimbing Sekolah</td>
      </tr>
      <tr>
        <td style="border:1px solid #000;padding:4pt 6pt">${escapeHtml(p.student.name)}</td>
        <td style="border:1px solid #000;padding:4pt 6pt">${escapeHtml(p.student.nis)}</td>
        <td style="border:1px solid #000;padding:4pt 6pt">${escapeHtml(p.student.classroomName ?? '-')}</td>
        <td style="border:1px solid #000;padding:4pt 6pt">${escapeHtml(p.teacher?.name ?? '-')}</td>
      </tr>
    </table>
    <p style="margin:0 0 12pt;text-align:justify">
      Demikian surat pengantar ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.
    </p>
    <div style="display:flex;justify-content:flex-end;margin-top:24pt">
      <div style="min-width:70mm">
        <div>${escapeHtml(lh.principalTitle)},</div>
        <div style="height:24mm"></div>
        <div>${lh.principalName ? escapeHtml(lh.principalName) : '&nbsp;'}</div>
        ${lh.principalNip ? `<div>NIP ${escapeHtml(lh.principalNip)}</div>` : ''}
      </div>
    </div>`;
  openPrintDocument(`Surat Pengantar PKL - ${p.student.name}`, body, 'letter');
}

export function printPklRecap(items: PklPlacement[], school?: SchoolFallback): void {
  const lh = currentLetterhead(school);
  const rows = items
    .map(
      (p, idx) => `<tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(p.student.nis)}</td>
        <td><strong>${escapeHtml(p.student.name)}</strong><br/><small>${escapeHtml(p.student.classroomName ?? '-')}</small></td>
        <td>${escapeHtml(p.partner.name)}</td>
        <td>${escapeHtml(p.period.name)}</td>
        <td>${escapeHtml(PLACEMENT_STATUS_LABEL[p.status])}</td>
        <td class="num">${p.schoolScore ?? '-'}</td>
        <td class="num">${p.industryScore ?? '-'}</td>
        <td class="num"><strong>${p.finalScore ?? '-'}</strong></td>
        <td>${escapeHtml(p.predicate ?? '-')}</td>
      </tr>`,
    )
    .join('');

  const body = `
    ${docHeaderHtml(lh, 'REKAP PENEMPATAN & NILAI PKL', `Jumlah peserta: ${items.length}`)}
    <table>
      <thead>
        <tr>
          <th>No</th><th>NIS</th><th>Siswa</th><th>Mitra DUDI</th><th>Periode</th>
          <th>Status</th><th class="num">Sekolah</th><th class="num">DUDI</th><th class="num">Akhir</th><th>Predikat</th>
        </tr>
      </thead>
      <tbody>
        ${rows || '<tr><td colspan="10" style="text-align:center">Belum ada data penempatan PKL.</td></tr>'}
      </tbody>
    </table>
    ${signaturesHtml(lh, [principalSignature(lh)])}`;
  openPrintDocument('Rekap Penempatan & Nilai PKL', body, 'report');
}

