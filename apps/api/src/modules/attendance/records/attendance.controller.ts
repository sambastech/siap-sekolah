import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  AttendanceService,
  type AttendanceClassroomList,
  type AttendanceDayView,
} from './attendance.service.js';
import {
  ListAttendanceClassroomsQueryDto,
  SaveAttendanceDayDto,
} from './dto/attendance-record.dto.js';

@RequireModule('attendance')
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly service: AttendanceService) {}

  @RequirePermission('attendance.record.read')
  @Get('classrooms')
  classrooms(
    @Query() q: ListAttendanceClassroomsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<AttendanceClassroomList> {
    return this.service.listClassrooms(access, q.date);
  }

  @RequirePermission('attendance.record.read')
  @Get('classrooms/:id/days/:date')
  day(
    @UuidParam() id: string,
    @Param('date') date: string,
    @CurrentAccess() access: Access,
  ): Promise<AttendanceDayView> {
    return this.service.getDay(access, id, date);
  }

  @RequirePermission('attendance.record.write')
  @Put('classrooms/:id/days/:date')
  saveDay(
    @UuidParam() id: string,
    @Param('date') date: string,
    @Body() dto: SaveAttendanceDayDto,
    @CurrentAccess() access: Access,
  ): Promise<AttendanceDayView> {
    return this.service.saveDay(access, id, date, dto);
  }
}
