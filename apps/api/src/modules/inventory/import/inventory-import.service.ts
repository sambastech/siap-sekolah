import { Injectable } from '@nestjs/common';
import {
  buildImportTemplate,
  cell,
  lowerKey,
  parseIntCell,
  runExcelImport,
  type ExcelImportResult,
} from '../../../common/excel/excel-import.js';
import { schoolTimezone } from '../../../common/module-config/module-config.js';
import { parseYmd, YMD_RE, ymdInZone } from '../../../common/utils/dates.js';
import { Prisma } from '../../../generated/prisma/client.js';
import type { InventoryCondition } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../../finance/sequences/number-sequence.service.js';
import { CONDITION_LABEL } from '../shared/inventory-labels.js';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

const CONDITIONS: Record<string, InventoryCondition> = {
  baik: 'GOOD',
  good: 'GOOD',
  'rusak ringan': 'MINOR_DAMAGE',
  rusak_ringan: 'MINOR_DAMAGE',
  minor_damage: 'MINOR_DAMAGE',
  'rusak berat': 'MAJOR_DAMAGE',
  rusak_berat: 'MAJOR_DAMAGE',
  major_damage: 'MAJOR_DAMAGE',
};

interface ItemRow {
  code: string | null;
  name: string;
  category: string | null;
  location: string | null;
  quantity: number;
  unit: string;
  condition: InventoryCondition;
  acquiredAt: Date | null;
  acquisitionCost: Prisma.Decimal | null;
  fundingSource: string | null;
  note: string | null;
}

const opt = (v: string, max: number, label: string, errs: string[]) => {
  if (v.length > max) errs.push(`${label} maksimal ${max} karakter`);
  return v || null;
};

