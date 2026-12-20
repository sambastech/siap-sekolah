import { Module } from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { PromotionService } from './promotion.service.js';
import { GuardiansController } from './guardians.controller.js';
import { GuardiansService } from './guardians.service.js';
import { StudentProfileService } from './student-profile.service.js';
import { StudentsController } from './students.controller.js';
import { StudentsExcelService } from './students-excel.service.js';
import { StudentsService } from './students.service.js';

@Module({
  controllers: [StudentsController, GuardiansController],
  providers: [
    StudentsService,
    StudentsExcelService,
    EnrollmentsService,
    PromotionService,
    GuardiansService,
    StudentProfileService,
  ],
})
export class StudentsModule {}
