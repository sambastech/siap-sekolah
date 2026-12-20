import { Module } from '@nestjs/common';
import { TeachersImportController } from './teachers-import.controller.js';
import { TeachersImportService } from './teachers-import.service.js';
import { TeachersController } from './teachers.controller.js';
import { TeachersService } from './teachers.service.js';

@Module({
  controllers: [TeachersImportController, TeachersController],
  providers: [TeachersService, TeachersImportService],
})
export class TeachersModule {}
