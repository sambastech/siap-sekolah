import { Body, Controller, Get, Put, Query, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { HabitMonthQueryDto, SaveHabitEntryDto } from '../../habits/journals/dto/habits.dto.js';
import { HabitsService } from '../../habits/journals/habits.service.js';
import {
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal/habits')
export class PortalHabitsController {
  constructor(private readonly habits: HabitsService) {}

  @RequirePortalModule('habits')
  @Get()
  month(@CurrentStudent() student: StudentSessionContext, @Query() q: HabitMonthQueryDto) {
    return this.habits.portalMonth(student.schoolId, student.studentId, q.month);
  }

  @RequirePortalModule('habits')
  @Put()
  save(@CurrentStudent() student: StudentSessionContext, @Body() dto: SaveHabitEntryDto) {
    return this.habits.portalSave(student.schoolId, student.studentId, dto);
  }
}
