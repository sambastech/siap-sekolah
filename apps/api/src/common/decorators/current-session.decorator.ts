import { createParamDecorator, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthSession } from '../../modules/auth/session/auth-session.js';

export const CurrentSession = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthSession => {
    const session = ctx.switchToHttp().getRequest<Request>().authSession;
    if (!session) throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');
    return session;
  },
);
