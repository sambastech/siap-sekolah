import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { SavePortalPklJournalDto } from '../../pkl/journals/dto/journals.dto.js';
import { PklJournalsService } from '../../pkl/journals/journals.service.js';
import {
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal/pkl')
export class PortalPklController {
  constructor(private readonly journals: PklJournalsService) {}

  @RequirePortalModule('pkl')
  @Get()
  overview(@CurrentStudent() student: StudentSessionContext) {
    return this.journals.portalOverview(student.schoolId, student.studentId);
  }

  @RequirePortalModule('pkl')
  @Put('journals')
  saveJournal(@CurrentStudent() student: StudentSessionContext, @Body() dto: SavePortalPklJournalDto) {
    return this.journals.portalSaveJournal(student.schoolId, student.studentId, dto);
  }
}

