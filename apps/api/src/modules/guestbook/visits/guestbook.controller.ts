import {
  Body,
  Controller,
  Delete,
  Get,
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
import { readModuleConfig, writeModuleConfig } from '../../../common/module-config/module-config.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { GuestVisitDto, ListVisitsQueryDto, SearchHostsQueryDto } from './dto/guestbook.dto.js';
import { guestbookConfigSchema } from '../shared/guestbook-config.js';
import { GuestbookService } from './guestbook.service.js';

@RequireModule('guestbook')
@Controller('guestbook')
export class GuestbookController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly visits: GuestbookService,
  ) {}

  @RequirePermission('guestbook.visit.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access) {
    return this.visits.dashboard(access);
  }

  @RequirePermission('guestbook.visit.read')
  @Get('visits')
  list(@CurrentAccess() access: Access, @Query() q: ListVisitsQueryDto) {
    return this.visits.list(access, q);
  }

  @RequirePermission('guestbook.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('visits/export')
  async export(
    @CurrentAccess() access: Access,
    @Query() q: ListVisitsQueryDto,
  ): Promise<StreamableFile> {
    return excelStream(await this.visits.export(access, q), 'buku-tamu.xlsx');
  }

  @RequirePermission('guestbook.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('visits/print')
  printable(@CurrentAccess() access: Access, @Query() q: ListVisitsQueryDto) {
    return this.visits.printable(access, q);
  }

  @RequirePermission('guestbook.visit.manage')
  @Get('hosts')
  hosts(@CurrentAccess() access: Access, @Query() q: SearchHostsQueryDto) {
    return this.visits.searchHosts(access, q.q ?? '');
  }

  @RequirePermission('guestbook.visit.manage')
  @Post('visits')
  create(@CurrentAccess() access: Access, @Body() dto: GuestVisitDto) {
    return this.visits.create(access, dto);
  }

  @RequirePermission('guestbook.visit.manage')
  @Patch('visits/:id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: GuestVisitDto) {
    return this.visits.update(access, id, dto);
  }

  @RequirePermission('guestbook.visit.manage')
  @Post('visits/:id/checkout')
  checkout(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.visits.checkout(access, id);
  }

  @RequirePermission('guestbook.visit.manage')
  @Delete('visits/:id')
  remove(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.visits.remove(access, id);
  }

  @RequirePermission('guestbook.visit.read')
  @Get('settings')
  async settings(@CurrentAccess() access: Access) {
    const [config, school] = await Promise.all([
      readModuleConfig(this.prisma, access.schoolId, 'guestbook', guestbookConfigSchema),
      this.prisma.school.findUniqueOrThrow({
        where: { id: access.schoolId },
        select: { slug: true },
      }),
    ]);
    return { ...config, schoolSlug: school.slug };
  }

  @RequirePermission('guestbook.settings.manage')
  @Put('settings')
  updateSettings(@CurrentAccess() access: Access, @Body() body: unknown) {
    return writeModuleConfig(
      this.prisma,
      this.audit,
      access,
      'guestbook',
      guestbookConfigSchema,
      body,
      'buku tamu',
    );
  }
}
