import { Module } from '@nestjs/common';
import { AttendanceConfigService } from './attendance-config.service.js';
import { AttendanceSettingsController } from './attendance-settings.controller.js';
import { AttendanceSettingsService } from './attendance-settings.service.js';

@Module({
  controllers: [AttendanceSettingsController],
  providers: [AttendanceConfigService, AttendanceSettingsService],
  exports: [AttendanceConfigService],
})
export class AttendanceSettingsModule {}
