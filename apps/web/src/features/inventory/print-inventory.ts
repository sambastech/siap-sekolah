import { formatDateId } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';
import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
  type Letterhead,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import { CONDITION_LABEL } from './labels';
import type { InventoryItem } from './types';

type ConditionCounts = { good: number; minorDamage: number; majorDamage: number };

export type RoomCard = {
  school: { name: string };
  location: { id: string; name: string; description: string | null };
  items: InventoryItem[];
  summary: ConditionCounts & { items: number; quantity: number; totalValue: string };
};

export type ConditionRecapRow = ConditionCounts & {
  locationId: string | null;
  name: string;
  items: number;
  quantity: number;
  totalValue: string;
};

export type ConditionRecap = {
  school: { name: string };
  rows: ConditionRecapRow[];
  totals: Omit<ConditionRecapRow, 'locationId' | 'name'>;
};

const signatures = (lh: Letterhead, right: string) =>
  signaturesHtml(lh, [principalSignature(lh), { caption: [`${right},`], dated: true }]);

export function printRoomCard(k: RoomCard, logoUrl?: string | null): void {
  const rows = k.items
    .map((v, i) => {
      const value = v.acquisitionCost ? Number(v.acquisitionCost) * v.quantity : null;
      return `<tr><td class="num">${i + 1}</td><td>${escapeHtml(v.code)}</td>
        <td>${escapeHtml(v.name)}${v.category ? `<br/><small style="color:#64748b;">${escapeHtml(v.category)}</small>` : ''}</td>
        <td>${escapeHtml(v.acquiredAt ? formatDateId(v.acquiredAt) : '-')}</td>
        <td>${escapeHtml(v.fundingSource ?? '-')}</td>
        <td class="num">${v.quantity} ${escapeHtml(v.unit)}</td>
        <td>${escapeHtml(CONDITION_LABEL[v.condition])}</td>
        <td class="num">${value === null ? '-' : escapeHtml(formatRupiah(value))}</td>
        <td>${escapeHtml(v.note ?? '')}</td></tr>`;
    })
    .join('');
  const s = k.summary;
  const lh = currentLetterhead({ name: k.school.name, logoUrl });
  const body = `
    ${docHeaderHtml(lh, 'KARTU INVENTARIS RUANGAN', `Ruangan: ${k.location.name}`)}
    <table>
      <thead><tr><th class="num">No</th><th>Kode</th><th>Nama barang</th><th>Perolehan</th><th>Sumber dana</th>
        <th class="num">Jumlah</th><th>Kondisi</th><th class="num">Nilai</th><th>Ket.</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="9" style="text-align:center;">Belum ada barang di ruangan ini.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="5">TOTAL (${s.items} jenis) · Baik ${s.good} · Rusak ringan ${s.minorDamage} · Rusak berat ${s.majorDamage}</td>
        <td class="num">${s.quantity}</td><td></td><td class="num">${escapeHtml(formatRupiah(s.totalValue))}</td><td></td></tr></tfoot>
    </table>
    ${signatures(lh, 'Penanggung jawab ruangan')}`;
  openPrintDocument(`KIR ${k.location.name}`, body, 'report');
}

export function printConditionRecap(r: ConditionRecap, logoUrl?: string | null): void {
  const line = (x: Omit<ConditionRecapRow, 'locationId'>) =>
    `<td class="num">${x.items}</td><td class="num">${x.quantity}</td><td class="num">${x.good}</td>
     <td class="num">${x.minorDamage}</td><td class="num">${x.majorDamage}</td>
     <td class="num">${escapeHtml(formatRupiah(x.totalValue))}</td>`;
  const rows = r.rows
    .map((x, i) => `<tr><td class="num">${i + 1}</td><td>${escapeHtml(x.name)}</td>${line(x)}</tr>`)
    .join('');
  const lh = currentLetterhead({ name: r.school.name, logoUrl });
  const body = `
    ${docHeaderHtml(lh, 'REKAP KONDISI BARANG', `Per ${formatDateId(new Date().toISOString().slice(0, 10))}`)}
    <table>
      <thead><tr><th class="num">No</th><th>Lokasi</th><th class="num">Jenis</th><th class="num">Unit</th>
        <th class="num">Baik</th><th class="num">Rusak ringan</th><th class="num">Rusak berat</th><th class="num">Nilai</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8" style="text-align:center;">Belum ada lokasi.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="2">TOTAL</td>${line({ ...r.totals, name: 'Total' })}</tr></tfoot>
    </table>
    ${signatures(lh, 'Pengelola inventaris')}`;
  openPrintDocument('Rekap Kondisi Inventaris', body, 'statement');
}
