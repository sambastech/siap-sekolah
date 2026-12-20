import {
  Controller,
  Get,
  Post,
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
import { CbtMediaService, MAX_AUDIO_BYTES, type UploadedMediaFile } from './cbt-media.service.js';

@RequireModule('cbt')
@Controller('cbt/media')
export class CbtMediaController {
  constructor(private readonly media: CbtMediaService) {}

  @RequirePermission('cbt.question.manage')
  @RateLimit({ limit: 60, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_AUDIO_BYTES } }))
  upload(@CurrentAccess() access: Access, @UploadedFile() file: UploadedMediaFile | undefined) {
    return this.media.upload(access, file);
  }

  @RequirePermission('cbt.exam.read')
  @Get(':id')
  async file(@CurrentAccess() access: Access, @UuidParam() id: string): Promise<StreamableFile> {
    const { row, buffer } = await this.media.staffFile(access, id);
    return new StreamableFile(buffer, { type: row.mimeType, disposition: 'inline' });
  }
}
