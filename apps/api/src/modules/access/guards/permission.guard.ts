import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PERMISSION_DENIED } from '../permissions/access-messages.js';
import { AccessService } from '../permissions/access.service.js';
import { resolveRouteAccess } from './route-access.js';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly access: AccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const route = resolveRouteAccess(this.reflector, context.getHandler(), context.getClass());
    if (route.kind === 'public' || route.kind === 'session') return true;
    if (route.kind === 'undeclared') throw new ForbiddenException(PERMISSION_DENIED);

    const access = await this.access.forRequest(context.switchToHttp().getRequest<Request>());
    for (const code of route.permissions) {
      if (!access.has(code)) throw new ForbiddenException(PERMISSION_DENIED);
    }
    return true;
  }
}
