import { Module } from '@nestjs/common';
import { AcademicModule } from '../core/academic/academic.module.js';
import { AssignmentsService } from './assignments/assignments.service.js';
import { EmployeesService } from './employees/employees.service.js';
import { HrisController } from './employees/hris.controller.js';
import { StaffAttendanceController } from './attendance/staff-attendance.controller.js';
import { StaffAttendanceService } from './attendance/staff-attendance.service.js';

@Module({
  imports: [AcademicModule],
  controllers: [HrisController, StaffAttendanceController],
  providers: [EmployeesService, AssignmentsService, StaffAttendanceService],
})
export class HrisModule {}
