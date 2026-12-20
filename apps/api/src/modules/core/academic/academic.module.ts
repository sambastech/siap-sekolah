import { Module } from '@nestjs/common';
import { AcademicYearsController } from './academic-years.controller.js';
import { AcademicYearsService } from './academic-years.service.js';
import { ClassroomsController } from './classrooms.controller.js';
import { ClassroomsService } from './classrooms.service.js';
import { GradeLevelsController } from './grade-levels.controller.js';
import { GradeLevelsService } from './grade-levels.service.js';
import { MajorsController } from './majors.controller.js';
import { MajorsService } from './majors.service.js';

@Module({
  controllers: [
    AcademicYearsController,
    GradeLevelsController,
    MajorsController,
    ClassroomsController,
  ],
  providers: [AcademicYearsService, GradeLevelsService, MajorsService, ClassroomsService],
  exports: [ClassroomsService],
})
export class AcademicModule {}