@Injectable()
export class InventoryImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
  ) {}

  template(): Promise<Buffer> {
    return buildImportTemplate(
      'Barang',
      [
        { header: 'kode', key: 'kode', width: 16 },
        { header: 'nama', key: 'nama', width: 28 },
        { header: 'kategori', key: 'kategori', width: 16 },
        { header: 'lokasi', key: 'lokasi', width: 18 },
        { header: 'jumlah', key: 'jumlah' },
        { header: 'satuan', key: 'satuan' },
        { header: 'kondisi', key: 'kondisi', width: 16 },
        { header: 'tanggal_perolehan', key: 'tanggal_perolehan', width: 18 },
        { header: 'harga_perolehan', key: 'harga_perolehan', width: 18 },
        { header: 'sumber_dana', key: 'sumber_dana', width: 16 },
        { header: 'catatan', key: 'catatan', width: 24 },
      ],
      [
        {
          kode: '',
          nama: 'Proyektor',
          kategori: 'Elektronik',
          lokasi: 'Lab Komputer',
          jumlah: 2,
          satuan: 'unit',
          kondisi: 'Baik',
          tanggal_perolehan: '2025-07-15',
          harga_perolehan: '4500000',
          sumber_dana: 'BOS',
          catatan: 'Kode dikosongkan = dibuat otomatis',
        },
      ],
    );
  }

  async import(access: Access, buffer: Buffer, dryRun: boolean): Promise<ExcelImportResult> {
    const schoolId = access.schoolId;
    const existing = await this.prisma.inventoryItem.findMany({
      where: { schoolId },
      select: { code: true },
    });
    const taken = new Set(existing.map((i) => lowerKey(i.code)));
    const seen = new Set<string>();
    return runExcelImport<ItemRow>({
      buffer,
      dryRun,
      parse: (v) => {
        const errs: string[] = [];
        const code = cell(v, 'kode', 'code');
        if (code) {
          if (code.length > 40) errs.push('Kode maksimal 40 karakter');
          else if (taken.has(lowerKey(code))) errs.push(`Kode "${code}" sudah terdaftar`);
          else if (seen.has(lowerKey(code))) errs.push(`Kode "${code}" duplikat di dalam file`);
        }
        const name = cell(v, 'nama', 'name');
        if (!name) errs.push('Nama barang wajib diisi');
        const qtyRaw = cell(v, 'jumlah', 'quantity');
        const quantity = qtyRaw ? parseIntCell(qtyRaw, 1, 100_000) : 1;
        if (quantity === null) errs.push('Jumlah harus angka 1–100000');
        const condRaw = lowerKey(cell(v, 'kondisi', 'condition') || 'baik');
        const condition = CONDITIONS[condRaw];
        if (!condition) errs.push('Kondisi harus Baik, Rusak ringan, atau Rusak berat');
        const dateRaw = cell(v, 'tanggal_perolehan', 'tanggal');
        if (dateRaw && !YMD_RE.test(dateRaw)) errs.push('Tanggal perolehan harus YYYY-MM-DD');
        const costRaw = cell(v, 'harga_perolehan', 'harga').replace(/[.,](?=\d{3}\b)/g, '');
        if (costRaw && !MONEY_RE.test(costRaw)) errs.push('Harga perolehan harus angka');
        const row: ItemRow = {
          code: code || null,
          name: opt(name, 150, 'Nama', errs) ?? '',
          category: opt(cell(v, 'kategori', 'category'), 80, 'Kategori', errs),
          location: opt(cell(v, 'lokasi', 'location'), 100, 'Lokasi', errs),
          quantity: quantity ?? 1,
          unit: opt(cell(v, 'satuan', 'unit'), 20, 'Satuan', errs) ?? 'unit',
          condition: condition ?? 'GOOD',
          acquiredAt: dateRaw && YMD_RE.test(dateRaw) ? parseYmd(dateRaw) : null,
          acquisitionCost: costRaw && MONEY_RE.test(costRaw) ? new Prisma.Decimal(costRaw) : null,
          fundingSource: opt(cell(v, 'sumber_dana'), 80, 'Sumber dana', errs),
          note: opt(cell(v, 'catatan', 'note'), 500, 'Catatan', errs),
        };
        if (errs.length) return { errors: errs };
        if (code) seen.add(lowerKey(code));
        return { value: row };
      },
      persist: (rows) => this.persist(access, rows),
    });
  }

  private async persist(access: Access, rows: ItemRow[]) {
    const schoolId = access.schoolId;
    const tz = await schoolTimezone(this.prisma, schoolId);
    const year = ymdInZone(new Date(), tz).slice(0, 4);
    await this.prisma.$transaction(
      async (tx) => {
        const locations = await tx.inventoryLocation.findMany({
          where: { schoolId },
          select: { id: true, name: true },
        });
        const byName = new Map(locations.map((l) => [lowerKey(l.name), l.id]));
        for (const r of rows) {
          let locationId: string | null = null;
          if (r.location) {
            locationId = byName.get(lowerKey(r.location)) ?? null;
            if (!locationId) {
              const created = await tx.inventoryLocation.create({
                data: { schoolId, name: r.location },
                select: { id: true },
              });
              locationId = created.id;
              byName.set(lowerKey(r.location), locationId);
            }
          }
          let code = r.code;
          if (!code) {
            const seq = await this.sequences.next(tx, schoolId, 'inventory', year);
            code = formatSequenceNumber('INV-{YYYY}-{0001}', { year: Number(year), month: 1, seq });
          }
          const item = await tx.inventoryItem.create({
            data: {
              schoolId,
              code,
              locationId,
              name: r.name,
              category: r.category,
              quantity: r.quantity,
              unit: r.unit,
              condition: r.condition,
              acquiredAt: r.acquiredAt,
              acquisitionCost: r.acquisitionCost,
              fundingSource: r.fundingSource,
              note: r.note,
            },
            select: { id: true },
          });
          await tx.inventoryItemLog.create({
            data: {
              schoolId,
              itemId: item.id,
              type: 'CREATE',
              toValue: `${r.quantity} ${r.unit} · ${CONDITION_LABEL[r.condition]}`,
              note: 'Impor Excel',
              createdById: access.userId,
            },
          });
        }
        await this.audit.logAccess(tx, access, {
          action: 'inventory.item.import',
          entity: 'inventory_item',
          entityId: schoolId,
          after: { importedCount: rows.length },
        });
      },
      { timeout: 120_000 },
    );
  }
}
