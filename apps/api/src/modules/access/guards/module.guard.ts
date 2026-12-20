import {
  ForbiddenException,
  Injectable,
  Logger,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { MODULE_INACTIVE, PERMISSION_DENIED, SCHOOL_SUSPENDED } from '../permissions/access-messages.js';
import { AccessService, permissionModule } from '../permissions/access.service.js';
import { resolveRouteAccess } from './route-access.js';

@Injectable()
export class ModuleGuard implements CanActivate {
  private readonly logger = new Logger(ModuleGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly access: AccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const route = resolveRouteAccess(this.reflector, context.getHandler(), context.getClass());
    if (route.kind === 'public') return true;

    if (route.kind === 'undeclared') {
      this.logger.warn(
        `Route ${context.getClass().name}.${context.getHandler().name} has no ` +
          '@RequireModule + @RequirePermission (nor @Public / @SessionOnly): denied by default',
      );
      throw new ForbiddenException(PERMISSION_DENIED);
    }

    const access = await this.access.forRequest(context.switchToHttp().getRequest<Request>());
    if (route.kind === 'session') return true;
    if (access.schoolSuspended) throw new ForbiddenException(SCHOOL_SUSPENDED);

    for (const key of route.modules) {
      if (!access.modules.has(key)) throw new ForbiddenException(MODULE_INACTIVE);
    }
    for (const code of route.permissions) {
      const moduleKey = permissionModule(code);
      if (!moduleKey) throw new ForbiddenException(PERMISSION_DENIED);
      if (!access.modules.has(moduleKey)) throw new ForbiddenException(MODULE_INACTIVE);
    }
    return true;
  }
}
