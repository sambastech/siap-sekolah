import { formatRupiah } from '@/lib/format';

import { PAYMENT_METHOD_LABELS, type Payment } from '../types';
import { currentLetterhead, docHeaderHtml, signaturesHtml } from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';
import { terbilangId } from './terbilang';

export function printPaymentReceipt(
  payment: Payment,
  school: { name: string; logoUrl?: string | null },
): void {
  const paidDate = new Date(payment.paidAt).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  const amountNum = Number(payment.amount);
  const lh = currentLetterhead(school);
  const badge = `<span class="badge ${payment.status === 'VOID' ? 'badge-void' : ''}">${payment.status === 'VALID' ? 'SAH / LUNAS' : 'DIBATALKAN (VOID)'}</span>`;
  const allocRows =
    payment.allocations.length > 0
      ? payment.allocations
          .map(
            (a, idx) => `<tr>
              <td>${idx + 1}</td>
              <td>Pembayaran Tagihan <strong>${escapeHtml(a.invoiceNumber)}</strong></td>
              <td class="num">${escapeHtml(formatRupiah(a.amount))}</td>
            </tr>`,
          )
          .join('')
      : `<tr>
          <td>1</td>
          <td>Pembayaran Administrasi Sekolah</td>
          <td class="num">${escapeHtml(formatRupiah(payment.amount))}</td>
        </tr>`;

  const body = `
    ${docHeaderHtml(lh, 'KUITANSI', payment.receiptNumber, badge)}

    <div class="meta-grid">
      <div class="meta-row"><span class="meta-label">Sudah terima dari</span><span class="meta-val">${escapeHtml(payment.student.name)}</span></div>
      <div class="meta-row"><span class="meta-label">Tanggal bayar</span><span class="meta-val">${escapeHtml(paidDate)}</span></div>
      <div class="meta-row"><span class="meta-label">NIS Siswa</span><span class="meta-val">${escapeHtml(payment.student.nis)}</span></div>
      <div class="meta-row"><span class="meta-label">Metode bayar</span><span class="meta-val">${escapeHtml(PAYMENT_METHOD_LABELS[payment.method])}</span></div>
    </div>

    <div class="terbilang-box">
      Terbilang: <strong>${escapeHtml(terbilangId(amountNum))}</strong>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:42px;">No</th>
          <th>Uraian Pembayaran</th>
          <th class="num" style="width:160px;">Jumlah</th>
        </tr>
      </thead>
      <tbody>${allocRows}</tbody>
    </table>

    <div class="total-row">
      <span>TOTAL DITERIMA</span>
      <span>${escapeHtml(formatRupiah(payment.amount))}</span>
    </div>

    ${payment.note ? `<p style="margin:0 0 12px;font-size:12px;color:#475569;">Catatan: ${escapeHtml(payment.note)}</p>` : ''}

    ${signaturesHtml(lh, [
      { caption: ['Penyetor / Wali Murid,'], name: payment.student.name },
      { caption: ['Petugas Penerima,'], name: payment.receivedBy.name, dated: true },
    ])}
  `;

  openPrintDocument(`Kuitansi ${payment.receiptNumber}`, body);
}
