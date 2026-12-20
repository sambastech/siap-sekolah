import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { CbtMediaService } from '../../cbt/media/cbt-media.service.js';
import {
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal/exams/:id/media')
export class PortalCbtMediaController {
  constructor(private readonly media: CbtMediaService) {}

  @RequirePortalModule('cbt')
  @Get(':mediaId')
  async file(
    @CurrentStudent() student: StudentSessionContext,
    @UuidParam() id: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
  ): Promise<StreamableFile> {
    const { row, buffer } = await this.media.portalFile(
      student.schoolId,
      student.studentId,
      id,
      mediaId,
    );
    return new StreamableFile(buffer, { type: row.mimeType, disposition: 'inline' });
  }

  @RequirePortalModule('cbt')
  @Post(':mediaId/play')
  play(
    @CurrentStudent() student: StudentSessionContext,
    @UuidParam() id: string,
    @Param('mediaId', new ParseUUIDPipe()) mediaId: string,
  ) {
    return this.media.play(student.schoolId, student.studentId, id, mediaId);
  }
}
