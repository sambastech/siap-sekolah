import { Body, Controller, Delete, Get, HttpCode, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import type { HolidayView } from './holidays.service.js';
import { ListHolidaysQueryDto, CreateHolidayDto } from './dto/holiday.dto.js';
import { HolidaysService } from './holidays.service.js';

@RequireModule('attendance')
@Controller('attendance')
export class HolidaysController {
  constructor(private readonly service: HolidaysService) {}

  @RequirePermission('attendance.settings.manage')
  @Get('holidays')
  holidays(
    @Query() q: ListHolidaysQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<HolidayView[]> {
    return this.service.listHolidays(access, q);
  }

  @RequirePermission('attendance.settings.manage')
  @Post('holidays')
  createHoliday(
    @Body() dto: CreateHolidayDto,
    @CurrentAccess() access: Access,
  ): Promise<HolidayView[]> {
    return this.service.createHoliday(access, dto);
  }

  @RequirePermission('attendance.settings.manage')
  @Delete('holidays/:id')
  @HttpCode(204)
  deleteHoliday(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.service.deleteHoliday(access, id);
  }
}
