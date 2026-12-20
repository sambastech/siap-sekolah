import { Module } from '@nestjs/common';
import { AttendanceSettingsModule } from '../settings/attendance-settings.module.js';
import { AttendanceController } from './attendance.controller.js';
import { AttendanceService } from './attendance.service.js';

@Module({
  imports: [AttendanceSettingsModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceRecordsModule {}
