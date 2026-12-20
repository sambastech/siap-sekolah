import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { parseCookies } from '../../../common/http/cookies.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { hashSessionToken } from '../../auth/session/session-token.js';
import {
  SA_PUBLIC_KEY,
  SA_SESSION_COOKIE,
  setSaSessionCookie,
  type SuperAdminRequest,
} from './sa-auth.types.js';

const IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 hours idle timeout
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

@Injectable()
export class SuperAdminAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(SA_PUBLIC_KEY, targets);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const req = http.getRequest<SuperAdminRequest>();
    const token = parseCookies(req.headers.cookie)[SA_SESSION_COOKIE];
    if (!token) throw new UnauthorizedException('Sesi Super Admin tidak valid');

    const tokenHash = hashSessionToken(token);
    const session = await this.prisma.superAdminSession.findUnique({
      where: { tokenHash },
      include: { superAdmin: true },
    });

    const now = Date.now();
    if (
      !session ||
      session.expiresAt.getTime() <= now ||
      now - session.lastSeenAt.getTime() > IDLE_TIMEOUT_MS ||
      session.superAdmin.status !== 'ACTIVE'
    ) {
      if (session) {
        await this.prisma.superAdminSession.deleteMany({ where: { id: session.id } });
      }
      throw new UnauthorizedException('Sesi Super Admin berakhir atau tidak aktif');
    }

    if (now - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.prisma.superAdminSession.update({
        where: { id: session.id },
        data: { lastSeenAt: new Date(now) },
      });
      setSaSessionCookie(http.getResponse<Response>(), token, session.expiresAt);
    }

    req.superAdmin = {
      sessionId: session.id,
      superAdminId: session.superAdminId,
      email: session.superAdmin.email,
      name: session.superAdmin.name,
    };
    return true;
  }
}
