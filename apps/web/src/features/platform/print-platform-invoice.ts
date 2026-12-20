import { formatDateId, formatDateTimeWib } from '@/features/core/types';
import { terbilangId } from '@/features/finance/print/terbilang';
import { INVOICE_STATUS_LABELS, type InvoiceStatus } from '@/features/finance/types';
import { formatRupiah } from '@/lib/format';

export type PrintablePlatformInvoice = {
  id: string;
  number: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  amount: string;
  paidAmount: string;
  status: InvoiceStatus;
  notes: string | null;
  createdAt: string;
  items: {
    id: string;
    moduleKey: string;
    description: string;
    amount: string;
  }[];
};

export type PrintablePlatformPayment = {
  id: string;
  invoiceId: string;
  amount: string;
  method: string;
  referenceNo: string | null;
  paidAt: string;
  status: string;
  recordedByName: string;
};

const MODULE_LABELS: Record<string, string> = {
  core: 'Data Sekolah',
  finance: 'Keuangan',
  attendance: 'Absensi',
  blog: 'Website Sekolah',
};

const METHOD_LABELS: Record<string, string> = {
  TRANSFER: 'Transfer Bank',
  VA: 'Virtual Account',
  QRIS: 'QRIS',
  CASH: 'Tunai',
  OTHER: 'Lainnya',
};

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function printPlatformInvoice(params: {
  invoice: PrintablePlatformInvoice;
  schoolName: string;
  schoolNpsn: string | null;
  schoolSlug: string | null;
  schoolTimezone: string;
  payments: PrintablePlatformPayment[];
}): void {
  const { invoice, schoolName, schoolNpsn, schoolSlug, schoolTimezone, payments } = params;
  const totalNum = Number(invoice.amount);
  const paidNum = Number(invoice.paidAmount);
  const remainingNum = Math.max(0, totalNum - paidNum);
  const validPayments = payments.filter((p) => p.invoiceId === invoice.id && p.status === 'VALID');

  const itemRows = invoice.items
    .map(
      (it, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td>${escapeHtml(MODULE_LABELS[it.moduleKey] ?? it.moduleKey)}</td>
        <td>${escapeHtml(it.description)}</td>
        <td class="right">${escapeHtml(formatRupiah(it.amount))}</td>
      </tr>`,
    )
    .join('');

  const paymentSection =
    validPayments.length > 0
      ? `
      <div class="section">
        <div class="section-title">Riwayat Pembayaran Diterima</div>
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Metode</th>
              <th>Referensi</th>
              <th>Diterima Oleh</th>
              <th class="right">Nominal</th>
            </tr>
          </thead>
          <tbody>
            ${validPayments
              .map(
                (p) => `
              <tr>
                <td>${escapeHtml(formatDateTimeWib(p.paidAt, schoolTimezone))}</td>
                <td>${escapeHtml(METHOD_LABELS[p.method] ?? p.method)}</td>
                <td>${escapeHtml(p.referenceNo ?? '—')}</td>
                <td>${escapeHtml(p.recordedByName)}</td>
                <td class="right">${escapeHtml(formatRupiah(p.amount))}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`
      : '';

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.number)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      font-size: 12px;
      line-height: 1.5;
      margin: 0;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand { font-size: 18px; font-weight: 700; letter-spacing: 0.02em; }
    .subbrand { font-size: 11px; color: #475569; margin-top: 2px; }
    .doc-meta { text-align: right; }
    .doc-title { font-size: 16px; font-weight: 700; text-transform: uppercase; }
    .doc-number { font-family: ui-monospace, monospace; font-size: 13px; margin-top: 2px; }
    .status-badge {
      display: inline-block;
      margin-top: 6px;
      padding: 2px 10px;
      border: 1px solid #0f172a;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 18px;
    }
    .box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 12px;
    }
    .box-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-bottom: 4px;
      font-weight: 600;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f8fafc;
      font-size: 11px;
      font-weight: 600;
      color: #334155;
    }
    .num { width: 36px; text-align: center; }
    .right { text-align: right; font-variant-numeric: tabular-nums; }
    .totals {
      margin-top: 12px;
      margin-left: auto;
      width: 320px;
    }
    .totals td { border: none; padding: 4px 6px; }
    .totals tr.grand td {
      border-top: 1.5px solid #0f172a;
      font-weight: 700;
      font-size: 13px;
      padding-top: 7px;
    }
    .terbilang {
      margin-top: 12px;
      padding: 8px 12px;
      background: #f8fafc;
      border: 1px dashed #94a3b8;
      border-radius: 6px;
      font-style: italic;
    }
    .section { margin-top: 18px; }
    .section-title { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
    .notes { margin-top: 12px; color: #334155; }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      margin-top: 36px;
      page-break-inside: avoid;
    }
    .sig-box { text-align: center; }
    .sig-space { height: 64px; }
    .sig-line {
      border-top: 1px solid #334155;
      width: 200px;
      margin: 0 auto;
      padding-top: 4px;
      font-size: 11px;
      color: #475569;
    }
    @media print {
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">INVOICE LANGGANAN SISTEM</div>
      <div class="subbrand">Dokumen Tagihan Layanan SaaS Manajemen Sekolah</div>
    </div>
    <div class="doc-meta">
      <div class="doc-title">Invoice</div>
      <div class="doc-number">${escapeHtml(invoice.number)}</div>
      <div class="status-badge">${escapeHtml(INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status)}</div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <div class="box-label">Ditagihkan Kepada</div>
      <div><strong>${escapeHtml(schoolName)}</strong></div>
      ${schoolNpsn ? `<div>NPSN: ${escapeHtml(schoolNpsn)}</div>` : ''}
      ${schoolSlug ? `<div>Kode Tenant: ${escapeHtml(schoolSlug)}</div>` : ''}
    </div>
    <div class="box">
      <div class="box-label">Informasi Tagihan</div>
      <div>Tanggal Terbit: <strong>${escapeHtml(formatDateId(invoice.createdAt.slice(0, 10)))}</strong></div>
      <div>Periode Layanan: <strong>${escapeHtml(formatDateId(invoice.periodStart))} s/d ${escapeHtml(formatDateId(invoice.periodEnd))}</strong></div>
      <div>Jatuh Tempo: <strong>${escapeHtml(formatDateId(invoice.dueDate))}</strong></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="num">No</th>
        <th>Modul</th>
        <th>Keterangan Layanan</th>
        <th class="right">Nominal</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <table class="totals">
    <tr>
      <td>Total Tagihan</td>
      <td class="right">${escapeHtml(formatRupiah(totalNum))}</td>
    </tr>
    <tr>
      <td>Sudah Dibayar</td>
      <td class="right">${escapeHtml(formatRupiah(paidNum))}</td>
    </tr>
    <tr class="grand">
      <td>Sisa Tagihan</td>
      <td class="right">${escapeHtml(formatRupiah(remainingNum))}</td>
    </tr>
  </table>

  <div class="terbilang">
    <strong>Terbilang:</strong> ${escapeHtml(terbilangId(totalNum))}
  </div>

  ${invoice.notes ? `<div class="notes"><strong>Catatan:</strong> ${escapeHtml(invoice.notes)}</div>` : ''}
  ${paymentSection}

  <div class="signatures">
    <div class="sig-box">
      <div>Pihak Sekolah / Penerima</div>
      <div class="sig-space"></div>
      <div class="sig-line">${escapeHtml(schoolName)}</div>
    </div>
    <div class="sig-box">
      <div>Pengelola Platform</div>
      <div class="sig-space"></div>
      <div class="sig-line">Admin Platform</div>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=720');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}
