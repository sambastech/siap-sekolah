import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { parseCookies } from '../../../common/http/cookies.js';
import {
  extractRequestHost,
  resolveCustomDomainSchoolId,
} from '../../../common/http/request-host.js';
import { setCurrentSchoolId } from '../../../common/request-context/request-context.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { MODULE_INACTIVE } from '../../access/permissions/access-messages.js';
import { AccessService } from '../../access/permissions/access.service.js';
import type { ModuleKey } from '../../access/permissions/permissions.js';
import { hashSessionToken } from '../../auth/session/session-token.js';
import {
  PORTAL_ALUMNI_KEY,
  PORTAL_MODULE_KEY,
  STUDENT_SESSION_COOKIE,
  type StudentRequest,
} from './portal-session.js';

const ALUMNI_BASE_PATHS = new Set([
  '/api/portal/me',
  '/api/portal/letterhead',
  '/api/portal/auth/logout',
  '/api/portal/auth/change-password',
]);

const ALLOW_WHEN_PASSWORD_PENDING = new Set([
  '/api/portal/me',
  '/api/portal/auth/logout',
  '/api/portal/auth/change-password',
]);

@Injectable()
export class StudentSessionGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<StudentRequest>();
    const token = parseCookies(req.headers.cookie)[STUDENT_SESSION_COOKIE];
    if (!token) throw new UnauthorizedException('Sesi portal siswa tidak ditemukan');

    const hostSchoolId = await resolveCustomDomainSchoolId(this.prisma, extractRequestHost(req));
    if (hostSchoolId === null) {
      throw new UnauthorizedException('Sesi portal siswa berakhir atau tidak aktif');
    }
    const tokenHash = hashSessionToken(token);
    const sessionSchoolId = await this.prisma.lookupStudentSessionSchool(tokenHash);
    if (!sessionSchoolId || (hostSchoolId && hostSchoolId !== sessionSchoolId)) {
      throw new UnauthorizedException('Sesi portal siswa berakhir atau tidak aktif');
    }
    setCurrentSchoolId(sessionSchoolId);

    const now = new Date();
    const row = await this.prisma.studentSession.findUnique({
      where: { tokenHash },
      include: {
        account: {
          select: {
            id: true,
            status: true,
            mustChangePassword: true,
            studentId: true,
            student: { select: { status: true } },
          },
        },
        school: { select: { status: true } },
      },
    });

    if (
      !row ||
      row.expiresAt <= now ||
      row.account.status !== 'ACTIVE' ||
      (row.account.student.status !== 'ACTIVE' && row.account.student.status !== 'GRADUATED') ||
      row.school.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException('Sesi portal siswa berakhir atau tidak aktif');
    }

    const modules = await this.access.activeModules(row.schoolId, now);
    const alumni = row.account.student.status === 'GRADUATED';
    if (alumni && !modules.has('alumni')) {
      throw new UnauthorizedException('Sesi portal siswa berakhir atau tidak aktif');
    }
    req.studentSession = {
      sessionId: row.id,
      studentAccountId: row.account.id,
      studentId: row.account.studentId,
      schoolId: row.schoolId,
      mustChangePassword: row.account.mustChangePassword,
      alumni,
      modules,
    };

    if (row.account.mustChangePassword) {
      const path = req.path.split('?')[0] ?? '';
      if (!ALLOW_WHEN_PASSWORD_PENDING.has(path)) {
        throw new ForbiddenException({
          code: 'PASSWORD_CHANGE_REQUIRED',
          message: 'Silakan ganti kata sandi terlebih dahulu',
        });
      }
    }

    if (alumni) {
      const allowed =
        ALUMNI_BASE_PATHS.has(req.path.split('?')[0] ?? '') ||
        this.reflector.getAllAndOverride<boolean | undefined>(PORTAL_ALUMNI_KEY, [
          context.getHandler(),
          context.getClass(),
        ]) === true;
      if (!allowed) throw new ForbiddenException('Menu ini tidak tersedia untuk alumni');
    }

    const required = this.reflector.getAllAndOverride<ModuleKey | undefined>(PORTAL_MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required && !modules.has(required)) throw new ForbiddenException(MODULE_INACTIVE);

    return true;
  }
}
