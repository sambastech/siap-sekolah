import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { HabitClassQueryDto, HabitCommentDto, HabitMonthQueryDto } from './dto/habits.dto.js';
import { HabitsService } from './habits.service.js';

@RequireModule('habits')
@Controller('habits')
export class HabitsController {
  constructor(private readonly habits: HabitsService) {}

  @RequirePermission('habits.journal.read')
  @Get('options')
  options(@CurrentAccess() access: Access) {
    return this.habits.options(access);
  }

  @RequirePermission('habits.journal.read')
  @Get('recap')
  recap(@CurrentAccess() access: Access, @Query() q: HabitClassQueryDto) {
    return this.habits.recap(access, q.classroomId, q.month);
  }

  @RequirePermission('habits.journal.read')
  @Get('students/:id')
  student(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Query() q: HabitMonthQueryDto,
  ) {
    return this.habits.studentMonth(access, id, q.month);
  }

  @RequirePermission('habits.journal.comment')
  @Put('entries/:id/comment')
  comment(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: HabitCommentDto) {
    return this.habits.comment(access, id, dto);
  }
}
