import { Module } from '@nestjs/common';
import { PklJournalsController } from './journals.controller.js';
import { PklJournalsService } from './journals.service.js';

@Module({
  controllers: [PklJournalsController],
  providers: [PklJournalsService],
  exports: [PklJournalsService],
})
export class PklJournalsModule {}
