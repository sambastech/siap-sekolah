import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DemoModeGuard } from './common/demo/demo-mode.guard.js';
import { DemoResetService } from './common/demo/demo-reset.service.js';
import { RateLimitGuard } from './common/rate-limit/rate-limit.guard.js';
import { HealthController } from './health/health.controller.js';
import { AccessModule } from './modules/access/access.module.js';
import { ModuleGuard } from './modules/access/guards/module.guard.js';
import { PermissionGuard } from './modules/access/guards/permission.guard.js';
import { AttendanceModule } from './modules/attendance/attendance.module.js';
import { DisciplineModule } from './modules/discipline/discipline.module.js';
import { HrisModule } from './modules/hris/hris.module.js';
import { GuestbookModule } from './modules/guestbook/guestbook.module.js';
import { LettersModule } from './modules/letters/letters.module.js';
import { SafetyModule } from './modules/safety/safety.module.js';
import { HabitsModule } from './modules/habits/habits.module.js';
import { AlumniModule } from './modules/alumni/alumni.module.js';
import { PklModule } from './modules/pkl/pkl.module.js';
import { AcademicRecordsModule } from './modules/academic/academic-records.module.js';
import { CbtModule } from './modules/cbt/cbt.module.js';
import { EvotingModule } from './modules/evoting/evoting.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { LibraryModule } from './modules/library/library.module.js';
import { SavingsModule } from './modules/savings/savings.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SessionGuard } from './modules/auth/session/session.guard.js';
import { BlogModule } from './modules/blog/blog.module.js';
import { CoreModule } from './modules/core/core.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { PlatformModule } from './modules/platform/platform.module.js';
import { DomainsModule } from './modules/domains/domains.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PortalModule } from './modules/portal/portal.module.js';
import { PpdbModule } from './modules/ppdb/ppdb.module.js';
import { SuperAdminModule } from './modules/superadmin/superadmin.module.js';
import { SystemModule } from './modules/system/system.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    AuthModule,
    AccessModule,
    CoreModule,
    FinanceModule,
    BlogModule,
    AttendanceModule,
    SavingsModule,
    HrisModule,
    DisciplineModule,
    LibraryModule,
    GuestbookModule,
    LettersModule,
    SafetyModule,
    HabitsModule,
    AlumniModule,
    PklModule,
    InventoryModule,
    EvotingModule,
    AcademicRecordsModule,
    CbtModule,
    PpdbModule,
    SystemModule,
    PortalModule,
    NotificationsModule,
    DomainsModule,
    PlatformModule,
    SuperAdminModule,
  ],
  controllers: [HealthController],
  providers: [
    DemoResetService,
    { provide: APP_GUARD, useClass: DemoModeGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_GUARD, useClass: ModuleGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
  ],
})
export class AppModule {}
