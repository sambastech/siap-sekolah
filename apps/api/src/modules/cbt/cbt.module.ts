import { Module } from '@nestjs/common';
import { CbtAttemptsService } from './exams/cbt-attempts.service.js';
import { CbtExamsService } from './exams/cbt-exams.service.js';
import { CbtQuestionsService } from './questions/cbt-questions.service.js';
import { CbtSubjectsService } from './exams/cbt-subjects.service.js';
import { CbtController } from './exams/cbt.controller.js';
import { CbtGradingController } from './grading/cbt-grading.controller.js';
import { CbtGradingService } from './grading/cbt-grading.service.js';
import { CbtMediaController } from './media/cbt-media.controller.js';
import { CbtMediaService } from './media/cbt-media.service.js';
import { CbtImportController } from './questions/cbt-import.controller.js';
import { CbtQuestionsImportService } from './questions/cbt-questions-import.service.js';

@Module({
  controllers: [CbtController, CbtImportController, CbtGradingController, CbtMediaController],
  providers: [
    CbtQuestionsService,
    CbtExamsService,
    CbtAttemptsService,
    CbtQuestionsImportService,
    CbtSubjectsService,
    CbtGradingService,
    CbtMediaService,
  ],
  exports: [CbtAttemptsService, CbtMediaService],
})
export class CbtModule {}
