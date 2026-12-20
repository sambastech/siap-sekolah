import { Module } from '@nestjs/common';
import { DomainsService } from './school-domains/domains.service.js';
import { SchoolDomainController } from './school-domains/school-domain.controller.js';

@Module({
  controllers: [SchoolDomainController],
  providers: [DomainsService],
  exports: [DomainsService],
})
export class DomainsModule {}
