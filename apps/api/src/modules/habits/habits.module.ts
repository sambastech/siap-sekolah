import { Module } from '@nestjs/common';
import { HabitsController } from './journals/habits.controller.js';
import { HabitsService } from './journals/habits.service.js';

@Module({
  controllers: [HabitsController],
  providers: [HabitsService],
  exports: [HabitsService],
})
export class HabitsModule {}
