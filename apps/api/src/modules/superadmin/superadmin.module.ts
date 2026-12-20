import { Module, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditModule } from '../audit/audit.module.js';
import { SaAccountsController } from './accounts/sa-accounts.controller.js';
import { SaAccountsService } from './accounts/sa-accounts.service.js';
import { SaAnalyticsController } from './analytics/sa-analytics.controller.js';
import { SaAnalyticsService } from './analytics/sa-analytics.service.js';
import { SaAuditController } from './audit/sa-audit.controller.js';
import { SaAuthController } from './auth/sa-auth.controller.js';
import { SaAuthService } from './auth/sa-auth.service.js';
import {
  ManualTransferGateway,
  ZenyPaymentGateway,
} from './billing/payment-gateway.port.js';
import { SaBillingController } from './billing/sa-billing.controller.js';
import { SaBillingService } from './billing/sa-billing.service.js';
import { ImpersonationSchoolController } from './impersonation/impersonation-school.controller.js';
import { SaImpersonationController } from './impersonation/sa-impersonation.controller.js';
import { SaImpersonationService } from './impersonation/sa-impersonation.service.js';
import { PublicSaasController } from './plans/public-saas.controller.js';
import { SaPlansController } from './plans/sa-plans.controller.js';
import { SaPlansService } from './plans/sa-plans.service.js';
import { SaSubscriptionSyncService } from './plans/sa-subscription-sync.service.js';
import { SaSchoolsController } from './schools/sa-schools.controller.js';
import { SaSchoolsService } from './schools/sa-schools.service.js';
import { SaSettingsController } from './settings/sa-settings.controller.js';
import { SaAuditService } from './shared/sa-audit.service.js';
import { ensureSaasDefaults } from './shared/saas-defaults.js';
import { SuperAdminAuthGuard } from './shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from './shared/superadmin-gate.guard.js';
import { SaSignupsController } from './signups/sa-signups.controller.js';
import { SaSignupsService } from './signups/sa-signups.service.js';
import { ZenyWebhookController } from './webhooks/zeny-webhook.controller.js';
import { SaWhatsappController } from './whatsapp/sa-whatsapp.controller.js';
import { WaOutboxService } from './whatsapp/wa-outbox.service.js';
import { FonnteWaSender, LogWaSender } from './whatsapp/wa-sender.interface.js';

@Module({
  imports: [AuditModule],
  controllers: [
    PublicSaasController,
    ZenyWebhookController,
    ImpersonationSchoolController,
    SaAuthController,
    SaAccountsController,
    SaImpersonationController,
    SaAuditController,
    SaSettingsController,
    SaPlansController,
    SaSignupsController,
    SaSchoolsController,
    SaBillingController,
    SaWhatsappController,
    SaAnalyticsController,
  ],
  providers: [
    SuperAdminGateGuard,
    SuperAdminAuthGuard,
    SaAuditService,
    SaAuthService,
    SaAccountsService,
    SaImpersonationService,
    SaSubscriptionSyncService,
    SaPlansService,
    SaSignupsService,
    SaSchoolsService,
    FonnteWaSender,
    LogWaSender,
    WaOutboxService,
    ManualTransferGateway,
    ZenyPaymentGateway,
    SaBillingService,
    SaAnalyticsService,
  ],
  exports: [SaSubscriptionSyncService, WaOutboxService, SaBillingService, SaAuditService],
})
export class SuperAdminModule implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    if (process.env.NODE_ENV !== 'test') {
      await ensureSaasDefaults(this.prisma);
    }
  }
}
