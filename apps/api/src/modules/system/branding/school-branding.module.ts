import { Module } from '@nestjs/common';
import { SchoolBrandingController } from './school-branding.controller.js';
import { SchoolBrandingService } from './school-branding.service.js';

@Module({
  controllers: [SchoolBrandingController],
  providers: [SchoolBrandingService],
})
export class SchoolBrandingModule {}
