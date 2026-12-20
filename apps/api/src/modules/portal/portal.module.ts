import { Module } from '@nestjs/common';
import { AcademicRecordsModule } from '../academic/academic-records.module.js';
import { AccessModule } from '../access/access.module.js';
import { CbtModule } from '../cbt/cbt.module.js';
import { AttendanceModule } from '../attendance/attendance.module.js';
import { DisciplineModule } from '../discipline/discipline.module.js';
import { EvotingModule } from '../evoting/evoting.module.js';
import { StatementsModule } from '../finance/statements/statements.module.js';
import { SavingsStatementModule } from '../savings/statement/savings-statement.module.js';
import { LetterheadModule } from '../system/letterhead/letterhead.module.js';
import { LibraryModule } from '../library/library.module.js';
import { SafetyModule } from '../safety/safety.module.js';
import { HabitsModule } from '../habits/habits.module.js';
import { AlumniModule } from '../alumni/alumni.module.js';
import { PklModule } from '../pkl/pkl.module.js';
import { PortalAlumniController } from './modules/portal-alumni.controller.js';
import { PortalHabitsController } from './modules/portal-habits.controller.js';
import { PortalPklController } from './modules/portal-pkl.controller.js';
import { PortalSafetyController } from './modules/portal-safety.controller.js';
import { PortalCbtMediaController } from './modules/portal-cbt-media.controller.js';
import { PortalModulesController } from './modules/portal-modules.controller.js';
import { PortalController } from './account/portal.controller.js';
import { PortalFinanceService } from './finance/portal-finance.service.js';
import { PortalSavingsService } from './finance/portal-savings.service.js';
import { PortalService } from './account/portal.service.js';
import { StudentSessionGuard } from './auth/student-session.guard.js';

@Module({
  imports: [
    AcademicRecordsModule,
    AccessModule,
    AttendanceModule,
    CbtModule,
    DisciplineModule,
    EvotingModule,
    LetterheadModule,
    LibraryModule,
    SafetyModule,
    HabitsModule,
    AlumniModule,
    PklModule,
    StatementsModule,
    SavingsStatementModule,
  ],
  controllers: [
    PortalController,
    PortalModulesController,
    PortalCbtMediaController,
    PortalSafetyController,
    PortalHabitsController,
    PortalAlumniController,
    PortalPklController,
  ],
  providers: [PortalService, PortalFinanceService, PortalSavingsService, StudentSessionGuard],
})
export class PortalModule {}
