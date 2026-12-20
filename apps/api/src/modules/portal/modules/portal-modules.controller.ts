import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { DisciplineStudentsService } from '../../discipline/records/discipline-students.service.js';
import { ReportCardsService } from '../../academic/report-cards/report-cards.service.js';
import { CbtAttemptsService } from '../../cbt/exams/cbt-attempts.service.js';
import { SaveAnswersDto } from '../../cbt/shared/dto/cbt.dto.js';
import { CastVoteDto } from '../../evoting/elections/dto/evoting.dto.js';
import { EvotingPortalService } from '../../evoting/portal/evoting-portal.service.js';
import { LibraryLoansService } from '../../library/loans/library-loans.service.js';
import {
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal')
export class PortalModulesController {
  constructor(
    private readonly discipline: DisciplineStudentsService,
    private readonly library: LibraryLoansService,
    private readonly evoting: EvotingPortalService,
    private readonly reportCards: ReportCardsService,
    private readonly cbt: CbtAttemptsService,
  ) {}

  @RequirePortalModule('discipline')
  @Get('discipline')
  disciplineRecords(@CurrentStudent() student: StudentSessionContext) {
    return this.discipline.portal(student.schoolId, student.studentId);
  }

  @RequirePortalModule('library')
  @Get('library')
  libraryLoans(@CurrentStudent() student: StudentSessionContext) {
    return this.library.portal(student.schoolId, student.studentId);
  }

  @RequirePortalModule('evoting')
  @Get('voting')
  voting(@CurrentStudent() student: StudentSessionContext) {
    return this.evoting.list(student.schoolId, student.studentId);
  }

  @RequirePortalModule('evoting')
  @Post('voting/:id/vote')
  vote(
    @CurrentStudent() student: StudentSessionContext,
    @UuidParam() id: string,
    @Body() dto: CastVoteDto,
  ) {
    return this.evoting.vote(student.schoolId, student.studentId, id, dto.candidateId);
  }

  @RequirePortalModule('academic')
  @Get('report-cards')
  reportCardList(@CurrentStudent() student: StudentSessionContext) {
    return this.reportCards.portalList(student.schoolId, student.studentId);
  }

  @RequirePortalModule('academic')
  @Get('report-cards/:termId')
  reportCard(
    @CurrentStudent() student: StudentSessionContext,
    @Param('termId', new ParseUUIDPipe()) termId: string,
  ) {
    return this.reportCards.portalDetail(student.schoolId, student.studentId, termId);
  }

  @RequirePortalModule('cbt')
  @Get('exams')
  exams(@CurrentStudent() student: StudentSessionContext) {
    return this.cbt.portalList(student.schoolId, student.studentId);
  }

  @RequirePortalModule('cbt')
  @Post('exams/:id/start')
  startExam(@CurrentStudent() student: StudentSessionContext, @UuidParam() id: string) {
    return this.cbt.start(student.schoolId, student.studentId, id);
  }

  @RequirePortalModule('cbt')
  @Get('exams/:id/attempt')
  attempt(@CurrentStudent() student: StudentSessionContext, @UuidParam() id: string) {
    return this.cbt.get(student.schoolId, student.studentId, id);
  }

  @RequirePortalModule('cbt')
  @Put('exams/:id/answers')
  saveAnswers(
    @CurrentStudent() student: StudentSessionContext,
    @UuidParam() id: string,
    @Body() dto: SaveAnswersDto,
  ) {
    return this.cbt.saveAnswers(student.schoolId, student.studentId, id, dto.answers);
  }

  @RequirePortalModule('cbt')
  @Post('exams/:id/submit')
  submitExam(@CurrentStudent() student: StudentSessionContext, @UuidParam() id: string) {
    return this.cbt.submit(student.schoolId, student.studentId, id);
  }
}
