import { Module } from '@nestjs/common';
import { NumberSequencesModule } from '../finance/sequences/number-sequences.module.js';
import { AlumniRequestsService } from './requests/alumni-requests.service.js';
import { AlumniController } from './graduates/alumni.controller.js';
import { AlumniService } from './graduates/alumni.service.js';

@Module({
  imports: [NumberSequencesModule],
  controllers: [AlumniController],
  providers: [AlumniService, AlumniRequestsService],
  exports: [AlumniService, AlumniRequestsService],
})
export class AlumniModule {}
