import type { PermissionCode } from '../../modules/access/permissions/permissions.js';
import { appendMetadata } from './append-metadata.js';

export const REQUIRED_PERMISSIONS_KEY = 'access:requiredPermissions';

export const RequirePermission = (code: PermissionCode): MethodDecorator & ClassDecorator =>
  appendMetadata<PermissionCode>(REQUIRED_PERMISSIONS_KEY, code);
