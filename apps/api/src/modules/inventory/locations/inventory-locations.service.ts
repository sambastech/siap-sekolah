import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { LocationDto } from '../shared/dto/inventory.dto.js';

@Injectable()
export class InventoryLocationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access) {
    const rows = await this.prisma.inventoryLocation.findMany({
      where: { schoolId: access.schoolId },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { items: { where: { status: 'ACTIVE' } } } } },
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      itemCount: r._count.items,
    }));
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Nama lokasi sudah dipakai');
    }
    throw e;
  }

  async create(access: Access, dto: LocationDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.inventoryLocation.create({
          data: {
            schoolId: access.schoolId,
            name: dto.name.trim(),
            description: dto.description?.trim() || null,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'inventory.location.create',
          entity: 'inventory_location',
          entityId: row.id,
          after: { name: row.name },
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  private async find(schoolId: string, id: string) {
    const row = await this.prisma.inventoryLocation.findFirst({ where: { id, schoolId } });
    if (!row) throw new NotFoundException('Lokasi tidak ditemukan');
    return row;
  }

  async update(access: Access, id: string, dto: LocationDto) {
    const before = await this.find(access.schoolId, id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.inventoryLocation.update({
          where: { id: before.id },
          data: { name: dto.name.trim(), description: dto.description?.trim() || null },
        });
        await this.audit.logAccess(tx, access, {
          action: 'inventory.location.update',
          entity: 'inventory_location',
          entityId: id,
          before: { name: before.name },
          after: { name: row.name },
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async remove(access: Access, id: string) {
    const before = await this.find(access.schoolId, id);
    const used = await this.prisma.inventoryItem.count({
      where: { schoolId: access.schoolId, locationId: id },
    });
    if (used > 0) {
      throw new BadRequestException('Lokasi masih dipakai barang. Pindahkan barangnya dulu.');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.inventoryLocation.delete({ where: { id: before.id } });
      await this.audit.logAccess(tx, access, {
        action: 'inventory.location.delete',
        entity: 'inventory_location',
        entityId: id,
        before: { name: before.name },
      });
    });
    return { ok: true };
  }
}
