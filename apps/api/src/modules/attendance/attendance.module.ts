import { Module } from '@nestjs/common';
import { HolidaysModule } from './holidays/holidays.module.js';
import { AttendanceRecordsModule } from './records/attendance-records.module.js';
import { AttendanceReportsModule } from './reports/attendance-reports.module.js';
import { AttendanceSettingsModule } from './settings/attendance-settings.module.js';

@Module({
  imports: [
    AttendanceSettingsModule,
    AttendanceRecordsModule,
    HolidaysModule,
    AttendanceReportsModule,
  ],
  exports: [AttendanceSettingsModule],
})
export class AttendanceModule {}
