import { Body, Controller, ForbiddenException, Get, Post, Put, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { AlumniRequestsService } from '../../alumni/requests/alumni-requests.service.js';
import { AlumniService } from '../../alumni/graduates/alumni.service.js';
import { CreateAlumniRequestDto, SaveTracerDto } from '../../alumni/graduates/dto/alumni.dto.js';
import {
  AllowAlumni,
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@AllowAlumni()
@RequirePortalModule('alumni')
@Controller('portal/alumni')
export class PortalAlumniController {
  constructor(
    private readonly alumni: AlumniService,
    private readonly requests: AlumniRequestsService,
  ) {}

  @Get('tracer')
  tracer(@CurrentStudent() student: StudentSessionContext) {
    return this.alumni.portalTracer(student.schoolId, student.studentId);
  }

  @Put('tracer')
  saveTracer(@CurrentStudent() student: StudentSessionContext, @Body() dto: SaveTracerDto) {
    this.assertAlumni(student);
    return this.alumni.portalSaveTracer(student.schoolId, student.studentId, dto);
  }

  @Get('requests')
  mine(@CurrentStudent() student: StudentSessionContext) {
    return this.requests.mine(student.schoolId, student.studentId);
  }

  @Post('requests')
  create(@CurrentStudent() student: StudentSessionContext, @Body() dto: CreateAlumniRequestDto) {
    this.assertAlumni(student);
    return this.requests.create(student.schoolId, student.studentId, dto);
  }

  private assertAlumni(student: StudentSessionContext) {
    if (!student.alumni) throw new ForbiddenException('Menu ini khusus alumni');
  }
}
