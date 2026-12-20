import { Module } from '@nestjs/common';
import { AcademicModule } from './academic/academic.module.js';
import { CoreDashboardModule } from './dashboard/core-dashboard.module.js';
import { StudentsModule } from './students/students.module.js';
import { TeachersModule } from './teachers/teachers.module.js';

@Module({
  imports: [AcademicModule, StudentsModule, TeachersModule, CoreDashboardModule],
})
export class CoreModule {}
