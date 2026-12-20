import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { CreateSafetyReportDto } from '../../safety/reports/dto/safety.dto.js';
import { SafetyReportsService } from '../../safety/reports/safety-reports.service.js';
import {
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal/safety')
export class PortalSafetyController {
  constructor(private readonly reports: SafetyReportsService) {}

  @RequirePortalModule('safety')
  @Get()
  async mine(@CurrentStudent() student: StudentSessionContext) {
    const [reports, cfg] = await Promise.all([
      this.reports.mine(student.schoolId, { studentId: student.studentId }),
      this.reports.config(student.schoolId),
    ]);
    return { reports, pokjaContact: cfg.pokjaContact };
  }

  @RequirePortalModule('safety')
  @Post()
  create(@CurrentStudent() student: StudentSessionContext, @Body() dto: CreateSafetyReportDto) {
    return this.reports.create(student.schoolId, { studentId: student.studentId }, dto);
  }
}
