import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  Put,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import {
  EXCEL_MIME,
  MAX_EXCEL_BYTES,
  type UploadedExcelFile,
  validateUploadedExcel,
} from '../../../common/excel/excel.util.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import {
  BulkPromoteStudentsDto,
  CreateEnrollmentDto,
  CreateStudentDto,
  LinkGuardianDto,
  ListStudentsQueryDto,
  PromotionCandidatesQueryDto,
  PromotionClassroomsQueryDto,
  UpdateStudentDto,
} from './dto/student.dto.js';
import { EnrollmentsService, type EnrollmentView } from './enrollments.service.js';
import {
  PromotionService,
  type BulkPromoteResult,
  type PromotionCandidatesResponse,
  type PromotionClassroomSummary,
} from './promotion.service.js';
import { GuardiansService, type GuardianView } from './guardians.service.js';
import { StudentProfileService } from './student-profile.service.js';
import { type ExcelImportResult, StudentsExcelService } from './students-excel.service.js';
import { StudentsService, type StudentDetail, type StudentListItem } from './students.service.js';

@RequireModule('core')
@Controller('core/students')
export class StudentsController {
  constructor(
    private readonly students: StudentsService,
    private readonly studentsExcel: StudentsExcelService,
    private readonly enrollments: EnrollmentsService,
    private readonly promotion: PromotionService,
    private readonly guardians: GuardiansService,
    private readonly profiles: StudentProfileService,
  ) {}

  @RequirePermission('core.student.read')
  @Get()
  list(
    @Query() q: ListStudentsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<StudentListItem>> {
    return this.students.list(access, q);
  }

  @RequirePermission('core.student.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('export')
  async exportExcel(
    @Query() q: ListStudentsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.studentsExcel.exportExcel(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="daftar-siswa.xlsx"',
    });
  }

  @RequirePermission('core.student.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('export-dapodik')
  async exportDapodik(
    @Query() q: ListStudentsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.profiles.exportDapodik(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="data-peserta-didik-dapodik.xlsx"',
    });
  }

  @RequirePermission('core.student.read')
  @Get(':id/profile')
  profile(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.profiles.get(access, id);
  }

  @RequirePermission('core.student.update')
  @Put(':id/profile')
  updateProfile(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() body: unknown) {
    return this.profiles.update(access, id, body);
  }

  @RequirePermission('core.student.create')
  @Get('import/template')
  async downloadTemplate(@CurrentAccess() access: Access): Promise<StreamableFile> {
    const buffer = await this.studentsExcel.buildTemplate(access);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="template-import-siswa.xlsx"',
    });
  }

  @RequirePermission('core.student.create')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  importExcel(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    const buffer = validateUploadedExcel(file);
    return this.studentsExcel.importExcel(access, buffer, dryRun === 'true');
  }

  @RequirePermission('core.student.update')
  @Get('promotion-classrooms')
  promotionClassrooms(
    @Query() q: PromotionClassroomsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<PromotionClassroomSummary[]> {
    return this.promotion.getPromotionClassrooms(access, q.academicYearId);
  }

  @RequirePermission('core.student.update')
  @Get('promotion-candidates')
  promotionCandidates(
    @Query() q: PromotionCandidatesQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<PromotionCandidatesResponse> {
    return this.promotion.getPromotionCandidates(access, q.classroomId);
  }

  @RequirePermission('core.student.update')
  @Post('promote')
  bulkPromote(
    @Body() dto: BulkPromoteStudentsDto,
    @CurrentAccess() access: Access,
  ): Promise<BulkPromoteResult> {
    return this.promotion.bulkPromote(access, dto);
  }

  @RequirePermission('core.student.read')
  @Get(':id')
  get(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<StudentDetail> {
    return this.students.get(access, id);
  }

  @RequirePermission('core.student.create')
  @Post()
  create(@Body() dto: CreateStudentDto, @CurrentAccess() access: Access): Promise<StudentDetail> {
    return this.students.create(access, dto);
  }

  @RequirePermission('core.student.update')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateStudentDto,
    @CurrentAccess() access: Access,
  ): Promise<StudentDetail> {
    return this.students.update(access, id, dto);
  }

  @RequirePermission('core.student.update')
  @Post(':id/enrollments')
  enroll(
    @UuidParam() id: string,
    @Body() dto: CreateEnrollmentDto,
    @CurrentAccess() access: Access,
  ): Promise<EnrollmentView> {
    return this.enrollments.enroll(access, id, dto);
  }

  @RequirePermission('core.student.update')
  @HttpCode(204)
  @Delete(':id/enrollments/:enrollmentId')
  removeEnrollment(
    @UuidParam() id: string,
    @UuidParam('enrollmentId') enrollmentId: string,
    @CurrentAccess() access: Access,
  ): Promise<void> {
    return this.enrollments.removeEnrollment(access, id, enrollmentId);
  }

  @RequirePermission('core.student.update')
  @Post(':id/guardians')
  linkGuardian(
    @UuidParam() id: string,
    @Body() dto: LinkGuardianDto,
    @CurrentAccess() access: Access,
  ): Promise<GuardianView> {
    return this.guardians.link(access, id, dto);
  }

  @RequirePermission('core.student.update')
  @Post(':id/portal-account')
  provisionPortalAccount(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<{ temporaryPassword: string; identifier: string }> {
    return this.students.provisionPortalAccount(access, id);
  }

  @RequirePermission('core.student.update')
  @HttpCode(204)
  @Delete(':id/guardians/:guardianId')
  unlinkGuardian(
    @UuidParam() id: string,
    @UuidParam('guardianId') guardianId: string,
    @CurrentAccess() access: Access,
  ): Promise<void> {
    return this.guardians.unlink(access, id, guardianId);
  }
}
