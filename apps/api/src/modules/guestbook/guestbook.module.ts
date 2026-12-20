import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module.js';
import { GuestbookPublicController } from './public/guestbook-public.controller.js';
import { GuestbookPublicService } from './public/guestbook-public.service.js';
import { GuestbookController } from './visits/guestbook.controller.js';
import { GuestbookService } from './visits/guestbook.service.js';

@Module({
  imports: [AccessModule],
  controllers: [GuestbookController, GuestbookPublicController],
  providers: [GuestbookService, GuestbookPublicService],
})
export class GuestbookModule {}
