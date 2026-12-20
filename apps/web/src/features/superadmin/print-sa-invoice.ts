import { formatRupiah } from '@/lib/format';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';
import { BRAND } from '@/lib/site-host';

import { formatSaDate, type SaInvoiceDetail } from './sa-types';

function statusStamp(status: SaInvoiceDetail['status']): { text: string; badgeClass: string } {
  if (status === 'PAID') return { text: 'LUNAS', badgeClass: 'badge' };
  if (status === 'VOID') return { text: 'DIBATALKAN (VOID)', badgeClass: 'badge badge-void' };
  return {
    text: 'BELUM BAYAR',
    badgeClass: 'badge badge-void',
  };
}

export function printSaInvoice(invoice: SaInvoiceDetail): void {
  const info = invoice.billingInfo;
  const companyName = info.companyName || BRAND.company;
  const companyAddress = info.companyAddress || 'Indonesia';
  const stamp = statusStamp(invoice.status);
  const subtotal = Number(invoice.subtotal) || 0;
  const ppnRate = Number(invoice.ppnRate) || 0;
  const ppnAmount = Number(invoice.ppnAmount) || 0;
  const totalAmount = Number(invoice.totalAmount) || 0;
  const planLabel = invoice.subscription
    ? `${invoice.subscription.plan.name} (${invoice.subscription.billingCycle === 'YEARLY' ? 'Tahunan' : 'Bulanan'})`
    : 'Langganan SIAP Sekolah';

  const bodyHtml = `
    <div class="header">
      <div class="school">
        <div>
          <div class="school-name">${escapeHtml(companyName)}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">${escapeHtml(BRAND.name)}</div>
          <div style="font-size:11.5px;color:#64748b;margin-top:2px;">${escapeHtml(companyAddress)}</div>
        </div>
      </div>
      <div class="doc-title">
        <h1>INVOICE</h1>
        <div class="doc-no">${escapeHtml(invoice.invoiceNumber)}</div>
        <span class="${stamp.badgeClass}">${stamp.text}</span>
      </div>
    </div>

    <div class="meta-grid">
      <div>
        <div class="meta-row">
          <span class="meta-label">Ditagihkan Ke</span>
          <span class="meta-val">${escapeHtml(invoice.school.name)}</span>
        </div>
        ${
          invoice.school.npsn
            ? `<div class="meta-row"><span class="meta-label">NPSN</span><span>${escapeHtml(invoice.school.npsn)}</span></div>`
            : ''
        }
        <div class="meta-row">
          <span class="meta-label">PIC</span>
          <span>${escapeHtml(invoice.school.picName || '-')}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Kontak PIC</span>
          <span>${escapeHtml(invoice.school.picPhone || invoice.school.picEmail || '-')}</span>
        </div>
      </div>
      <div>
        <div class="meta-row">
          <span class="meta-label">Tanggal Terbit</span>
          <span class="meta-val">${escapeHtml(formatSaDate(invoice.createdAt))}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Jatuh Tempo</span>
          <span class="meta-val">${escapeHtml(formatSaDate(invoice.dueDate))}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Periode</span>
          <span>${escapeHtml(formatSaDate(invoice.periodStart))} s.d. ${escapeHtml(formatSaDate(invoice.periodEnd))}</span>
        </div>
        ${
          invoice.paidAt
            ? `<div class="meta-row"><span class="meta-label">Tanggal Lunas</span><span class="meta-val">${escapeHtml(formatSaDate(invoice.paidAt))}</span></div>`
            : ''
        }
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:46px;">No</th>
          <th>Deskripsi Layanan</th>
          <th style="width:170px;">Periode</th>
          <th class="num" style="width:150px;">Nominal</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>
            <strong>${escapeHtml(planLabel)}</strong>
            <div style="font-size:11.5px;color:#64748b;margin-top:2px;">
              Tenant: ${escapeHtml(invoice.school.customDomain || invoice.school.slug || invoice.school.name)}
            </div>
          </td>
          <td>${escapeHtml(formatSaDate(invoice.periodStart))} s.d. ${escapeHtml(formatSaDate(invoice.periodEnd))}</td>
          <td class="num">${escapeHtml(formatRupiah(subtotal))}</td>
        </tr>
        <tr>
          <td colspan="3" style="text-align:right;font-weight:600;">Subtotal</td>
          <td class="num">${escapeHtml(formatRupiah(subtotal))}</td>
        </tr>
        <tr>
          <td colspan="3" style="text-align:right;font-weight:600;">PPN (${escapeHtml(String(ppnRate))}%)</td>
          <td class="num">${escapeHtml(formatRupiah(ppnAmount))}</td>
        </tr>
      </tbody>
    </table>

    <div class="total-row">
      <span>TOTAL TAGIHAN</span>
      <span class="num">${escapeHtml(formatRupiah(totalAmount))}</span>
    </div>

    ${
      invoice.status === 'UNPAID' && invoice.paymentUrl
        ? `<div class="summary-box" style="margin-bottom:12px;border-color:#c7d2fe;background:#eef2ff;">
      <small style="text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;color:#4338ca;">Pembayaran Online Instan (QRIS / Virtual Account / E-Wallet — Zeny)</small>
      <div style="font-size:12px;color:#312e81;margin-bottom:4px;">Bayar cepat tanpa perlu konfirmasi manual melalui tautan resmi berikut:</div>
      <div style="font-family:ui-monospace,monospace;font-size:12.5px;word-break:break-all;">
        <a href="${escapeHtml(invoice.paymentUrl)}" style="color:#3730a3;font-weight:700;text-decoration:underline;">${escapeHtml(invoice.paymentUrl)}</a>
      </div>
    </div>`
        : ''
    }

    <div class="summary-box" style="margin-bottom:16px;">
      <small style="text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;">Informasi Pembayaran Transfer Bank</small>
      <div><strong>${escapeHtml(info.bankName)}</strong></div>
      <div style="font-family:ui-monospace,monospace;font-size:14px;margin-top:2px;">No. Rekening: <strong>${escapeHtml(info.bankAccountNumber)}</strong></div>
      <div style="margin-top:2px;">Atas Nama: <strong>${escapeHtml(info.bankAccountName)}</strong></div>
      ${
        invoice.paymentNotes
          ? `<div style="margin-top:8px;padding-top:6px;border-top:1px dashed #cbd5e1;font-size:12px;color:#334155;">Catatan: ${escapeHtml(invoice.paymentNotes)}</div>`
          : ''
      }
    </div>

    <div style="font-size:11.5px;color:#64748b;display:flex;justify-content:space-between;">
      <span>Dokumen ini diterbitkan secara elektronik oleh ${escapeHtml(companyName)}.</span>
      <span>Metode: ${escapeHtml(invoice.paymentMethod || invoice.paymentProvider || 'TRANSFER')}</span>
    </div>
  `;

  openPrintDocument(`Invoice ${invoice.invoiceNumber}`, bodyHtml, 'receipt');
}
