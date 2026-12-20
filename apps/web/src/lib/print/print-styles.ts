export type PrintVariant = 'receipt' | 'statement' | 'bank-statement' | 'report' | 'letter';

const BASE_CSS = `
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      color: #0f172a;
      background: #fff;
      font-size: 13px;
      line-height: 1.45;
    }
    .sheet {
      max-width: 740px;
      margin: 0 auto;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 24px 28px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .school {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .school img {
      width: 44px;
      height: 44px;
      object-fit: contain;
    }
    .school-name {
      font-size: 16px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }
    .doc-title {
      text-align: right;
    }
    .doc-title h1 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      letter-spacing: 0.06em;
    }
    .doc-no {
      margin-top: 2px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: #475569;
    }
    .badge {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      border: 1px solid #16a34a;
      color: #15803d;
      background: #f0fdf4;
    }
    .badge-void {
      border-color: #dc2626;
      color: #b91c1c;
      background: #fef2f2;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px 24px;
      margin-bottom: 16px;
    }
    .meta-row {
      display: flex;
      gap: 8px;
    }
    .meta-label {
      width: 110px;
      color: #64748b;
      flex-shrink: 0;
    }
    .meta-val {
      font-weight: 600;
    }
    .terbilang-box {
      background: #f8fafc;
      border: 1px dashed #94a3b8;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 16px;
      font-style: italic;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #334155;
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 14px;
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 20px;
    }
    .signatures {
      display: flex;
      justify-content: space-between;
      margin-top: 24px;
      gap: 24px;
    }
    .sig-box {
      width: 210px;
      text-align: center;
    }
    .sig-space {
      height: 54px;
    }
    .sig-name {
      border-top: 1px solid #334155;
      padding-top: 4px;
      font-weight: 600;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .summary-box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 12px;
      background: #f8fafc;
    }
    .summary-box small {
      color: #64748b;
      display: block;
    }
    .summary-box strong {
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .sheet-statement {
      max-width: 820px;
      border: 1px solid #1e293b;
      border-radius: 0;
      padding: 22px 26px;
      font-size: 12px;
      line-height: 1.45;
      color: #0f172a;
    }
    .sheet-bank-statement {
      font-family: "Courier New", Courier, "Liberation Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .sheet-statement .header {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .sheet-statement .school-name {
      font-size: 14px;
      letter-spacing: 0.04em;
    }
    .sheet-statement .doc-title h1 {
      font-size: 15px;
      letter-spacing: 0.08em;
    }
    .sheet-statement .stmt-meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 28px;
      padding: 10px 0;
      border-bottom: 1px dashed #64748b;
      margin-bottom: 14px;
    }
    .sheet-statement .stmt-row {
      display: flex;
      gap: 6px;
    }
    .sheet-statement .stmt-label {
      width: 112px;
      color: #475569;
      flex-shrink: 0;
    }
    .sheet-statement .stmt-val {
      font-weight: 700;
    }
    .sheet-statement table {
      border-collapse: collapse;
      margin-bottom: 12px;
    }
    .sheet-statement th,
    .sheet-statement td {
      border: none;
      padding: 6px 8px;
    }
    .sheet-statement thead th {
      background: #f8fafc;
      border-top: 1.5px solid #0f172a;
      border-bottom: 1.5px solid #0f172a;
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
    }
    .sheet-statement tbody tr {
      border-bottom: 1px solid #e2e8f0;
    }
    .sheet-statement tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    .sheet-statement tfoot td {
      border-top: 1.5px solid #0f172a;
      border-bottom: 3px double #0f172a;
      background: #f1f5f9;
      font-weight: 700;
      padding: 7px 8px;
    }
    .sheet-statement .stmt-summary {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border: 1px solid #334155;
      margin-top: 10px;
      margin-bottom: 14px;
    }
    .sheet-statement .stmt-summary-cell {
      padding: 8px 12px;
      border-right: 1px solid #cbd5e1;
    }
    .sheet-statement .stmt-summary-cell:last-child {
      border-right: none;
    }
    .sheet-statement .stmt-summary-cell small {
      display: block;
      font-size: 10px;
      text-transform: uppercase;
      color: #475569;
      margin-bottom: 2px;
    }
    .sheet-statement .stmt-summary-cell strong {
      font-size: 13px;
      font-variant-numeric: tabular-nums;
    }
    .sheet-statement .stmt-footer {
      border-top: 1px dashed #94a3b8;
      padding-top: 8px;
      font-size: 10.5px;
      color: #475569;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .page-break {
      break-after: page;
      page-break-after: always;
      height: 0;
      margin: 24px 0;
      border-top: 1px dashed #cbd5e1;
    }
    .sheet-report {
      max-width: 1120px;
      font-size: 11px;
    }
    .sheet-report th,
    .sheet-report td {
      padding: 5px 6px;
    }
    .sheet-report .center {
      text-align: center;
    }
    @media print {
      body { padding: 0; }
      .sheet { border: none; padding: 0; max-width: none; }
      .page-break { margin: 0; border: none; }
    }
    .kop {
      display: flex;
      align-items: center;
      gap: 14px;
      border-bottom: 3px double #0f172a;
      padding-bottom: 10px;
      margin-bottom: 14px;
      font-family: "Times New Roman", Times, serif;
    }
    .kop-logo {
      width: 72px;
      height: 72px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .kop-logo img {
      max-width: 72px;
      max-height: 72px;
      object-fit: contain;
    }
    .kop-text {
      flex: 1;
      text-align: center;
      line-height: 1.3;
    }
    .kop-line {
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .kop-name {
      font-size: 19px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .kop-meta {
      font-size: 11.5px;
      color: #1e293b;
    }
    .doc-head {
      text-align: center;
      margin-bottom: 16px;
    }
    .doc-head h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-decoration: underline;
    }
    .sig-place {
      margin-bottom: 2px;
    }
    .sig-nip {
      font-size: 11.5px;
    }
    .sig-center {
      display: flex;
      justify-content: center;
      margin-top: 12px;
    }
`;

const LETTER_CSS = `
    @page { size: A4 portrait; margin: 2cm 2cm 2.5cm 3cm; }
    .sheet-letter {
      max-width: 160mm;
      border: none;
      border-radius: 0;
      padding: 0;
      font-family: Arial, "Liberation Sans", Helvetica, sans-serif;
      font-size: 12pt;
      line-height: 1.15;
      color: #000;
    }
    .sheet-letter .kop { font-family: Arial, "Liberation Sans", Helvetica, sans-serif; }
    .sheet-letter .kop-line { font-size: 14pt; }
    .sheet-letter .kop-name { font-size: 16pt; }
    .sheet-letter .kop-meta { font-size: 10pt; color: #000; }
    .sheet-letter table { width: auto; margin: 0; }
    .sheet-letter th, .sheet-letter td { border: none; padding: 0; vertical-align: top; }
`;

export function printCss(variant: PrintVariant): string {
  if (variant === 'letter') return `${BASE_CSS}${LETTER_CSS}`;
  const page = variant === 'report' ? '@page { size: A4 landscape; margin: 12mm; }' : '';
  return `${BASE_CSS}${page}`;
}

export function sheetClass(variant: PrintVariant): string {
  if (variant === 'receipt') return 'sheet';
  if (variant === 'letter') return 'sheet sheet-letter';
  if (variant === 'bank-statement') return 'sheet sheet-statement sheet-bank-statement';
  return variant === 'statement' ? 'sheet sheet-statement' : 'sheet sheet-statement sheet-report';
}
