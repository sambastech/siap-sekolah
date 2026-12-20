import { Module } from '@nestjs/common';
import { CoreDashboardController } from './core-dashboard.controller.js';
import { CoreDashboardService } from './core-dashboard.service.js';

@Module({
  controllers: [CoreDashboardController],
  providers: [CoreDashboardService],
})
export class CoreDashboardModule {}
