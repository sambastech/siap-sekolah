import { Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { moneyStr, ZERO } from '../../finance/shared/money.js';
import { CONDITION_LABEL } from '../shared/inventory-labels.js';
import { itemInclude, toItemView } from '../items/inventory-items.service.js';

const NUM_FMT_IDR = '#,##0';

interface ConditionCount {
  good: number;
  minorDamage: number;
  majorDamage: number;
}

export interface ConditionRecapRow extends ConditionCount {
  locationId: string | null;
  name: string;
  items: number;
  quantity: number;
  totalValue: string;
}

interface RecapRaw {
  location_id: string | null;
  items: bigint;
  quantity: bigint | null;
  good: bigint | null;
  minor: bigint | null;
  major: bigint | null;
  total_value: Prisma.Decimal | null;
}

const recapRow = (r: RecapRaw, name: string): ConditionRecapRow => ({
  locationId: r.location_id,
  name,
  items: Number(r.items),
  quantity: Number(r.quantity ?? 0),
  good: Number(r.good ?? 0),
  minorDamage: Number(r.minor ?? 0),
  majorDamage: Number(r.major ?? 0),
  totalValue: moneyStr(r.total_value ?? ZERO),
});

@Injectable()
export class InventoryKirService {
  constructor(private readonly prisma: PrismaService) {}

  async kir(access: Access, locationId: string) {
    const schoolId = access.schoolId;
    const [school, location, rows] = await Promise.all([
      this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { name: true } }),
      this.prisma.inventoryLocation.findFirst({
        where: { id: locationId, schoolId },
        select: { id: true, name: true, description: true },
      }),
      this.prisma.inventoryItem.findMany({
        where: { schoolId, locationId, status: 'ACTIVE' },
        include: itemInclude,
        orderBy: [{ code: 'asc' }, { id: 'asc' }],
        take: 5000,
      }),
    ]);
    if (!location) throw new NotFoundException('Lokasi tidak ditemukan');
    const items = rows.map(toItemView);
    const qty = (c: keyof typeof CONDITION_LABEL) =>
      rows.filter((r) => r.condition === c).reduce((s, r) => s + r.quantity, 0);
    const totalValue = rows.reduce(
      (s, r) => (r.acquisitionCost ? s.add(r.acquisitionCost.mul(r.quantity)) : s),
      ZERO,
    );
    return {
      school,
      location,
      items,
      summary: {
        items: rows.length,
        quantity: rows.reduce((s, r) => s + r.quantity, 0),
        good: qty('GOOD'),
        minorDamage: qty('MINOR_DAMAGE'),
        majorDamage: qty('MAJOR_DAMAGE'),
        totalValue: moneyStr(totalValue),
      },
    };
  }

  async conditionRecap(access: Access) {
    const schoolId = access.schoolId;
    const [school, locations, raw] = await Promise.all([
      this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { name: true } }),
      this.prisma.inventoryLocation.findMany({
        where: { schoolId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.$queryRaw<RecapRaw[]>`
        SELECT location_id,
          COUNT(*) AS items,
          SUM(quantity) AS quantity,
          SUM(quantity) FILTER (WHERE condition = 'GOOD') AS good,
          SUM(quantity) FILTER (WHERE condition = 'MINOR_DAMAGE') AS minor,
          SUM(quantity) FILTER (WHERE condition = 'MAJOR_DAMAGE') AS major,
          SUM(acquisition_cost * quantity) AS total_value
        FROM inventory_items
        WHERE school_id = ${schoolId}::uuid AND status = 'ACTIVE'
        GROUP BY location_id`,
    ]);
    const byId = new Map(raw.map((r) => [r.location_id, r]));
    const empty = (id: string | null): RecapRaw => ({
      location_id: id,
      items: 0n,
      quantity: null,
      good: null,
      minor: null,
      major: null,
      total_value: null,
    });
    const rows = locations.map((l) => recapRow(byId.get(l.id) ?? empty(l.id), l.name));
    const unassigned = byId.get(null);
    if (unassigned) rows.push(recapRow(unassigned, 'Tanpa lokasi'));
    const sum = (k: 'items' | 'quantity' | 'good' | 'minorDamage' | 'majorDamage') =>
      rows.reduce((s, r) => s + r[k], 0);
    return {
      school,
      rows,
      totals: {
        items: sum('items'),
        quantity: sum('quantity'),
        good: sum('good'),
        minorDamage: sum('minorDamage'),
        majorDamage: sum('majorDamage'),
        totalValue: moneyStr(rows.reduce((s, r) => s.add(r.totalValue), ZERO)),
      },
    };
  }

  async kirExcel(access: Access, locationId: string): Promise<{ buffer: Buffer; name: string }> {
    const k = await this.kir(access, locationId);
    const buffer = await buildWorkbookBuffer([
      {
        name: 'KIR',
        columns: [
          { header: 'No', key: 'no', width: 6 },
          { header: 'Kode', key: 'code', width: 18 },
          { header: 'Nama barang', key: 'name', width: 32 },
          { header: 'Kategori', key: 'category', width: 18 },
          { header: 'Tgl perolehan', key: 'acquiredAt', width: 14 },
          { header: 'Sumber dana', key: 'fundingSource', width: 16 },
          { header: 'Jumlah', key: 'quantity', width: 10 },
          { header: 'Satuan', key: 'unit', width: 10 },
          { header: 'Kondisi', key: 'condition', width: 14 },
          { header: 'Harga satuan (Rp)', key: 'cost', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Nilai (Rp)', key: 'value', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Keterangan', key: 'note', width: 28 },
        ],
        rows: k.items.map((v, i) => {
          const cost = v.acquisitionCost ? Number(v.acquisitionCost) : null;
          return {
            no: i + 1,
            code: v.code,
            name: v.name,
            category: v.category ?? '',
            acquiredAt: v.acquiredAt ?? '',
            fundingSource: v.fundingSource ?? '',
            quantity: v.quantity,
            unit: v.unit,
            condition: CONDITION_LABEL[v.condition],
            cost: cost ?? '',
            value: cost === null ? '' : cost * v.quantity,
            note: v.note ?? '',
          };
        }),
      },
      {
        name: 'Info',
        columns: [
          { header: 'Keterangan', key: 'k', width: 22 },
          { header: 'Nilai', key: 'v', width: 40 },
        ],
        rows: [
          { k: 'Sekolah', v: k.school.name },
          { k: 'Ruangan', v: k.location.name },
          { k: 'Jumlah jenis barang', v: k.summary.items },
          { k: 'Jumlah unit', v: k.summary.quantity },
          { k: 'Baik', v: k.summary.good },
          { k: 'Rusak ringan', v: k.summary.minorDamage },
          { k: 'Rusak berat', v: k.summary.majorDamage },
          { k: 'Total nilai (Rp)', v: Number(k.summary.totalValue) },
        ],
      },
    ]);
    return { buffer, name: k.location.name };
  }

  async conditionRecapExcel(access: Access): Promise<Buffer> {
    const r = await this.conditionRecap(access);
    const toRow = (x: Omit<ConditionRecapRow, 'locationId'>) => ({
      name: x.name,
      items: x.items,
      quantity: x.quantity,
      good: x.good,
      minor: x.minorDamage,
      major: x.majorDamage,
      value: Number(x.totalValue),
    });
    return buildWorkbookBuffer([
      {
        name: 'Rekap Kondisi',
        columns: [
          { header: 'Lokasi', key: 'name', width: 24 },
          { header: 'Jenis barang', key: 'items', width: 14 },
          { header: 'Jumlah unit', key: 'quantity', width: 14 },
          { header: 'Baik', key: 'good', width: 10 },
          { header: 'Rusak ringan', key: 'minor', width: 14 },
          { header: 'Rusak berat', key: 'major', width: 14 },
          { header: 'Nilai (Rp)', key: 'value', width: 18, numFmt: NUM_FMT_IDR },
        ],
        rows: [...r.rows.map(toRow), toRow({ ...r.totals, name: 'Total' })],
      },
    ]);
  }
}
