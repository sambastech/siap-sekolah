import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  BulkReviewPklJournalDto,
  ListPklJournalsQueryDto,
  ReviewPklJournalDto,
} from './dto/journals.dto.js';
import { PklJournalsService } from './journals.service.js';

@RequireModule('pkl')
@Controller('pkl/journals')
export class PklJournalsController {
  constructor(private readonly journals: PklJournalsService) {}

  @RequirePermission('pkl.journal.read')
  @Get()
  list(@CurrentAccess() access: Access, @Query() q: ListPklJournalsQueryDto) {
    return this.journals.list(access, q);
  }

  @RequirePermission('pkl.journal.review')
  @Patch(':id/review')
  review(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: ReviewPklJournalDto,
  ) {
    return this.journals.review(access, id, dto);
  }

  @RequirePermission('pkl.journal.review')
  @Post('bulk-review')
  bulkReview(@CurrentAccess() access: Access, @Body() dto: BulkReviewPklJournalDto) {
    return this.journals.bulkReview(access, dto);
  }
}
