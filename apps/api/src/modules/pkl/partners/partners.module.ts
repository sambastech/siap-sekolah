import { Module } from '@nestjs/common';
import { PklPartnersController } from './partners.controller.js';
import { PklPartnersService } from './partners.service.js';

@Module({
  controllers: [PklPartnersController],
  providers: [PklPartnersService],
})
export class PklPartnersModule {}
