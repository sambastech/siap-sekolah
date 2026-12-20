import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { CbtExamsService } from './cbt-exams.service.js';
import { CbtQuestionsService } from '../questions/cbt-questions.service.js';
import { CbtSubjectsService } from './cbt-subjects.service.js';
import {
  ExamDto,
  ExamQuestionsDto,
  ListExamsQueryDto,
  ListQuestionsQueryDto,
  QuestionDto,
  RenameSubjectDto,
} from '../shared/dto/cbt.dto.js';

@RequireModule('cbt')
@Controller('cbt')
export class CbtController {
  constructor(
    private readonly questions: CbtQuestionsService,
    private readonly exams: CbtExamsService,
    private readonly subjects: CbtSubjectsService,
  ) {}

  @RequirePermission('cbt.question.manage')
  @Get('question-subjects')
  listSubjects(@CurrentAccess() access: Access) {
    return this.subjects.list(access);
  }

  @RequirePermission('cbt.question.manage')
  @Put('question-subjects/rename')
  renameSubject(@CurrentAccess() access: Access, @Body() dto: RenameSubjectDto) {
    return this.subjects.rename(access, dto);
  }

  @RequirePermission('cbt.question.manage')
  @Get('questions')
  listQuestions(@CurrentAccess() access: Access, @Query() q: ListQuestionsQueryDto) {
    return this.questions.list(access, q);
  }

  @RequirePermission('cbt.question.manage')
  @Post('questions')
  createQuestion(@CurrentAccess() access: Access, @Body() dto: QuestionDto) {
    return this.questions.create(access, dto);
  }

  @RequirePermission('cbt.question.manage')
  @Patch('questions/:id')
  updateQuestion(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: QuestionDto,
  ) {
    return this.questions.update(access, id, dto);
  }

  @RequirePermission('cbt.exam.read')
  @Get('exams')
  listExams(@CurrentAccess() access: Access, @Query() q: ListExamsQueryDto) {
    return this.exams.list(access, q);
  }

  @RequirePermission('cbt.exam.manage')
  @Get('classrooms')
  classrooms(@CurrentAccess() access: Access) {
    return this.exams.classrooms(access);
  }

  @RequirePermission('cbt.exam.read')
  @Get('exams/:id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.exams.detail(access, id);
  }

  @RequirePermission('cbt.exam.manage')
  @Post('exams')
  createExam(@CurrentAccess() access: Access, @Body() dto: ExamDto) {
    return this.exams.create(access, dto);
  }

  @RequirePermission('cbt.exam.manage')
  @Patch('exams/:id')
  updateExam(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: ExamDto) {
    return this.exams.update(access, id, dto);
  }

  @RequirePermission('cbt.exam.manage')
  @Put('exams/:id/questions')
  setQuestions(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: ExamQuestionsDto,
  ) {
    return this.exams.setQuestions(access, id, dto.questionIds);
  }

  @RequirePermission('cbt.exam.manage')
  @Post('exams/:id/publish')
  publish(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.exams.setStatus(access, id, true);
  }

  @RequirePermission('cbt.exam.manage')
  @Post('exams/:id/unpublish')
  unpublish(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.exams.setStatus(access, id, false);
  }

  @RequirePermission('cbt.result.read')
  @Get('exams/:id/results')
  results(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.exams.results(access, id);
  }

  @RequirePermission('cbt.result.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('exams/:id/results/export')
  async export(@CurrentAccess() access: Access, @UuidParam() id: string): Promise<StreamableFile> {
    return excelStream(await this.exams.export(access, id), 'hasil-ujian.xlsx');
  }

  @RequirePermission('cbt.exam.manage')
  @Delete('exams/:id/attempts/:studentId')
  resetAttempt(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Param('studentId', new ParseUUIDPipe()) studentId: string,
  ) {
    return this.exams.resetAttempt(access, id, studentId);
  }
}
