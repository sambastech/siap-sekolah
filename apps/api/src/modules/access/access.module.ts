import { Module } from '@nestjs/common';
import { AccessService } from './permissions/access.service.js';
import { MeController } from './permissions/me.controller.js';

@Module({
  controllers: [MeController],
  providers: [AccessService],
  exports: [AccessService],
})
export class AccessModule {}
