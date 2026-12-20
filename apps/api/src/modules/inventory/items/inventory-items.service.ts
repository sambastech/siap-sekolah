import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { schoolTimezone, userNames } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import { parseYmd, ymd, ymdInZone } from '../../../common/utils/dates.js';
import { Prisma } from '../../../generated/prisma/client.js';
import type { InventoryLogType } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../../finance/sequences/number-sequence.service.js';
import { moneyStr } from '../../finance/shared/money.js';
import type { DisposeItemDto, ItemDto, ListItemsQueryDto } from '../shared/dto/inventory.dto.js';
import { CONDITION_LABEL } from '../shared/inventory-labels.js';

export const itemInclude = {
  location: { select: { id: true, name: true } },
} satisfies Prisma.InventoryItemInclude;

export type ItemRow = Prisma.InventoryItemGetPayload<{ include: typeof itemInclude }>;

export function toItemView(r: ItemRow) {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    category: r.category,
    location: r.location,
    quantity: r.quantity,
    unit: r.unit,
    condition: r.condition,
    acquiredAt: r.acquiredAt ? ymd(r.acquiredAt) : null,
    acquisitionCost: r.acquisitionCost ? moneyStr(r.acquisitionCost) : null,
    fundingSource: r.fundingSource,
    note: r.note,
    status: r.status,
    disposedAt: r.disposedAt?.toISOString() ?? null,
    disposalReason: r.disposalReason,
  };
}

