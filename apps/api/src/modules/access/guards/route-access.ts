import type { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import { REQUIRED_MODULES_KEY } from '../../../common/decorators/require-module.decorator.js';
import { REQUIRED_PERMISSIONS_KEY } from '../../../common/decorators/require-permission.decorator.js';
import { SESSION_ONLY_KEY } from '../../../common/decorators/session-only.decorator.js';
import type { ModuleKey, PermissionCode } from '../permissions/permissions.js';

/* eslint-disable @typescript-eslint/no-unsafe-function-type */
export type RouteAccess =
  | { kind: 'public' }
  | { kind: 'session' }
  | { kind: 'guarded'; modules: readonly ModuleKey[]; permissions: readonly PermissionCode[] }
  | { kind: 'undeclared' };

export function resolveRouteAccess(
  reflector: Reflector,
  handler: Function,
  controller: Function,
): RouteAccess {
  const targets = [handler, controller];
  if (reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets)) {
    return { kind: 'public' };
  }
  if (reflector.getAllAndOverride<boolean | undefined>(SESSION_ONLY_KEY, targets)) {
    return { kind: 'session' };
  }
  const modules = reflector.getAllAndOverride<ModuleKey[] | undefined>(
    REQUIRED_MODULES_KEY,
    targets,
  );
  const permissions = reflector.getAllAndOverride<PermissionCode[] | undefined>(
    REQUIRED_PERMISSIONS_KEY,
    targets,
  );
  if (!modules?.length || !permissions?.length) return { kind: 'undeclared' };
  return { kind: 'guarded', modules, permissions };
}
