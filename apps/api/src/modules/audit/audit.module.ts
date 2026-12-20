import { Global, Module } from '@nestjs/common';
import { AuditQueryService } from './logs/audit-query.service.js';
import { AuditController } from './logs/audit.controller.js';
import { AuditService } from './logs/audit.service.js';

@Global()
@Module({
  controllers: [AuditController],
  providers: [AuditService, AuditQueryService],
  exports: [AuditService],
})
export class AuditModule {}
