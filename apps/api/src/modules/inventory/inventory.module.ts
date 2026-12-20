import { Module } from '@nestjs/common';
import { NumberSequencesModule } from '../finance/sequences/number-sequences.module.js';
import { InventoryController } from './items/inventory.controller.js';
import { InventoryImportController } from './import/inventory-import.controller.js';
import { InventoryImportService } from './import/inventory-import.service.js';
import { InventoryKirService } from './reports/inventory-kir.service.js';
import { InventoryReportsController } from './reports/inventory-reports.controller.js';
import { InventoryItemsService } from './items/inventory-items.service.js';
import { InventoryLocationsService } from './locations/inventory-locations.service.js';
import { InventoryReportsService } from './reports/inventory-reports.service.js';

@Module({
  imports: [NumberSequencesModule],
  controllers: [InventoryController, InventoryImportController, InventoryReportsController],
  providers: [
    InventoryItemsService,
    InventoryLocationsService,
    InventoryReportsService,
    InventoryImportService,
    InventoryKirService,
  ],
})
export class InventoryModule {}
