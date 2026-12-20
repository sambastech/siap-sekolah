import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { PublicSignupDto } from './dto/sa-plans.dto.js';
import { SaPlansService } from './sa-plans.service.js';

@Public()
@Controller('public/saas')
export class PublicSaasController {
  constructor(private readonly plans: SaPlansService) {}

  @Get('plans')
  listPublicPlans() {
    return this.plans.listPublic();
  }

  @Post('signups')
  @HttpCode(HttpStatus.CREATED)
  @RateLimit({ limit: 5, ttlSeconds: 300, keyBy: 'ip' })
  submitSignup(@Body() dto: PublicSignupDto) {
    return this.plans.submitPublicSignup(dto);
  }
}
