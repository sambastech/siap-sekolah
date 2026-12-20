import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { moneyStr, ZERO } from '../../finance/shared/money.js';
import type { ListItemsQueryDto } from '../shared/dto/inventory.dto.js';
import { CONDITION_LABEL } from '../shared/inventory-labels.js';
import { itemInclude, itemWhere, toItemView } from '../items/inventory-items.service.js';

@Injectable()
export class InventoryReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(access: Access) {
    const schoolId = access.schoolId;
    const active = { schoolId, status: 'ACTIVE' as const };
    const [totals, byCondition, byLocation, locations, damaged] = await Promise.all([
      this.prisma.inventoryItem.aggregate({
        where: active,
        _count: { _all: true },
        _sum: { quantity: true },
      }),
      this.prisma.inventoryItem.groupBy({
        by: ['condition'],
        where: active,
        _count: { _all: true },
        _sum: { quantity: true },
      }),
      this.prisma.inventoryItem.groupBy({
        by: ['locationId'],
        where: active,
        _count: { _all: true },
        _sum: { quantity: true },
      }),
      this.prisma.inventoryLocation.findMany({
        where: { schoolId },
        select: { id: true, name: true },
      }),
      this.prisma.inventoryItem.findMany({
        where: { ...active, condition: { not: 'GOOD' } },
        include: itemInclude,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        take: 10,
      }),
    ]);
    const value = await this.prisma.$queryRaw<{ total: Prisma.Decimal | null }[]>`
      SELECT SUM(acquisition_cost * quantity) AS total FROM inventory_items
      WHERE school_id = ${schoolId}::uuid AND status = 'ACTIVE'`;
    const locName = new Map(locations.map((l) => [l.id, l.name]));
    return {
      items: totals._count._all,
      quantity: totals._sum.quantity ?? 0,
      totalValue: moneyStr(value[0]?.total ?? ZERO),
      byCondition: (['GOOD', 'MINOR_DAMAGE', 'MAJOR_DAMAGE'] as const).map((c) => {
        const g = byCondition.find((b) => b.condition === c);
        return { condition: c, items: g?._count._all ?? 0, quantity: g?._sum.quantity ?? 0 };
      }),
      byLocation: byLocation
        .map((g) => ({
          locationId: g.locationId,
          name: g.locationId ? (locName.get(g.locationId) ?? '—') : 'Tanpa lokasi',
          items: g._count._all,
          quantity: g._sum.quantity ?? 0,
        }))
        .sort((a, b) => b.items - a.items),
      damaged: damaged.map(toItemView),
    };
  }

  async export(access: Access, q: ListItemsQueryDto): Promise<Buffer> {
    const rows = await this.prisma.inventoryItem.findMany({
      where: itemWhere(access.schoolId, q),
      include: itemInclude,
      orderBy: [{ code: 'asc' }, { id: 'asc' }],
      take: 50_000,
    });
    return buildWorkbookBuffer([
      {
        name: 'Inventaris',
        columns: [
          { header: 'Kode', key: 'code', width: 18 },
          { header: 'Nama barang', key: 'name', width: 32 },
          { header: 'Kategori', key: 'category', width: 18 },
          { header: 'Lokasi', key: 'location', width: 20 },
          { header: 'Jumlah', key: 'quantity', width: 10 },
          { header: 'Satuan', key: 'unit', width: 10 },
          { header: 'Kondisi', key: 'condition', width: 14 },
          { header: 'Tgl perolehan', key: 'acquiredAt', width: 14 },
          { header: 'Harga satuan', key: 'cost', width: 16, numFmt: '#,##0' },
          { header: 'Sumber dana', key: 'fundingSource', width: 16 },
          { header: 'Status', key: 'status', width: 12 },
          { header: 'Alasan hapus', key: 'disposalReason', width: 28 },
        ],
        rows: rows.map((r) => {
          const v = toItemView(r);
          return {
            code: v.code,
            name: v.name,
            category: v.category ?? '',
            location: v.location?.name ?? '',
            quantity: v.quantity,
            unit: v.unit,
            condition: CONDITION_LABEL[v.condition],
            acquiredAt: v.acquiredAt ?? '',
            cost: v.acquisitionCost ? Number(v.acquisitionCost) : '',
            fundingSource: v.fundingSource ?? '',
            status: v.status === 'ACTIVE' ? 'Aktif' : 'Dihapus',
            disposalReason: v.disposalReason ?? '',
          };
        }),
      },
    ]);
  }
}
