import { Module } from '@nestjs/common';
import { PklPlacementsController } from './placements.controller.js';
import { PklPlacementsService } from './placements.service.js';

@Module({
  controllers: [PklPlacementsController],
  providers: [PklPlacementsService],
})
export class PklPlacementsModule {}
