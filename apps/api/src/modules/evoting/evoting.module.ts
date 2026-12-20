import { Module } from '@nestjs/common';
import { EvotingElectionsService } from './elections/evoting-elections.service.js';
import { EvotingPortalService } from './portal/evoting-portal.service.js';
import { EvotingController } from './elections/evoting.controller.js';

@Module({
  controllers: [EvotingController],
  providers: [EvotingElectionsService, EvotingPortalService],
  exports: [EvotingPortalService],
})
export class EvotingModule {}
