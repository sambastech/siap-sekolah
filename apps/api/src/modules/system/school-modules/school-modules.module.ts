import { Module } from '@nestjs/common';
import { SchoolModulesController } from './school-modules.controller.js';
import { SchoolModulesService } from './school-modules.service.js';

@Module({
  controllers: [SchoolModulesController],
  providers: [SchoolModulesService],
})
export class SchoolModulesModule {}
