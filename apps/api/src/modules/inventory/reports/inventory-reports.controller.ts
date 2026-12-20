import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { IsUUID } from 'class-validator';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { slugify } from '../../../common/utils/slug.js';
import type { Access } from '../../access/permissions/access.js';
import { InventoryKirService } from './inventory-kir.service.js';

class KirQueryDto {
  @IsUUID('all', { message: 'Lokasi tidak valid' })
  locationId!: string;
}

@RequireModule('inventory')
@Controller('inventory/reports')
export class InventoryReportsController {
  constructor(private readonly kir: InventoryKirService) {}

  @RequirePermission('inventory.item.read')
  @Get('kir')
  roomCard(@CurrentAccess() access: Access, @Query() q: KirQueryDto) {
    return this.kir.kir(access, q.locationId);
  }

  @RequirePermission('inventory.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('kir/export')
  async roomCardExport(
    @CurrentAccess() access: Access,
    @Query() q: KirQueryDto,
  ): Promise<StreamableFile> {
    const { buffer, name } = await this.kir.kirExcel(access, q.locationId);
    return excelStream(buffer, `kir-${slugify(name) || 'ruangan'}.xlsx`);
  }

  @RequirePermission('inventory.item.read')
  @Get('conditions')
  conditions(@CurrentAccess() access: Access) {
    return this.kir.conditionRecap(access);
  }

  @RequirePermission('inventory.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('conditions/export')
  async conditionsExport(@CurrentAccess() access: Access): Promise<StreamableFile> {
    return excelStream(await this.kir.conditionRecapExcel(access), 'rekap-kondisi-inventaris.xlsx');
  }
}
