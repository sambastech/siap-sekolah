import { Body, Controller, Get, Post, Put, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { AssignmentsService } from '../assignments/assignments.service.js';
import {
  CreateAssignmentDto,
  EndAssignmentDto,
  ListAssignmentsQueryDto,
  ListEmployeesQueryDto,
  UpdateEmployeeProfileDto,
} from './dto/hris.dto.js';
import { EmployeesService } from './employees.service.js';

@RequireModule('hris')
@Controller('hris')
export class HrisController {
  constructor(
    private readonly employees: EmployeesService,
    private readonly assignments: AssignmentsService,
  ) {}

  @RequirePermission('hris.employee.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access) {
    return this.employees.dashboard(access);
  }

  @RequirePermission('hris.employee.read')
  @Get('employees')
  list(@CurrentAccess() access: Access, @Query() q: ListEmployeesQueryDto) {
    return this.employees.list(access, q);
  }

  @RequirePermission('hris.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('employees/export')
  async export(
    @CurrentAccess() access: Access,
    @Query() q: ListEmployeesQueryDto,
  ): Promise<StreamableFile> {
    return excelStream(await this.employees.export(access, q), 'data-pegawai.xlsx');
  }

  @RequirePermission('hris.employee.read')
  @Get('employees/:id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.employees.detail(access, id);
  }

  @RequirePermission('hris.employee.manage')
  @Put('employees/:id/profile')
  updateProfile(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: UpdateEmployeeProfileDto,
  ) {
    return this.employees.updateProfile(access, id, dto);
  }

  @RequirePermission('hris.assignment.read')
  @Get('assignments')
  listAssignments(@CurrentAccess() access: Access, @Query() q: ListAssignmentsQueryDto) {
    return this.assignments.list(access, q);
  }

  @RequirePermission('hris.assignment.read')
  @Get('duty-schedule')
  dutySchedule(@CurrentAccess() access: Access) {
    return this.assignments.dutySchedule(access);
  }

  @RequirePermission('hris.assignment.manage')
  @Post('assignments')
  createAssignment(@CurrentAccess() access: Access, @Body() dto: CreateAssignmentDto) {
    return this.assignments.create(access, dto);
  }

  @RequirePermission('hris.assignment.manage')
  @Post('assignments/:id/end')
  endAssignment(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: EndAssignmentDto,
  ) {
    return this.assignments.end(access, id, dto);
  }
}
