import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { CancelLetterDto, ListLettersQueryDto, OutgoingLetterDto } from '../shared/dto/letters.dto.js';
import {
  LetterFilesService,
  MAX_LETTER_FILE_BYTES,
  type UploadedLetterFile,
} from '../shared/letter-files.service.js';
import { OutgoingLettersService } from './outgoing-letters.service.js';

@RequireModule('letters')
@Controller('letters/outgoing')
export class OutgoingLettersController {
  constructor(
    private readonly outgoing: OutgoingLettersService,
    private readonly files: LetterFilesService,
  ) {}

  @RequirePermission('letters.outgoing.read')
  @Get('meta')
  meta(@CurrentAccess() access: Access) {
    return this.outgoing.meta(access);
  }

  @RequirePermission('letters.outgoing.read')
  @Get()
  list(@CurrentAccess() access: Access, @Query() q: ListLettersQueryDto) {
    return this.outgoing.list(access, q);
  }

  @RequirePermission('letters.outgoing.read')
  @Get(':id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.outgoing.detail(access, id);
  }

  @RequirePermission('letters.outgoing.manage')
  @Post()
  create(@CurrentAccess() access: Access, @Body() dto: OutgoingLetterDto) {
    return this.outgoing.create(access, dto);
  }

  @RequirePermission('letters.outgoing.manage')
  @Put(':id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: OutgoingLetterDto) {
    return this.outgoing.update(access, id, dto);
  }

  @RequirePermission('letters.outgoing.manage')
  @Post(':id/cancel')
  cancel(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: CancelLetterDto) {
    return this.outgoing.cancel(access, id, dto);
  }

  @RequirePermission('letters.outgoing.manage')
  @RateLimit({ limit: 60, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post(':id/documents')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_LETTER_FILE_BYTES } }))
  async upload(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @UploadedFile() file: UploadedLetterFile | undefined,
  ) {
    await this.outgoing.find(access, id);
    return this.files.attach(access, { outgoingLetterId: id }, file);
  }

  @RequirePermission('letters.outgoing.read')
  @Get(':id/files/:fileId')
  async file(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
  ): Promise<StreamableFile> {
    await this.outgoing.find(access, id);
    const f = await this.files.read(access.schoolId, { outgoingLetterId: id }, fileId);
    return new StreamableFile(f.buffer, {
      type: f.row.mimeType,
      disposition: `inline; filename="${encodeURIComponent(f.row.originalName)}"`,
    });
  }
}
