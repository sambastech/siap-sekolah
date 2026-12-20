import { Module } from '@nestjs/common';
import { NumberSequenceService } from './number-sequence.service.js';

@Module({
  providers: [NumberSequenceService],
  exports: [NumberSequenceService],
})
export class NumberSequencesModule {}
