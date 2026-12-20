import { formatDateId, formatDateTimeWib } from '@/features/core/types';
import { currentLetterhead, kopHtml, type Letterhead } from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import { PPDB_APPLICANT_STATUS_LABELS, type PpdbApplicantStatus } from './types';

const CSS = `
  .spmb-head { display: flex; justify-content: space-between; align-items: flex-start; margin: 10px 0 14px; }
  .spmb-title { font-size: 15px; font-weight: 700; text-transform: uppercase; }
  .spmb-reg { font-family: ui-monospace, monospace; font-size: 14px; font-weight: 700; }
  .spmb-badge { display: inline-block; margin-top: 4px; padding: 2px 10px; border: 1px solid #0f172a; border-radius: 4px; font-size: 11px; font-weight: 700; }
  .spmb-table { width: 100%; border-collapse: collapse; }
  .spmb-table th, .spmb-table td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; }
  .spmb-table th { width: 34%; background: #f8fafc; font-weight: 600; }
  .spmb-box { margin-top: 12px; padding: 10px 12px; border: 1px dashed #64748b; background: #f8fafc; border-radius: 6px; }
  .spmb-foot { margin-top: 32px; display: flex; justify-content: space-between; }
  .spmb-sig { text-align: center; width: 220px; }
  .spmb-space { height: 60px; }
  .spmb-line { border-top: 1px solid #334155; padding-top: 4px; font-size: 11px; }
`;

export function printPpdbCard(params: {
  letterhead?: Letterhead;
  schoolName: string;
  registrationNo: string;
  accessCode?: string;
  fullName: string;
  nisn?: string | null;
  gender: 'MALE' | 'FEMALE';
  previousSchool?: string | null;
  guardianName: string;
  periodName: string;
  trackName?: string | null;
  majorName?: string | null;
  majorLabel?: string;
  status: PpdbApplicantStatus;
  statusNote?: string | null;
  submittedAt: string;
  announcementDate?: string | null;
}): void {
  const p = params;
  const lh = p.letterhead ?? currentLetterhead({ name: p.schoolName });
  const row = (label: string, value: string) =>
    `<tr><th>${escapeHtml(label)}</th><td>${value}</td></tr>`;
  const body = `
    <style>${CSS}</style>
    ${kopHtml(lh)}
    <div class="spmb-head">
      <div>
        <div class="spmb-title">Kartu Bukti Pendaftaran SPMB</div>
        <div>Sistem Penerimaan Murid Baru · ${escapeHtml(p.periodName)}</div>
      </div>
      <div style="text-align:right">
        <div class="spmb-reg">${escapeHtml(p.registrationNo)}</div>
        <div class="spmb-badge">${escapeHtml(PPDB_APPLICANT_STATUS_LABELS[p.status] ?? p.status)}</div>
      </div>
    </div>
    <table class="spmb-table">
      ${row('Nama Lengkap', `<strong>${escapeHtml(p.fullName)}</strong>`)}
      ${row('NISN', escapeHtml(p.nisn || '—'))}
      ${row('Jenis Kelamin', p.gender === 'MALE' ? 'Laki-laki' : 'Perempuan')}
      ${row('Asal Sekolah', escapeHtml(p.previousSchool || '—'))}
      ${row('Jalur Pendaftaran', escapeHtml(p.trackName || 'Umum'))}
      ${p.majorName ? row(`Pilihan ${p.majorLabel ?? 'Jurusan'}`, escapeHtml(p.majorName)) : ''}
      ${row('Nama Orang Tua / Wali', escapeHtml(p.guardianName))}
      ${row('Waktu Daftar', escapeHtml(formatDateTimeWib(p.submittedAt)))}
      ${p.announcementDate ? row('Tanggal Pengumuman', escapeHtml(formatDateId(p.announcementDate))) : ''}
    </table>
    ${
      p.accessCode
        ? `<div class="spmb-box"><strong>Kode Akses Cek Status:</strong>
            <span class="spmb-reg">${escapeHtml(p.accessCode)}</span>
            <div style="font-size:11px;margin-top:2px">Simpan Nomor Pendaftaran dan Kode Akses ini untuk memantau hasil seleksi SPMB secara online.</div>
          </div>`
        : ''
    }
    ${p.statusNote ? `<div class="spmb-box"><strong>Catatan Panitia:</strong> ${escapeHtml(p.statusNote)}</div>` : ''}
    <div class="spmb-foot">
      <div class="spmb-sig">
        <div>Calon Murid / Orang Tua</div>
        <div class="spmb-space"></div>
        <div class="spmb-line">${escapeHtml(p.fullName)}</div>
      </div>
      <div class="spmb-sig">
        <div>Panitia SPMB</div>
        <div class="spmb-space"></div>
        <div class="spmb-line">${escapeHtml(lh.schoolName || p.schoolName)}</div>
      </div>
    </div>`;
  openPrintDocument(`Bukti SPMB ${p.registrationNo}`, body, 'statement');
}
