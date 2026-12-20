import { currentLetterhead, docHeaderHtml, signaturesHtml } from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';
import { terbilangId } from '@/features/finance/print/terbilang';
import { formatRupiah } from '@/lib/format';

import { METHOD_LABELS, TYPE_LABELS, type SavingsTransaction } from './types';

export function printSavingsReceipt(
  tx: SavingsTransaction,
  school: { name: string; logoUrl?: string | null },
): void {
  const date = new Date(tx.occurredAt).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  const isDeposit = tx.type === 'DEPOSIT';
  const lh = currentLetterhead(school);
  const badge = `<span class="badge ${tx.status === 'VOID' ? 'badge-void' : ''}">${tx.status === 'VALID' ? 'SAH' : 'DIBATALKAN (VOID)'}</span>`;
  const body = `
    ${docHeaderHtml(lh, `BUKTI ${isDeposit ? 'SETORAN' : 'PENARIKAN'} TABUNGAN`, tx.number, badge)}

    <div class="meta-grid">
      <div class="meta-row"><span class="meta-label">Nama siswa</span><span class="meta-val">${escapeHtml(tx.student.name)}</span></div>
      <div class="meta-row"><span class="meta-label">Tanggal</span><span class="meta-val">${escapeHtml(date)}</span></div>
      <div class="meta-row"><span class="meta-label">NIS</span><span class="meta-val">${escapeHtml(tx.student.nis)}</span></div>
      <div class="meta-row"><span class="meta-label">Metode</span><span class="meta-val">${escapeHtml(METHOD_LABELS[tx.method])}</span></div>
    </div>

    <div class="terbilang-box">
      Terbilang: <strong>${escapeHtml(terbilangId(Number(tx.amount)))}</strong>
    </div>

    <table>
      <thead>
        <tr><th>Uraian</th><th class="num" style="width:180px;">Jumlah</th></tr>
      </thead>
      <tbody>
        <tr><td>${escapeHtml(TYPE_LABELS[tx.type])} tabungan</td><td class="num">${escapeHtml(formatRupiah(tx.amount))}</td></tr>
      </tbody>
    </table>

    <div class="total-row">
      <span>SALDO SETELAH TRANSAKSI</span>
      <span>${escapeHtml(formatRupiah(tx.balanceAfter))}</span>
    </div>

    ${tx.note ? `<p style="margin:0 0 12px;font-size:12px;color:#475569;">Catatan: ${escapeHtml(tx.note)}</p>` : ''}

    ${signaturesHtml(lh, [
      { caption: [isDeposit ? 'Penyetor,' : 'Penerima,'], name: tx.student.name },
      { caption: ['Petugas,'], name: tx.recordedBy.name, dated: true },
    ])}
  `;
  openPrintDocument(`Bukti ${TYPE_LABELS[tx.type]} ${tx.number}`, body);
}
