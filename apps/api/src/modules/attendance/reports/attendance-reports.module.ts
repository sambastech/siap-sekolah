import { Module } from '@nestjs/common';
import { AttendanceRecordsModule } from '../records/attendance-records.module.js';
import { AttendanceSettingsModule } from '../settings/attendance-settings.module.js';
import { AttendanceReportsController } from './attendance-reports.controller.js';
import { AttendanceReportsService } from './attendance-reports.service.js';

@Module({
  imports: [AttendanceRecordsModule, AttendanceSettingsModule],
  controllers: [AttendanceReportsController],
  providers: [AttendanceReportsService],
})
export class AttendanceReportsModule {}
