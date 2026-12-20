import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { PublicGuestDto } from '../visits/dto/guestbook.dto.js';
import { GuestbookPublicService } from './guestbook-public.service.js';

@Public()
@RateLimit({ limit: 60, ttlSeconds: 60, keyBy: 'ip' })
@Controller('public/guestbook')
export class GuestbookPublicController {
  constructor(private readonly site: GuestbookPublicService) {}

  @Get(':schoolSlug')
  info(@Param('schoolSlug') schoolSlug: string) {
    return this.site.info(schoolSlug);
  }

  @RateLimit({ limit: 10, ttlSeconds: 10 * 60, keyBy: 'ip' })
  @Post(':schoolSlug')
  checkIn(@Param('schoolSlug') schoolSlug: string, @Body() dto: PublicGuestDto) {
    return this.site.checkIn(schoolSlug, dto);
  }
}
