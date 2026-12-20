import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import {
  SaveStaffDayDto,
  StaffDayQueryDto,
  StaffMonthQueryDto,
} from './dto/staff-attendance.dto.js';
import { StaffAttendanceService } from './staff-attendance.service.js';

@RequireModule('hris')
@Controller('hris/attendance')
export class StaffAttendanceController {
  constructor(private readonly attendance: StaffAttendanceService) {}

  @RequirePermission('hris.attendance.read')
  @Get('day')
  day(@CurrentAccess() access: Access, @Query() q: StaffDayQueryDto) {
    return this.attendance.day(access, q.date);
  }

  @RequirePermission('hris.attendance.manage')
  @Put('day')
  saveDay(@CurrentAccess() access: Access, @Body() dto: SaveStaffDayDto) {
    return this.attendance.saveDay(access, dto);
  }

  @RequirePermission('hris.attendance.read')
  @Get('recap')
  recap(@CurrentAccess() access: Access, @Query() q: StaffMonthQueryDto) {
    return this.attendance.recap(access, q.month);
  }
}
