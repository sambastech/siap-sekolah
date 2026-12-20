import { Module } from '@nestjs/common';
import { LetterheadController, SystemLetterheadController } from './letterhead.controller.js';
import { LetterheadService } from './letterhead.service.js';

@Module({
  controllers: [LetterheadController, SystemLetterheadController],
  providers: [LetterheadService],
  exports: [LetterheadService],
})
export class LetterheadModule {}
