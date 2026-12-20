import { Body, Controller, Get, HttpCode, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator.js';
import { parseCookies } from '../../../common/http/cookies.js';
import { extractRequestHost } from '../../../common/http/request-host.js';
import { PaginationQueryDto } from '../../../common/pagination/pagination.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { StatementQueryDto } from '../../finance/statements/dto/statement.dto.js';
import { StatementsService } from '../../finance/statements/statements.service.js';
import { LetterheadService } from '../../system/letterhead/letterhead.service.js';
import { SavingsStatementService } from '../../savings/statement/savings-statement.service.js';
import {
  PortalAttendanceQueryDto,
  PortalChangePasswordDto,
  PortalLoginDto,
} from './dto/portal.dto.js';
import {
  clearStudentSessionCookie,
  CurrentStudent,
  RequirePortalModule,
  setStudentSessionCookie,
  STUDENT_SESSION_COOKIE,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { PortalFinanceService } from '../finance/portal-finance.service.js';
import { PortalSavingsService } from '../finance/portal-savings.service.js';
import { PortalService } from './portal.service.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@Controller('portal')
export class PortalController {
  constructor(
    private readonly portal: PortalService,
    private readonly portalFinance: PortalFinanceService,
    private readonly portalSavings: PortalSavingsService,
    private readonly statements: StatementsService,
    private readonly savingsStatement: SavingsStatementService,
    private readonly letterhead: LetterheadService,
  ) {}

  @RateLimit({
    limit: 15,
    ttlSeconds: 15 * 60,
    keyBy: 'ip',
    secondary: { limit: 10, ttlSeconds: 15 * 60, keyBy: 'account' },
  })
  @Post('auth/login')
  @HttpCode(200)
  async login(
    @Body() dto: PortalLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.portal.login(dto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      host: extractRequestHost(req),
    });
    setStudentSessionCookie(res, result.token, result.expiresAt);
    return result.profile;
  }

  @UseGuards(StudentSessionGuard)
  @Post('auth/logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const token = parseCookies(req.headers.cookie)[STUDENT_SESSION_COOKIE];
    if (token) await this.portal.logout(token);
    clearStudentSessionCookie(res);
  }

  @UseGuards(StudentSessionGuard)
  @Post('auth/change-password')
  @HttpCode(204)
  changePassword(
    @Body() dto: PortalChangePasswordDto,
    @CurrentStudent() student: StudentSessionContext,
  ): Promise<void> {
    return this.portal.changePassword(student, dto);
  }

  @UseGuards(StudentSessionGuard)
  @Get('me')
  me(@CurrentStudent() student: StudentSessionContext) {
    return this.portal.me(student);
  }

  @UseGuards(StudentSessionGuard)
  @Get('letterhead')
  letterheadView(@CurrentStudent() student: StudentSessionContext) {
    return this.letterhead.resolved(student.schoolId);
  }

  @UseGuards(StudentSessionGuard)
  @Get('dashboard')
  dashboard(@CurrentStudent() student: StudentSessionContext) {
    return this.portal.dashboard(student);
  }

  @UseGuards(StudentSessionGuard)
  @RequirePortalModule('finance')
  @Get('invoices')
  finance(@CurrentStudent() student: StudentSessionContext) {
    return this.portalFinance.finance(student);
  }

  @UseGuards(StudentSessionGuard)
  @RequirePortalModule('finance')
  @Get('statement')
  statement(@Query() q: StatementQueryDto, @CurrentStudent() student: StudentSessionContext) {
    return this.statements.studentStatement(student.schoolId, student.studentId, q);
  }

  @UseGuards(StudentSessionGuard)
  @RequirePortalModule('attendance')
  @Get('attendance')
  attendance(
    @Query() q: PortalAttendanceQueryDto,
    @CurrentStudent() student: StudentSessionContext,
  ) {
    return this.portal.attendance(student, q.month);
  }

  @UseGuards(StudentSessionGuard)
  @RequirePortalModule('savings')
  @Get('savings')
  savings(@Query() q: PaginationQueryDto, @CurrentStudent() student: StudentSessionContext) {
    return this.portalSavings.savings(student, q);
  }

  @UseGuards(StudentSessionGuard)
  @RequirePortalModule('savings')
  @Get('savings/statement')
  savingsStatementOf(
    @Query() q: StatementQueryDto,
    @CurrentStudent() student: StudentSessionContext,
  ) {
    return this.savingsStatement.statement(student.schoolId, student.studentId, q);
  }
}
