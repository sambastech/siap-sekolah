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
import { DispositionsService } from './dispositions.service.js';
import {
  DispositionDto,
  DispositionResponseDto,
  IncomingLetterDto,
  IncomingStatusDto,
  ListDispositionsQueryDto,
  ListLettersQueryDto,
} from '../shared/dto/letters.dto.js';
import { IncomingLettersService } from './incoming-letters.service.js';
import {
  LetterFilesService,
  MAX_LETTER_FILE_BYTES,
  type UploadedLetterFile,
} from '../shared/letter-files.service.js';
import { LettersDirectoryService } from '../shared/letters-directory.service.js';

const inline = (f: { row: { mimeType: string; originalName: string }; buffer: Buffer }) =>
  new StreamableFile(f.buffer, {
    type: f.row.mimeType,
    disposition: `inline; filename="${encodeURIComponent(f.row.originalName)}"`,
  });

@RequireModule('letters')
@Controller('letters')
export class LettersController {
  constructor(
    private readonly incoming: IncomingLettersService,
    private readonly dispositions: DispositionsService,
    private readonly files: LetterFilesService,
    private readonly directory: LettersDirectoryService,
  ) {}

  @RequirePermission('letters.incoming.read')
  @Get('incoming/meta')
  async incomingMeta(@CurrentAccess() access: Access) {
    const [classifications, recipients] = await Promise.all([
      this.directory.classifications(access.schoolId),
      access.has('letters.disposition.create')
        ? this.directory.recipients(access.schoolId)
        : Promise.resolve([]),
    ]);
    return { classifications, recipients };
  }

  @RequirePermission('letters.incoming.read')
  @Get('incoming')
  list(@CurrentAccess() access: Access, @Query() q: ListLettersQueryDto) {
    return this.incoming.list(access, q);
  }

  @RequirePermission('letters.incoming.read')
  @Get('incoming/:id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.incoming.detail(access, id);
  }

  @RequirePermission('letters.incoming.manage')
  @Post('incoming')
  create(@CurrentAccess() access: Access, @Body() dto: IncomingLetterDto) {
    return this.incoming.create(access, dto);
  }

  @RequirePermission('letters.incoming.manage')
  @Put('incoming/:id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: IncomingLetterDto) {
    return this.incoming.update(access, id, dto);
  }

  @RequirePermission('letters.incoming.manage')
  @Put('incoming/:id/status')
  status(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: IncomingStatusDto) {
    return this.incoming.setStatus(access, id, dto);
  }

  @RequirePermission('letters.incoming.manage')
  @RateLimit({ limit: 60, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('incoming/:id/documents')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_LETTER_FILE_BYTES } }))
  async upload(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @UploadedFile() file: UploadedLetterFile | undefined,
  ) {
    await this.incoming.find(access, id);
    return this.files.attach(access, { incomingLetterId: id }, file);
  }

  @RequirePermission('letters.incoming.read')
  @Get('incoming/:id/files/:fileId')
  async file(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
  ): Promise<StreamableFile> {
    await this.incoming.find(access, id);
    return inline(await this.files.read(access.schoolId, { incomingLetterId: id }, fileId));
  }

  @RequirePermission('letters.disposition.create')
  @Post('incoming/:id/dispositions')
  dispose(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: DispositionDto) {
    return this.dispositions.create(access, id, dto);
  }

  @RequirePermission('letters.disposition.respond')
  @Get('dispositions/mine')
  mine(@CurrentAccess() access: Access, @Query() q: ListDispositionsQueryDto) {
    return this.dispositions.mine(access, q);
  }

  @RequirePermission('letters.disposition.respond')
  @Get('dispositions/:id')
  disposition(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.dispositions.detail(access, id);
  }

  @RequirePermission('letters.disposition.respond')
  @Post('dispositions/:id/respond')
  respond(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: DispositionResponseDto,
  ) {
    return this.dispositions.respond(access, id, dto);
  }

  @RequirePermission('letters.disposition.respond')
  @Post('dispositions/:id/forward')
  forward(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: DispositionDto) {
    return this.dispositions.forward(access, id, dto);
  }

  @RequirePermission('letters.disposition.respond')
  @Get('dispositions/:id/files/:fileId')
  async dispositionFile(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
  ): Promise<StreamableFile> {
    return inline(await this.dispositions.file(access, id, fileId));
  }
}