export function itemWhere(schoolId: string, q: ListItemsQueryDto): Prisma.InventoryItemWhereInput {
  const search = q.search?.trim();
  const status = q.status ?? 'ACTIVE';
  return {
    schoolId,
    ...(status !== 'ALL' ? { status } : {}),
    ...(q.locationId ? { locationId: q.locationId } : {}),
    ...(q.category ? { category: q.category } : {}),
    ...(q.condition ? { condition: q.condition } : {}),
    ...(search
      ? {
          OR: [
            { code: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
            { category: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}

const textOrNull = (v: string | undefined | null) => (v?.trim() ? v.trim() : null);

@Injectable()
export class InventoryItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
  ) {}

  async list(access: Access, q: ListItemsQueryDto) {
    const where = itemWhere(access.schoolId, q);
    const [rows, total, categories] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        where,
        include: itemInclude,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.inventoryItem.count({ where }),
      this.prisma.inventoryItem.findMany({
        where: { schoolId: access.schoolId, category: { not: null } },
        distinct: ['category'],
        select: { category: true },
        orderBy: { category: 'asc' },
      }),
    ]);
    return {
      ...paginated(rows.map(toItemView), total, q),
      categories: categories.map((c) => c.category!),
    };
  }

  private async find(schoolId: string, id: string) {
    const row = await this.prisma.inventoryItem.findFirst({
      where: { id, schoolId },
      include: itemInclude,
    });
    if (!row) throw new NotFoundException('Barang tidak ditemukan');
    return row;
  }

  async detail(access: Access, id: string) {
    const row = await this.find(access.schoolId, id);
    const logs = await this.prisma.inventoryItemLog.findMany({
      where: { schoolId: access.schoolId, itemId: id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    const names = await userNames(
      this.prisma,
      logs.map((l) => l.createdById),
    );
    return {
      ...toItemView(row),
      logs: logs.map((l) => ({
        id: l.id,
        type: l.type,
        fromValue: l.fromValue,
        toValue: l.toValue,
        note: l.note,
        createdAt: l.createdAt.toISOString(),
        createdBy: names.get(l.createdById) ?? null,
      })),
    };
  }

  private async resolveLocation(schoolId: string, locationId: string | null | undefined) {
    if (!locationId) return null;
    const loc = await this.prisma.inventoryLocation.findFirst({
      where: { id: locationId, schoolId },
      select: { id: true, name: true },
    });
    if (!loc) throw new NotFoundException('Lokasi tidak ditemukan');
    return loc;
  }

  private data(dto: ItemDto, locationId: string | null) {
    return {
      name: dto.name.trim(),
      category: textOrNull(dto.category),
      locationId,
      quantity: dto.quantity,
      unit: textOrNull(dto.unit) ?? 'unit',
      condition: dto.condition,
      acquiredAt: dto.acquiredAt ? parseYmd(dto.acquiredAt) : null,
      acquisitionCost: dto.acquisitionCost ? new Prisma.Decimal(dto.acquisitionCost) : null,
      fundingSource: textOrNull(dto.fundingSource),
      note: textOrNull(dto.note),
    };
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Kode barang sudah dipakai');
    }
    throw e;
  }

  async create(access: Access, dto: ItemDto) {
    const schoolId = access.schoolId;
    const location = await this.resolveLocation(schoolId, dto.locationId);
    const tz = await schoolTimezone(this.prisma, schoolId);
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        let code = textOrNull(dto.code);
        if (!code) {
          const year = ymdInZone(new Date(), tz).slice(0, 4);
          const seq = await this.sequences.next(tx, schoolId, 'inventory', year);
          code = formatSequenceNumber('INV-{YYYY}-{0001}', { year: Number(year), month: 1, seq });
        }
        const created = await tx.inventoryItem.create({
          data: { schoolId, code, ...this.data(dto, location?.id ?? null) },
          include: itemInclude,
        });
        await tx.inventoryItemLog.create({
          data: {
            schoolId,
            itemId: created.id,
            type: 'CREATE',
            toValue: `${created.quantity} ${created.unit} · ${CONDITION_LABEL[created.condition]}`,
            note: textOrNull(dto.changeNote),
            createdById: access.userId,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'inventory.item.create',
          entity: 'inventory_item',
          entityId: created.id,
          after: toItemView(created),
        });
        return created;
      });
      return toItemView(row);
    } catch (e) {
      this.conflict(e);
    }
  }

  async update(access: Access, id: string, dto: ItemDto) {
    const schoolId = access.schoolId;
    const before = await this.find(schoolId, id);
    if (before.status === 'DISPOSED') {
      throw new BadRequestException('Barang yang sudah dihapus tidak bisa diubah');
    }
    const location = await this.resolveLocation(schoolId, dto.locationId);
    const note = textOrNull(dto.changeNote);
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.inventoryItem.update({
          where: { id: before.id },
          data: {
            code: textOrNull(dto.code) ?? before.code,
            ...this.data(dto, location?.id ?? null),
          },
          include: itemInclude,
        });
        const logs: { type: InventoryLogType; fromValue: string | null; toValue: string | null }[] =
          [];
        if (before.locationId !== updated.locationId) {
          logs.push({
            type: 'MOVE',
            fromValue: before.location?.name ?? 'Tanpa lokasi',
            toValue: updated.location?.name ?? 'Tanpa lokasi',
          });
        }
        if (before.condition !== updated.condition) {
          logs.push({
            type: 'CONDITION',
            fromValue: CONDITION_LABEL[before.condition],
            toValue: CONDITION_LABEL[updated.condition],
          });
        }
        if (before.quantity !== updated.quantity) {
          logs.push({
            type: 'UPDATE',
            fromValue: `${before.quantity} ${before.unit}`,
            toValue: `${updated.quantity} ${updated.unit}`,
          });
        }
        if (logs.length === 0) logs.push({ type: 'UPDATE', fromValue: null, toValue: null });
        await tx.inventoryItemLog.createMany({
          data: logs.map((l) => ({ ...l, schoolId, itemId: id, note, createdById: access.userId })),
        });
        await this.audit.logAccess(tx, access, {
          action: 'inventory.item.update',
          entity: 'inventory_item',
          entityId: id,
          before: toItemView(before),
          after: toItemView(updated),
        });
        return updated;
      });
      return toItemView(row);
    } catch (e) {
      this.conflict(e);
    }
  }

  async dispose(access: Access, id: string, dto: DisposeItemDto) {
    const schoolId = access.schoolId;
    await this.find(schoolId, id);
    const row = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.inventoryItem.updateMany({
        where: { id, schoolId, status: 'ACTIVE' },
        data: { status: 'DISPOSED', disposedAt: new Date(), disposalReason: dto.reason.trim() },
      });
      if (count === 0) throw new BadRequestException('Barang sudah dihapus sebelumnya');
      await tx.inventoryItemLog.create({
        data: {
          schoolId,
          itemId: id,
          type: 'DISPOSE',
          note: dto.reason.trim(),
          createdById: access.userId,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'inventory.item.dispose',
        entity: 'inventory_item',
        entityId: id,
        before: { status: 'ACTIVE' },
        after: { status: 'DISPOSED', reason: dto.reason.trim() },
      });
      return tx.inventoryItem.findUniqueOrThrow({ where: { id }, include: itemInclude });
    });
    return toItemView(row);
  }
}
