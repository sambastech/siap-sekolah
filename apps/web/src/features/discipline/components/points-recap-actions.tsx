import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/use-me';
import { api, apiDownload } from '@/lib/api';
import { formatDateId } from '@/features/core/types';
import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';
import { toQuery } from '@/lib/to-query';

import type { StudentPoints } from '../types';

type PointsRecap = {
  school: { name: string };
  generatedAt: string;
  summary: { students: number; withPoints: number; reachedThreshold: number; totalPoints: number };
  rows: StudentPoints[];
};

type Params = { search?: string; filter?: string; classroomId?: string };

function printRecap(r: PointsRecap, logoUrl: string | null | undefined, scope: string) {
  const lh = currentLetterhead({ name: r.school.name, logoUrl });
  const rows = r.rows
    .map(
      (s, i) => `<tr>
        <td class="num">${i + 1}</td>
        <td>${escapeHtml(s.nis)}</td>
        <td>${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.classroomName ?? '-')}</td>
        <td class="num"><strong>${s.points}</strong></td>
        <td>${s.threshold ? escapeHtml(s.threshold.label) : '-'}</td>
      </tr>`,
    )
    .join('');
  const body = `
    ${docHeaderHtml(lh, 'REKAP POIN PELANGGARAN SISWA', `Per ${formatDateId(r.generatedAt.slice(0, 10))}`)}
    <div class="stmt-meta">
      <div class="stmt-row"><span class="stmt-label">Cakupan</span><span>:</span><span class="stmt-val">${escapeHtml(scope)}</span></div>
      <div class="stmt-row"><span class="stmt-label">Jumlah siswa</span><span>:</span><span class="stmt-val">${r.summary.students}</span></div>
      <div class="stmt-row"><span class="stmt-label">Punya poin</span><span>:</span><span class="stmt-val">${r.summary.withPoints}</span></div>
      <div class="stmt-row"><span class="stmt-label">Capai batas</span><span>:</span><span class="stmt-val">${r.summary.reachedThreshold}</span></div>
    </div>
    <table>
      <thead><tr><th class="num">No</th><th>NIS</th><th>Nama</th><th>Kelas</th><th class="num">Poin</th><th>Tindak lanjut</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6" style="text-align:center;">Tidak ada data.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="4">TOTAL POIN</td><td class="num">${r.summary.totalPoints}</td><td></td></tr></tfoot>
    </table>
    ${signaturesHtml(lh, [principalSignature(lh), { caption: ['Guru BK / Kesiswaan,'], dated: true }])}`;
  openPrintDocument('Rekap Poin Pelanggaran', body, 'statement');
}

export function PointsRecapActions({ params, scope }: { params: Params; scope: string }) {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const [busy, setBusy] = useState<'print' | 'excel' | null>(null);
  if (!perms.has('discipline.report.read')) return null;

  const run = async (kind: 'print' | 'excel') => {
    setBusy(kind);
    try {
      if (kind === 'excel') {
        await apiDownload(
          `/discipline/reports/points/export${toQuery(params)}`,
          'rekap-poin-pelanggaran.xlsx',
        );
      } else {
        const recap = await api.get<PointsRecap>(`/discipline/reports/points${toQuery(params)}`);
        printRecap(recap, me?.school.logoUrl, scope);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyiapkan rekap');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={!!busy} onClick={() => void run('print')}>
        <Printer className="size-4" aria-hidden="true" />
        {busy === 'print' ? 'Menyiapkan...' : 'Cetak rekap'}
      </Button>
      {perms.has('discipline.report.export') && (
        <Button variant="outline" disabled={!!busy} onClick={() => void run('excel')}>
          <Download className="size-4" aria-hidden="true" />
          {busy === 'excel' ? 'Mengekspor...' : 'Export Excel'}
        </Button>
      )}
    </div>
  );
}
