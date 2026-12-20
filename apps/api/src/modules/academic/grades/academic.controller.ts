import { Body, Controller, Delete, Get, Patch, Post, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  AddClassSubjectsDto,
  AssignmentsQueryDto,
  ClassSubjectsQueryDto,
  GradeSheetQueryDto,
  HomeroomNoteDto,
  PublishReportCardsDto,
  SaveGradesDto,
  StudentReportQueryDto,
  SubjectDto,
  TermClassQueryDto,
  UnpublishReportCardDto,
  UpdateClassSubjectDto,
} from '../shared/dto/academic.dto.js';
import { GradesService } from './grades.service.js';
import { ReportCardsService } from '../report-cards/report-cards.service.js';
import { SubjectsService } from '../subjects/subjects.service.js';

@RequireModule('academic')
@Controller('academic')
export class AcademicRecordsController {
  constructor(
    private readonly subjects: SubjectsService,
    private readonly grades: GradesService,
    private readonly reportCards: ReportCardsService,
  ) {}

  @RequirePermission('academic.grade.read')
  @Get('options')
  options(@CurrentAccess() access: Access) {
    return this.subjects.options(access);
  }

  @RequirePermission('academic.subject.manage')
  @Get('subjects')
  listSubjects(@CurrentAccess() access: Access) {
    return this.subjects.list(access);
  }

  @RequirePermission('academic.subject.manage')
  @Post('subjects')
  createSubject(@CurrentAccess() access: Access, @Body() dto: SubjectDto) {
    return this.subjects.create(access, dto);
  }

  @RequirePermission('academic.subject.manage')
  @Patch('subjects/:id')
  updateSubject(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: SubjectDto) {
    return this.subjects.update(access, id, dto);
  }

  @RequirePermission('academic.class_subject.manage')
  @Get('class-subjects')
  classSubjects(@CurrentAccess() access: Access, @Query() q: ClassSubjectsQueryDto) {
    return this.subjects.classSubjects(access, q.classroomId);
  }

  @RequirePermission('academic.class_subject.manage')
  @Get('class-subjects/subjects')
  subjectOptions(@CurrentAccess() access: Access) {
    return this.subjects.list(access);
  }

  @RequirePermission('academic.class_subject.manage')
  @Post('class-subjects')
  addClassSubjects(@CurrentAccess() access: Access, @Body() dto: AddClassSubjectsDto) {
    return this.subjects.addClassSubjects(access, dto);
  }

  @RequirePermission('academic.class_subject.manage')
  @Patch('class-subjects/:id')
  updateClassSubject(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: UpdateClassSubjectDto,
  ) {
    return this.subjects.updateClassSubject(access, id, dto);
  }

  @RequirePermission('academic.class_subject.manage')
  @Delete('class-subjects/:id')
  removeClassSubject(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.subjects.removeClassSubject(access, id);
  }

  @RequirePermission('academic.grade.read')
  @Get('grades/assignments')
  assignments(@CurrentAccess() access: Access, @Query() q: AssignmentsQueryDto) {
    return this.grades.assignments(access, q.classroomId);
  }

  @RequirePermission('academic.grade.read')
  @Get('grades/sheet')
  sheet(@CurrentAccess() access: Access, @Query() q: GradeSheetQueryDto) {
    return this.grades.sheet(access, q.classSubjectId, q.termId);
  }

  @RequirePermission('academic.grade.read')
  @Put('grades/sheet')
  saveSheet(@CurrentAccess() access: Access, @Body() dto: SaveGradesDto) {
    return this.grades.save(access, dto);
  }

  @RequirePermission('academic.report_card.read')
  @Get('report-cards')
  listReportCards(@CurrentAccess() access: Access, @Query() q: TermClassQueryDto) {
    return this.reportCards.list(access, q.classroomId, q.termId);
  }

  @RequirePermission('academic.report_card.read')
  @Get('report-cards/student')
  reportCard(@CurrentAccess() access: Access, @Query() q: StudentReportQueryDto) {
    return this.reportCards.detail(access, q.studentId, q.termId);
  }

  @RequirePermission('academic.report_card.write')
  @Put('report-cards/note')
  saveNote(@CurrentAccess() access: Access, @Body() dto: HomeroomNoteDto) {
    return this.reportCards.saveNote(access, dto);
  }

  @RequirePermission('academic.report_card.publish')
  @Post('report-cards/publish')
  publish(@CurrentAccess() access: Access, @Body() dto: PublishReportCardsDto) {
    return this.reportCards.publish(access, dto.classroomId, dto.termId);
  }

  @RequirePermission('academic.report_card.publish')
  @Post('report-cards/unpublish')
  unpublish(@CurrentAccess() access: Access, @Body() dto: UnpublishReportCardDto) {
    return this.reportCards.unpublish(access, dto);
  }
}
