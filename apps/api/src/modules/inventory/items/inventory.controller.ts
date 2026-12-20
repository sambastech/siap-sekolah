import { Body, Controller, Delete, Get, Patch, Post, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { DisposeItemDto, ItemDto, ListItemsQueryDto, LocationDto } from '../shared/dto/inventory.dto.js';
import { InventoryItemsService } from './inventory-items.service.js';
import { InventoryLocationsService } from '../locations/inventory-locations.service.js';
import { InventoryReportsService } from '../reports/inventory-reports.service.js';

@RequireModule('inventory')
@Controller('inventory')
export class InventoryController {
  constructor(
    private readonly items: InventoryItemsService,
    private readonly locations: InventoryLocationsService,
    private readonly reports: InventoryReportsService,
  ) {}

  @RequirePermission('inventory.item.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access) {
    return this.reports.dashboard(access);
  }

  @RequirePermission('inventory.item.read')
  @Get('locations')
  listLocations(@CurrentAccess() access: Access) {
    return this.locations.list(access);
  }

  @RequirePermission('inventory.item.manage')
  @Post('locations')
  createLocation(@CurrentAccess() access: Access, @Body() dto: LocationDto) {
    return this.locations.create(access, dto);
  }

  @RequirePermission('inventory.item.manage')
  @Patch('locations/:id')
  updateLocation(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: LocationDto,
  ) {
    return this.locations.update(access, id, dto);
  }

  @RequirePermission('inventory.item.manage')
  @Delete('locations/:id')
  removeLocation(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.locations.remove(access, id);
  }

  @RequirePermission('inventory.item.read')
  @Get('items')
  listItems(@CurrentAccess() access: Access, @Query() q: ListItemsQueryDto) {
    return this.items.list(access, q);
  }

  @RequirePermission('inventory.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('items/export')
  async exportItems(
    @CurrentAccess() access: Access,
    @Query() q: ListItemsQueryDto,
  ): Promise<StreamableFile> {
    return excelStream(await this.reports.export(access, q), 'inventaris.xlsx');
  }

  @RequirePermission('inventory.item.read')
  @Get('items/:id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.items.detail(access, id);
  }

  @RequirePermission('inventory.item.manage')
  @Post('items')
  createItem(@CurrentAccess() access: Access, @Body() dto: ItemDto) {
    return this.items.create(access, dto);
  }

  @RequirePermission('inventory.item.manage')
  @Patch('items/:id')
  updateItem(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: ItemDto) {
    return this.items.update(access, id, dto);
  }

  @RequirePermission('inventory.item.dispose')
  @Post('items/:id/dispose')
  dispose(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: DisposeItemDto) {
    return this.items.dispose(access, id, dto);
  }
}
