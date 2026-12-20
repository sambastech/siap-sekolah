import { Module } from '@nestjs/common';
import { PklJournalsModule } from './journals/journals.module.js';
import { PklPartnersModule } from './partners/partners.module.js';
import { PklPlacementsModule } from './placements/placements.module.js';

@Module({
  imports: [PklPartnersModule, PklPlacementsModule, PklJournalsModule],
  exports: [PklJournalsModule],
})
export class PklModule {}
