import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { MarkNotificationsReadDto } from './dto/notifications.dto.js';
import { NotificationsService, type NotificationList } from './notifications.service.js';

@SessionOnly()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  list(@CurrentAccess() access: Access): Promise<NotificationList> {
    return this.service.listForSchool(access);
  }

  @Post('read')
  @HttpCode(204)
  async markRead(
    @CurrentAccess() access: Access,
    @Body() dto: MarkNotificationsReadDto,
  ): Promise<void> {
    await this.service.markSchoolRead(access, dto.ids);
  }
}
